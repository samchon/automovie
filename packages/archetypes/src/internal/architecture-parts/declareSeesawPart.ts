import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { SEESAW_FIT } from "../mounted-fixtures/SEESAW_FIT";
import { SEESAW_REFERENCE } from "../mounted-fixtures/SEESAW_REFERENCE";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { SEESAW_UNITS } from "../mounted-fixtures/SEESAW_UNITS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareSeesawPartParams } from "./IDeclareSeesawPartParams";
import { contactSite } from "./contactSite";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeSeesaw.Dimension;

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
        ...SEESAW_FIT,
        {
          terms: { handleInset: 1, handleDiameter: -0.5 },
          minimum: 0,
          reason: "Each handle post clears the inboard edge of its seat.",
        },
        {
          terms: { beamWidth: 1, handleDiameter: -1 },
          minimum: 0,
          reason: "Each handle post stands across its full diameter on the beam.",
        },
      ],
    },
    {
      pivot: params.pivot ?? SEESAW_REFERENCE.pivot,
      length: params.length ?? SEESAW_REFERENCE.length,
      postWidth: params.postWidth ?? SEESAW_REFERENCE.postWidth,
      beamWidth: params.beamWidth ?? SEESAW_REFERENCE.beamWidth,
      beamDepth: params.beamDepth ?? SEESAW_REFERENCE.beamDepth,
      seatWidth: params.seatWidth ?? SEESAW_REFERENCE.seatWidth,
      seatDepth: params.seatDepth ?? SEESAW_REFERENCE.seatDepth,
      seatThickness: params.seatThickness ?? SEESAW_REFERENCE.seatThickness,
      handleRise: params.handleRise ?? SEESAW_REFERENCE.handleRise,
      handleInset: params.handleInset ?? SEESAW_REFERENCE.handleInset,
      handleDiameter: params.handleDiameter ?? SEESAW_REFERENCE.handleDiameter,
      gripOffset: params.gripOffset ?? SEESAW_REFERENCE.gripOffset,
      gripLength: params.gripLength ?? SEESAW_REFERENCE.gripLength,
      mass: params.mass ?? SEESAW_REFERENCE.mass,
      beamMass: params.beamMass ?? SEESAW_REFERENCE.beamMass,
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
      const halfLen = MEASURE.times(0.5, length);
      const halfDepth = MEASURE.times(0.5, beamDepth);
      const postH = MEASURE.less(pivot, halfDepth);
      const seatTopY = MEASURE.plus(MEASURE.plus(pivot, halfDepth), seatThickness);
      const barY = MEASURE.plus(seatTopY, handleRise);
      const handlePostH = MEASURE.plus(seatThickness, handleRise);
      const radius = MEASURE.times(0.5, handleDiameter);
      const halfSpan = MEASURE.plus(gripOffset, MEASURE.times(0.5, gripLength));
      const inboard = MEASURE.plus(seatDepth, handleInset);
      const postMass = MEASURE.less(mass, beamMass);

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
        const seatCenterZ = MEASURE.times(end, MEASURE.less(halfLen, MEASURE.times(0.5, seatDepth)));
        const seatFrontZ = MEASURE.times(end, MEASURE.less(halfLen, seatDepth));
        const handleZ = MEASURE.times(end, MEASURE.less(halfLen, inboard));

        beamSolids[seat] = {
          shape: {
            type: "box",
            width: seatWidth,
            height: seatThickness,
            depth: seatDepth,
          },
          at: [0, MEASURE.plus(MEASURE.plus(pivot, halfDepth), MEASURE.times(0.5, seatThickness)), seatCenterZ],
          material: "plastic",
          color: colors.seat,
          share: 1,
        };
        beamSolids[`${bar}Post`] = {
          shape: { type: "cylinder", radius, height: handlePostH },
          at: [0, MEASURE.plus(MEASURE.plus(pivot, halfDepth), MEASURE.times(0.5, handlePostH)), handleZ],
          material: "steel",
          color: colors.handle,
          share: 0.3,
        };
        beamSolids[bar] = {
          shape: { type: "cylinder", radius, height: MEASURE.times(2, halfSpan) },
          at: [0, barY, handleZ],
          turn: facing("+x", "+y"),
          material: "steel",
          color: colors.handle,
          share: 0.4,
          drawing: dressOf(FITTING_DETAILS.seesaw, bar),
        };

        // Sitting surface with front edge at the inboard edge of the seat.
        beamSites[seat] = contactSite(
          { type: "seat", width: seatWidth, depth: seatDepth },
          [0, seatTopY, seatFrontZ],
          end > 0 ? facing("+y", "-x") : facing("+y", "+x"),
        );
        beamSites[left] = gripSite(
          gripLength,
          radius,
          [MEASURE.times(-end, gripOffset), barY, handleZ],
          facing(end > 0 ? "+z" : "-z", "+x"),
        );
        beamSites[right] = gripSite(
          gripLength,
          radius,
          [MEASURE.times(end, gripOffset), barY, handleZ],
          facing(end > 0 ? "+z" : "-z", "+x"),
        );
      }

      return declareStandingBodies({
        base: "post",
        rig: { symmetries: sidesAlike([["frontLeftGrip", "frontRightGrip"], ["rearLeftGrip", "rearRightGrip"]]) },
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
                at: [0, MEASURE.times(0.5, postH), 0],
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
            range: [-90, 90],
            stops: ENDS.map(({ end }) => ({
              point: [0, postH, MEASURE.times(end, halfLen)],
              plane: { at: [0, 0, 0] },
            })),
          },
        },
      });
    },
  );
}
