import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieRigJointMotion } from "@automovie/interface";

import type { IRigPairs } from "./IRigPairs";

/** Say what a part is, so that two parts of one description can change places. */
export function describeRigPart(
  { rig, names }: AutoMovieGeometryRigReadingOperations.IRigLayout,
  space: keyof IRigPairs,
  id: string,
): string {
  if (space === "end") return "an end";
  if (space === "frame") {
    const { kind, index } = names.frames.get(id)!;
    return kind === "site"
      ? `a site on a ${rig.sites![index]!.on.type}`
      : `a ${kind}`;
  }
  const { kind, index } = names.coordinates.get(id)!;
  if (kind === "share")
    return `a share of ${rig.shares![index]!.parts.length} parts`;
  if (kind === "channel") return `a channel in ${rig.channels![index]!.unit}`;
  const motion: IAutoMovieRigJointMotion = rig.joints![index]!.motion;
  if (motion.type === "ball") return "a ball";
  return motion.axes.length === 0
    ? "a rigid joint"
    : `a joint with the axes ${motion.axes.map((axis): string => axis.motion).join(", ")}`;
}
