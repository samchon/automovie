import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { JUMP_ROPE_CABLES } from "../training-apparatus/JUMP_ROPE_CABLES";
import { JUMP_ROPE_HANDLES } from "../training-apparatus/JUMP_ROPE_HANDLES";
import { JUMP_ROPE_REFERENCE } from "../training-apparatus/JUMP_ROPE_REFERENCE";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";

type Measure = IStandingBodies.Measure;

/**
 * A skipping rope along `X`, either laid straight on the floor or opened into a swinging loop
 * rotating about the common handle axis.
 */
export function declareJumpRopePart(
  input: AutoMovieArchetypeJumpRope.IPartParams = {},
): IAutoMoviePartAssembly {
  const cableKey: AutoMovieArchetypeJumpRope.Cable =
    input.cable !== undefined && input.cable !== "specimen" ? input.cable : "10ft";
  const handleKey: AutoMovieArchetypeJumpRope.Handle =
    input.handle !== undefined && input.handle !== "specimen" ? input.handle : "SR-1";
  const stock: Measure = input.stock ?? JUMP_ROPE_CABLES[cableKey].stock;
  const handleLength: Measure = input.handleLength ?? JUMP_ROPE_HANDLES[handleKey].handleLength;
  const gripDiameter: Measure = input.gripDiameter ?? JUMP_ROPE_REFERENCE.gripDiameter;
  const cord: Measure = input.cord ?? JUMP_ROPE_REFERENCE.cord;
  const massKg: Measure = input.massKg ?? 0.15;
  const colors = { ...TRAINING_COLORS.jumpRope, ...input.colors };

  const thin: Measure = M.times(0.5, cord);
  const thick: Measure = M.times(0.5, gripDiameter);
  const handleDress = dressOf(TRAINING_DRESSES.jumpRope, "leftHandle");

  if (input.swing === undefined) {
    const inner: Measure = M.times(0.5, stock);
    const level: Measure = thick;
    return declareStandingBodies({
      base: "rope",
      bodies: {
        rope: {
          solids: {
            cord: {
              material: "composite",
              color: colors.cord,
              weight: { type: "allocated" },
              ...strutBetween([M.times(-1, inner), level, 0], [inner, level, 0], thin),
            },
            leftHandle: {
              material: "composite",
              color: colors.handles,
              weight: { type: "allocated" },
              shape: roundRod(handleLength, thick),
              at: [inner, level, 0],
              turn: PART_FRAMES.Y_TO_POS_X_ROLL,
              drawing: handleDress,
            },
            rightHandle: {
              material: "composite",
              color: colors.handles,
              weight: { type: "allocated" },
              shape: roundRod(handleLength, thick),
              at: [M.times(-1, inner), level, 0],
              turn: PART_FRAMES.Y_TO_NEG_X_ROLL,
              drawing: handleDress,
            },
          },
          sites: {
            leftGrip: {
              at: [M.plus(inner, M.times(0.5, handleLength)), level, 0],
              surface: { type: "span", length: handleLength, radius: thick },
              holds: { turnX: { type: "open" } },
            },
            rightGrip: {
              at: [M.times(-1, M.plus(inner, M.times(0.5, handleLength))), level, 0],
              surface: { type: "span", length: handleLength, radius: thick },
              holds: { turnX: { type: "open" } },
            },
          },
        },
      },
      totalKg: massKg,
      rig: {
        symmetries: [declareMirrorSymmetry([["leftGrip", "rightGrip"]])],
      },
    });
  }

  const halfSpan: Measure = M.times(0.5, input.swing.separation);
  const hasLegs: boolean = input.swing.reach !== undefined;
  const reach: Measure = input.swing.reach ?? halfSpan;
  const leg: Measure = hasLegs ? M.less(reach, halfSpan) : 0;

  const loopSolids: Record<string, IStandingBodies.Solid> = {
    cordArc: {
      material: "composite",
      color: colors.cord,
      weight: { type: "allocated" },
      shape: {
        type: "torus",
        radius: halfSpan,
        tube: thin,
        arc: { from: 0, to: 180 },
      },
      at: [0, leg, 0],
      turn: PART_FRAMES.Y_TO_NEG_Z,
    },
  };
  if (hasLegs) {
    loopSolids["cordLegLeft"] = {
      material: "composite",
      color: colors.cord,
      weight: { type: "allocated" },
      shape: roundRod(leg, thin),
      at: [halfSpan, 0, 0],
    };
    loopSolids["cordLegRight"] = {
      material: "composite",
      color: colors.cord,
      weight: { type: "allocated" },
      shape: roundRod(leg, thin),
      at: [M.times(-1, halfSpan), 0, 0],
    };
  }

  return declareStandingBodies({
    base: "handles",
    bodies: {
      handles: {
        solids: {
          leftHandle: {
            material: "composite",
            color: colors.handles,
            weight: { type: "allocated" },
            shape: roundRod(handleLength, thick),
            at: [halfSpan, 0, 0],
            turn: PART_FRAMES.Y_TO_POS_X_ROLL,
            drawing: handleDress,
          },
          rightHandle: {
            material: "composite",
            color: colors.handles,
            weight: { type: "allocated" },
            shape: roundRod(handleLength, thick),
            at: [M.times(-1, halfSpan), 0, 0],
            turn: PART_FRAMES.Y_TO_NEG_X_ROLL,
            drawing: handleDress,
          },
        },
        sites: {
          leftGrip: {
            at: [M.plus(halfSpan, M.times(0.5, handleLength)), 0, 0],
            surface: { type: "span", length: handleLength, radius: thick },
            holds: { turnX: { type: "open" } },
          },
          rightGrip: {
            at: [M.times(-1, M.plus(halfSpan, M.times(0.5, handleLength))), 0, 0],
            surface: { type: "span", length: handleLength, radius: thick },
            holds: { turnX: { type: "open" } },
          },
        },
      },
      loop: {
        solids: loopSolids,
        sites: {
          cordTop: {
            at: [0, M.plus(reach, thin), 0],
            surface: { type: "point" },
          },
        },
      },
    },
    joints: {
      ropeTurn: {
        type: "hinge",
        parent: "handles",
        child: "loop",
        at: [0, 0, 0],
        turn: PART_FRAMES.Y_TO_POS_X,
        range: [-180, 180],
      },
    },
    totalKg: massKg,
    rig: {
      symmetries: [declareMirrorSymmetry([["leftGrip", "rightGrip"]])],
    },
  });
}
