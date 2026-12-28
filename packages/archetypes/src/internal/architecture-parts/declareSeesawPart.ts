import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { SEESAW_UNITS } from "../mounted-fixtures/SEESAW_UNITS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeSeesaw.Dimension;

const REF = {
  pivot: 0.55,
  length: 3,
  mass: 68,
  beamMass: 32,
  beamWidth: 0.12,
  beamDepth: 0.08,
  postWidth: 0.2,
  seatWidth: 0.3,
  seatDepth: 0.3,
  seatThickness: 0.04,
  handleRise: 0.45,
  handleInset: 0.15,
  handleDiameter: 0.03,
  gripOffset: 0.12,
  gripLength: 0.1,
} as const;

const ENDS = [
  {
    seat: "frontSeat",
    bar: "frontHandleBar",
    left: "frontLeftGrip",
    right: "frontRightGrip",
    end: 1 as const,
  },
  {
    seat: "rearSeat",
    bar: "rearHandleBar",
    left: "rearLeftGrip",
    right: "rearRightGrip",
    end: -1 as const,
  },
] as const;

/** Parameters for declaring a playground seesaw as a reusable part. */
export interface IDeclareSeesawPartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Color overrides over {@link FIXTURE_COLORS.seesaw}. */
  readonly colors?: Readonly<
    Partial<Record<"post" | "beam" | "seat" | "handle", string>>
  >;
}

/**
 * Declare a playground seesaw with central pivot post, rocking `beam` hinge,
 * `frontSeat`/`rearSeat` sitting sites, and four riding handle grips.
 */
