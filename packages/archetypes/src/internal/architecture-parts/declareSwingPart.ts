import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { SWING_FIT } from "../mounted-fixtures/SWING_FIT";
import { SWING_REFERENCE } from "../mounted-fixtures/SWING_REFERENCE";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { SWING_UNITS } from "../mounted-fixtures/SWING_UNITS";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareSwingPartParams } from "./IDeclareSwingPartParams";
import { contactSite } from "./contactSite";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeSwing.Dimension;

/**
 * Declare a playground swing on two chains with fixed frame posts and crossbeam,
 * `swing` hinge about `+X` (`[-90, 90]`), riding `seat` and `leftChain`/`rightChain` holds.
 */
export function declareSwingPart(
  params: IDeclareSwingPartParams = {},
): IAutoMoviePartAssembly {
  const colors = { ...FIXTURE_COLORS.swing, ...params.colors };

  return declareDrawnPart<Dimension>(
    {
      family: "swing",
      units: SWING_UNITS,
      limits: authoredLimits<Dimension>(SWING_UNITS, {
        pivot: "Beam axis height.",
        clearance: "Seat top clearance above ground.",
        seatWidth: "Seat width.",
        seatDepth: "Seat depth.",
        thickness: "Seat thickness.",
        chainDiameter: "Chain diameter.",
        grip: "Grip height above seat.",
        gripLength: "Chain grip length.",
        sideAllowance: "Post clearance beside seat.",
        postDiameter: "Post diameter.",
        beamDiameter: "Beam diameter.",
        mass: "Total swing mass.",
        seatMass: "Swinging seat and chains mass.",
      }),
      constraints: [
        ...SWING_FIT,
        {
          terms: { grip: 1, gripLength: -0.5 },
          minimum: 0,
          reason: "The bottom of the grip is on the chain above the seat.",
        },
        {
          terms: { pivot: 1, clearance: -1, grip: -1, gripLength: -0.5 },
          minimum: 0,
          reason: "The top of the grip reaches no farther than the pivot.",
        },
      ],
    },
    {
      pivot: params.pivot ?? SWING_REFERENCE.pivot,
      clearance: params.clearance ?? SWING_REFERENCE.clearance,
      seatWidth: params.seatWidth ?? SWING_REFERENCE.seatWidth,
      seatDepth: params.seatDepth ?? SWING_REFERENCE.seatDepth,
      thickness: params.thickness ?? SWING_REFERENCE.thickness,
      chainDiameter: params.chainDiameter ?? SWING_REFERENCE.chainDiameter,
      grip: params.grip ?? SWING_REFERENCE.grip,
      gripLength: params.gripLength ?? SWING_REFERENCE.gripLength,
      sideAllowance: params.sideAllowance ?? SWING_REFERENCE.sideAllowance,
      postDiameter: params.postDiameter ?? SWING_REFERENCE.postDiameter,
      beamDiameter: params.beamDiameter ?? SWING_REFERENCE.beamDiameter,
      mass: params.mass ?? SWING_REFERENCE.mass,
      seatMass: params.seatMass ?? SWING_REFERENCE.seatMass,
    },
    (q) => {
      const {
        pivot,
        clearance,
        seatWidth,
        seatDepth,
        thickness,
        chainDiameter,
        grip,
        gripLength,
        sideAllowance,
        postDiameter,
        beamDiameter,
        mass,
        seatMass,
      } = q;
      const halfSeat = MEASURE.times(0.5, seatWidth);
      const postX = MEASURE.plus(halfSeat, sideAllowance);
      const beamR = MEASURE.times(0.5, beamDiameter);
      const postR = MEASURE.times(0.5, postDiameter);
      const postH = MEASURE.less(pivot, beamR);
      const chainR = MEASURE.times(0.5, chainDiameter);
      const chainLen = MEASURE.less(pivot, clearance);
      const chainMidY = MEASURE.plus(clearance, MEASURE.times(0.5, chainLen));
      const frameMass = MEASURE.less(mass, seatMass);
      const postMass = MEASURE.times(0.35, frameMass);
      const beamMass = MEASURE.times(0.3, frameMass);

      return declareStandingBodies({
        base: "frame",
        rig: { symmetries: sidesAlike([["leftChain", "rightChain"]]) },
        totalKg: mass,
        bodies: {
          frame: {
            solids: {
              leftPost: {
                shape: { type: "cylinder", radius: postR, height: postH },
                at: [postX, MEASURE.times(0.5, postH), 0],
                material: "steel",
                color: colors.frame,
                weight: { type: "measured", kg: postMass },
              },
              rightPost: {
                shape: { type: "cylinder", radius: postR, height: postH },
                at: [MEASURE.times(-1, postX), MEASURE.times(0.5, postH), 0],
                material: "steel",
                color: colors.frame,
                weight: { type: "measured", kg: postMass },
              },
              beam: {
                shape: {
                  type: "cylinder",
                  radius: beamR,
                  height: MEASURE.times(2, postX),
                },
                at: [0, pivot, 0],
                turn: facing("+x", "+y"),
                material: "steel",
                color: colors.frame,
                weight: { type: "measured", kg: beamMass },
                drawing: dressOf(FITTING_DETAILS.swing, "beam"),
              },
            },
          },
          seat: {
            solids: {
              seat: {
                shape: {
                  type: "box",
                  width: seatWidth,
                  height: thickness,
                  depth: seatDepth,
                },
                at: [0, MEASURE.less(clearance, MEASURE.times(0.5, thickness)), 0],
                material: "wood",
                color: colors.seat,
                share: 2,
                drawing: dressOf(FITTING_DETAILS.swing, "seat"),
              },
              leftChainLink: {
                shape: { type: "cylinder", radius: chainR, height: chainLen },
                at: [halfSeat, chainMidY, 0],
                material: "steel",
                color: colors.chain,
                share: 0.5,
              },
              rightChainLink: {
                shape: { type: "cylinder", radius: chainR, height: chainLen },
                at: [MEASURE.times(-1, halfSeat), chainMidY, 0],
                material: "steel",
                color: colors.chain,
                share: 0.5,
              },
            },
            sites: {
              seat: contactSite(
                { type: "seat", width: seatWidth, depth: seatDepth },
                [0, clearance, MEASURE.times(0.5, seatDepth)],
              ),
              leftChain: gripSite(
                gripLength,
                chainR,
                [halfSeat, MEASURE.plus(clearance, grip), 0],
                facing("-z", "+y"),
              ),
              rightChain: gripSite(
                gripLength,
                chainR,
                [MEASURE.times(-1, halfSeat), MEASURE.plus(clearance, grip), 0],
                facing("-z", "+y"),
              ),
            },
          },
        },
        joints: {
          swing: {
            type: "hinge",
            parent: "frame",
            child: "seat",
            at: [0, pivot, 0],
            turn: facing("+x", "+z"),
            range: [-90, 90],
          },
        },
      });
    },
  );
}
