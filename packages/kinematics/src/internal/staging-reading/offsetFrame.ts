import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { PlainFrame } from "./PlainFrame";

/**
 * Place a frame in another one that was read.
 *
 * @param declared How the other one was declared, for the rule of a frame that is not rigid.
 */
export function offsetFrame(
  from: IAutoMovieResolvedFrame,
  declared: PlainFrame,
  by: IAutoMovieRigidTransform,
): IAutoMovieResolvedFrame {
  if (from.type !== "derived")
    return { ...from, transform: AutoMovieGeometryRigidTransform.prepareCompose(from.transform)(by) };
  if (from.rule.type === "offset")
    return { ...from, rule: { ...from.rule, by: AutoMovieGeometryRigidTransform.prepareCompose(from.rule.by)(by) } };
  return {
    type: "derived",
    rule: { type: "offset", from: declared, by },
    of: [from],
    bodies: new Int32Array(0),
    statements: new Int32Array(0),
    moment: -1,
  };
}