export function declareSeesawPart(
  params: IDeclareSeesawPartParams = {},
): IAutoMoviePartAssembly {
  const colors = { ...FIXTURE_COLORS.seesaw, ...params.colors };

  return declareDrawnPart<Dimension>(
    {
      family: "seesaw",
      units: SEESAW_UNITS,
      limits: authoredLimits<Dimension>(SEESAW_UNITS, {
        pivot: "Pivot height.",
        length: "Beam length.",
        postWidth: "Pivot post width.",
        beamWidth: "Beam width.",
        beamDepth: "Beam depth.",
        seatWidth: "Seat width.",
        seatDepth: "Seat depth.",
        seatThickness: "Seat thickness.",
        handleRise: "Handle rise above seat.",
        handleInset: "Handle inset from seat.",
        handleDiameter: "Handle bar diameter.",
        gripOffset: "Grip lateral offset.",
        gripLength: "Grip span length.",
        mass: "Total seesaw mass.",
        beamMass: "Rocking beam mass.",
      }),
      constraints: [
        {
          terms: { pivot: 1, beamDepth: -0.5 },
          minimum: 0,
          open: "minimum",
          reason: "The beam rocks above the ground.",
        },
        {
          terms: { length: 1, postWidth: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The beam reaches beyond its post.",
        },
        {
          terms: {
            length: 1,
            seatDepth: -2,
            handleInset: -2,
            handleDiameter: -1,
          },
          minimum: 0,
          open: "minimum",
          reason: "The two handles stand on their own sides of the pivot.",
        },
        {
          terms: { gripOffset: 1, gripLength: -0.5, handleDiameter: -0.5 },
          minimum: 0,
          reason: "Each hand holds the bar on its own side of the post.",
        },
        {
          terms: { mass: 1, beamMass: -1 },
          minimum: 0,
          reason: "The beam is a part of the seesaw's mass.",
        },
      ],
    },
    {
      pivot: params.pivot ?? REF.pivot,
      length: params.length ?? REF.length,
      postWidth: params.postWidth ?? REF.postWidth,
      beamWidth: params.beamWidth ?? REF.beamWidth,
      beamDepth: params.beamDepth ?? REF.beamDepth,
      seatWidth: params.seatWidth ?? REF.seatWidth,
      seatDepth: params.seatDepth ?? REF.seatDepth,
      seatThickness: params.seatThickness ?? REF.seatThickness,
      handleRise: params.handleRise ?? REF.handleRise,
      handleInset: params.handleInset ?? REF.handleInset,
      handleDiameter: params.handleDiameter ?? REF.handleDiameter,
      gripOffset: params.gripOffset ?? REF.gripOffset,
      gripLength: params.gripLength ?? REF.gripLength,
      mass: params.mass ?? REF.mass,
      beamMass: params.beamMass ?? REF.beamMass,
    },
    (q) => {
      const {
        pivot,
        length,
        postWidth,
        beamWidth,
        beamDepth,
        seatWidth,
        seatDepth,
        seatThickness,
        handleRise,
        handleInset,
        handleDiameter,
        gripOffset,
        gripLength,
        mass,
        beamMass,
      } = q;
      const halfLen = M.times(0.5, length);
      const halfDepth = M.times(0.5, beamDepth);
      const postH = M.less(pivot, halfDepth);
      const seatTopY = M.plus(M.plus(pivot, halfDepth), seatThickness);
      const barY = M.plus(seatTopY, handleRise);
      const handlePostH = M.plus(seatThickness, handleRise);
      const radius = M.times(0.5, handleDiameter);
      const halfSpan = M.plus(gripOffset, M.times(0.5, gripLength));
      const inboard = M.plus(seatDepth, handleInset);
      const maxRock = M.arcsine(M.least(1, M.over(postH, halfLen)));
      const postMass = M.less(mass, beamMass);

      const beamSolids: Record<string, IStandingBodies.Solid> = {
        beam: {
          shape: {
            type: "box",
            width: beamWidth,
            height: beamDepth,
            depth: length,
          },
          at: [0, pivot, 0],
          material: "wood",
          color: colors.beam,
          share: 5,
          drawing: dressOf(FITTING_DETAILS.seesaw, "beam"),
        },
      };
      const beamSites: Record<string, IStandingBodies.ISite> = {};

      for (const { seat, bar, left, right, end } of ENDS) {
        const seatCenterZ = M.times(end, M.less(halfLen, M.times(0.5, seatDepth)));
        const seatFrontZ = M.times(end, M.less(halfLen, seatDepth));
        const handleZ = M.times(end, M.less(halfLen, inboard));

        beamSolids[seat] = {
          shape: {
            type: "box",
            width: seatWidth,
            height: seatThickness,
            depth: seatDepth,
          },
          at: [0, M.plus(M.plus(pivot, halfDepth), M.times(0.5, seatThickness)), seatCenterZ],
          material: "plastic",
          color: colors.seat,
          share: 1,
        };
        beamSolids[`${bar}Post`] = {
          shape: { type: "cylinder", radius, height: handlePostH },
          at: [0, M.plus(M.plus(pivot, halfDepth), M.times(0.5, handlePostH)), handleZ],
          material: "steel",
          color: colors.handle,
          share: 0.3,
        };
        beamSolids[bar] = {
          shape: { type: "cylinder", radius, height: M.times(2, halfSpan) },
          at: [0, barY, handleZ],
          turn: facing("+x", "+y"),
          material: "steel",
          color: colors.handle,
          share: 0.4,
          drawing: dressOf(FITTING_DETAILS.seesaw, bar),
        };

        // Sitting surface with front edge at the inboard edge of the seat.
        beamSites[seat] = {
          at: [0, seatTopY, seatFrontZ],
          turn: end > 0 ? facing("+y", "-x") : facing("+y", "+x"),
          surface: {
            type: "rectangle",
            width: seatWidth,
            depth: seatDepth,
            frame: {
              position: { x: 0, y: 0, z: M.times(-0.5, seatDepth) },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          width: seatWidth,
          depth: seatDepth,
        };
        beamSites[left] = gripSite(
          gripLength,
          radius,
          [M.times(-end, gripOffset), barY, handleZ],
          facing(end > 0 ? "+z" : "-z", "+x"),
        );
        beamSites[right] = gripSite(
          gripLength,
          radius,
          [M.times(end, gripOffset), barY, handleZ],
          facing(end > 0 ? "+z" : "-z", "+x"),
        );
      }

      return declareStandingBodies({
        base: "post",
        totalKg: mass,
        bodies: {
          post: {
            solids: {
              post: {
                shape: {
                  type: "box",
                  width: postWidth,
                  height: postH,
                  depth: postWidth,
                },
                at: [0, M.times(0.5, postH), 0],
                material: "steel",
                color: colors.post,
                weight: { type: "measured", kg: postMass },
                drawing: dressOf(FITTING_DETAILS.seesaw, "post"),
              },
            },
          },
          beam: {
            solids: beamSolids,
            sites: beamSites,
          },
        },
        joints: {
          beam: {
            type: "hinge",
            parent: "post",
            child: "beam",
            at: [0, pivot, 0],
            turn: facing("+x", "+z"),
            range: [M.times(-1, maxRock), maxRock],
          },
        },
      });
    },
  );
}
