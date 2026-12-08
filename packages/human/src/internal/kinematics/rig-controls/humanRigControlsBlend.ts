import type { IAutoMovieHumanPose } from "@automovie/interface";

import { HUMAN_RIG_CONTROLS_CATALOGUE } from "./HUMAN_RIG_CONTROLS_CATALOGUE";
import { humanRigControlsScalar } from "./humanRigControlsScalar";

/**
 * Linearly blend two poses over a weight in [0, 1]. Omitted controls
 * contribute zero. Angular values interpolate their stated degrees and jaw
 * travel interpolates millimetres. Returns a fresh pose. Throws for a weight
 * outside the closed unit interval.
 */
export function humanRigControlsBlend(
  from: IAutoMovieHumanPose,
  to: IAutoMovieHumanPose,
  weight: number,
): IAutoMovieHumanPose {
  if (weight < 0 || weight > 1)
    throw new Error("Human pose blend requires a closed-unit weight");
  const pose: IAutoMovieHumanPose = {};
  for (const row of HUMAN_RIG_CONTROLS_CATALOGUE) {
    const a: number = humanRigControlsScalar(from, row);
    const b: number = humanRigControlsScalar(to, row);
    if (a === 0 && b === 0) continue;
    assign(pose, row.parts, a + (b - a) * weight);
  }
  return pose;
}

/**
 * Write an already canonical numeric leaf without exposing an untyped authoring API.
 */
function assign(
  pose: IAutoMovieHumanPose,
  parts: readonly string[],
  value: number,
): void {
  let node: object = pose;
  for (const part of parts.slice(0, -1)) {
    // A typed pose holds an object or nothing on every inner path.
    if (Reflect.get(node, part) === undefined)
      Reflect.set(
        node,
        part,
        node === pose && (part === "arms" || part === "legs")
          ? { left: {}, right: {} }
          : {},
      );
    node = Reflect.get(node, part) as object;
  }
  Reflect.set(node, parts[parts.length - 1]!, value);
}
