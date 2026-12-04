import type { IAutoMovieHumanPose } from "@automovie/interface";

import { scalar } from "./scalar";
import { CATALOGUE } from "./CATALOGUE";

export function blend(
  from: IAutoMovieHumanPose,
  to: IAutoMovieHumanPose,
  weight: number,
): IAutoMovieHumanPose {
  if (weight < 0 || weight > 1)
    throw new Error("Human pose blend requires a closed-unit weight");
  const pose: IAutoMovieHumanPose = {};
  for (const row of CATALOGUE) {
    const a: number = scalar(from, row);
    const b: number = scalar(to, row);
    if (a === 0 && b === 0) continue;
    assign(pose, row.parts, a + (b - a) * weight);
  }
  return pose;
}

/*
 * Write an already canonical numeric leaf without exposing an untyped authoring API.
 */
function assign(
  pose: IAutoMovieHumanPose,
  parts: readonly string[],
  value: number,
): void {
  let node: object = pose;
  for (const part of parts.slice(0, -1)) {
    const child: unknown = Reflect.get(node, part);
    if (typeof child !== "object" || child === null)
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
