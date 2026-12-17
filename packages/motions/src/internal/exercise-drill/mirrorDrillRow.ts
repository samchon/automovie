import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

import type { IDrillRow } from "./IDrillRow";

/** The axial bones, whose side bend and twist change sign in the mirror. */
const AXIAL: ReadonlySet<string> = new Set([
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
]);

/**
 * A row authored for the right working side, on the given side: the left
 * reflects every key, its bearing feet and its limbs through the midplane.
 *
 * @param row The row as authored, its working limbs on the right.
 * @param side The working side.
 * @returns The row on that side.
 */
export function mirrorDrillRow(
  row: IDrillRow,
  side: AutoMovieHumanSide,
): IDrillRow {
  if (side === "right") return row;
  return {
    ...row,
    first: mirrorKey(row.first),
    steps: [
      { ...row.steps[0], key: mirrorKey(row.steps[0].key) },
      ...row.steps.slice(1).map((step) => ({ ...step, key: mirrorKey(step.key) })),
    ],
    feet: row.feet.map(
      (foot: AutoMovieHumanSide): AutoMovieHumanSide => (foot === "left"
        ? "right"
        : "left"),
    ),
  };
}

/** A bone's name on the other side; an axial bone keeps its own. */
function across(bone: string): string {
  return bone.startsWith("left")
    ? `right${bone.slice(4)}`
    : bone.startsWith("right")
      ? `left${bone.slice(5)}`
      : bone;
}

/** A key reflected through the body's midplane. */
function mirrorKey(
  key: IAutoMovieMotionHumanExerciseKey.IKey,
): IAutoMovieMotionHumanExerciseKey.IKey {
  const joints: Record<string, readonly [number, number, number]> = {};
  for (const [bone, angle] of Object.entries(key.joints))
    if (angle !== undefined)
      joints[across(bone)] =
        AXIAL.has(bone) ? [angle[0], -angle[1], -angle[2]] : angle;
  return {
    ...key,
    roll: -key.roll,
    yaw: -key.yaw,
    joints: joints as IAutoMovieMotionHumanJoints.Angles,
  };
}
