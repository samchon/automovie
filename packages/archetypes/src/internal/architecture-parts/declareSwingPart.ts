import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { SWING_UNITS } from "../mounted-fixtures/SWING_UNITS";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeSwing.Dimension;

const REF = {
  pivot: 2.4,
  clearance: 0.4,
  seatWidth: 0.45,
  seatDepth: 0.17,
  grip: 0.6,
  sideAllowance: 0.3,
  postDiameter: 0.08,
  beamDiameter: 0.1,
  seatMass: 4,
  mass: 104,
  thickness: 0.03,
  chainDiameter: 0.02,
  gripLength: 0.2,
} as const;

/** Parameters for declaring a playground swing as a reusable part. */
export interface IDeclareSwingPartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Color overrides over {@link FIXTURE_COLORS.swing}. */
  readonly colors?: Readonly<
    Partial<Record<"frame" | "seat" | "chain", string>>
  >;
}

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
        {
          terms: { clearance: 1, thickness: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The seat hangs clear of the ground.",
        },
        {
          terms: { pivot: 1, clearance: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The seat hangs below its pivot.",
        },
        {
          terms: { pivot: 1, beamDiameter: -0.5 },
          minimum: 0,
          open: "minimum",
          reason: "The posts carry the beam.",
        },
        {
          terms: { sideAllowance: 1, postDiameter: -0.5, chainDiameter: -0.5 },
          minimum: 0,
          reason: "The seat and its chains hang between the posts.",
        },
        {
          terms: { mass: 1, seatMass: -1 },
          minimum: 0,
          reason: "The seat is a part of the swing's mass.",
        },
      ],
    },
    {
      pivot: params.pivot ?? REF.pivot,
      clearance: params.clearance ?? REF.clearance,
      seatWidth: params.seatWidth ?? REF.seatWidth,
      seatDepth: params.seatDepth ?? REF.seatDepth,
      thickness: params.thickness ?? REF.thickness,
      chainDiameter: params.chainDiameter ?? REF.chainDiameter,
      grip: params.grip ?? REF.grip,
      gripLength: params.gripLength ?? REF.gripLength,
      sideAllowance: params.sideAllowance ?? REF.sideAllowance,
      postDiameter: params.postDiameter ?? REF.postDiameter,
      beamDiameter: params.beamDiameter ?? REF.beamDiameter,
      mass: params.mass ?? REF.mass,
      seatMass: params.seatMass ?? REF.seatMass,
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
      const halfSeat = M.times(0.5, seatWidth);
      const postX = M.plus(halfSeat, sideAllowance);
      const beamR = M.times(0.5, beamDiameter);
      const postR = M.times(0.5, postDiameter);
      const postH = M.less(pivot, beamR);
      const chainR = M.times(0.5, chainDiameter);
      const chainLen = M.less(pivot, clearance);
      const chainMidY = M.plus(clearance, M.times(0.5, chainLen));
      const frameMass = M.less(mass, seatMass);
      const postMass = M.times(0.35, frameMass);
      const beamMass = M.times(0.3, frameMass);

      return declareStandingBodies({
        base: "frame",
        totalKg: mass,
        bodies: {
          frame: {
            solids: {
              leftPost: {
                shape: { type: "cylinder", radius: postR, height: postH },
                at: [postX, M.times(0.5, postH), 0],
                material: "steel",
                color: colors.frame,
                weight: { type: "measured", kg: postMass },
              },
              rightPost: {
                shape: { type: "cylinder", radius: postR, height: postH },
                at: [M.times(-1, postX), M.times(0.5, postH), 0],
                material: "steel",
                color: colors.frame,
                weight: { type: "measured", kg: postMass },
              },
              beam: {
                shape: {
                  type: "cylinder",
                  radius: beamR,
                  height: M.times(2, postX),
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
                at: [0, M.less(clearance, M.times(0.5, thickness)), 0],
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
                at: [M.times(-1, halfSeat), chainMidY, 0],
                material: "steel",
                color: colors.chain,
                share: 0.5,
              },
            },
            sites: {
              seat: {
                at: [0, clearance, M.times(0.5, seatDepth)],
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
              },
              leftChain: gripSite(
                gripLength,
                chainR,
                [halfSeat, M.plus(clearance, grip), 0],
                facing("-z", "+y"),
              ),
              rightChain: gripSite(
                gripLength,
                chainR,
                [M.times(-1, halfSeat), M.plus(clearance, grip), 0],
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
