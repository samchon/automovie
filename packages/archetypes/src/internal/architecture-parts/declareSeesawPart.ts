import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { SEESAW_FIT } from "../mounted-fixtures/SEESAW_FIT";
import { SEESAW_REFERENCE as REF } from "../mounted-fixtures/SEESAW_REFERENCE";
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
        beamSites[seat] = contactSite(
          { type: "seat", width: seatWidth, depth: seatDepth },
          [0, seatTopY, seatFrontZ],
          end > 0 ? facing("+y", "-x") : facing("+y", "+x"),
        );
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
            range: [-90, 90],
            stops: ENDS.map(({ end }) => ({
              point: [0, postH, M.times(end, halfLen)],
              plane: { at: [0, 0, 0] },
            })),
          },
        },
      });
    },
  );
}
