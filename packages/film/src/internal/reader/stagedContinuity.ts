import type {
  IAutoMovieProductionReader, IAutoMovieResolvedRig, IAutoMovieSequenceShot, IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import type { IStagedScene } from "../staged/IStagedScene";
import { compareBodies } from "../staged/compareBodies";
import { stagedBody } from "../staged/stagedBody";

/**
 * Compare one body of a staging across a hard cut. A text says why it does not
 * continue.
 *
 * Every link is compared, because a body whose root stays can still jump with a
 * limb. The published change is that of the root, which is what `compared` names. A
 * requirement of one link compares and publishes that link alone.
 */
export function stagedContinuity(
  previous: IStagedScene,
  current: IStagedScene,
  before: number,
  after: number,
  { node, component, link, tolerance }: IAutoMovieSequenceShot.IContinuity,
): Pick<IAutoMovieProductionReader.IContinuity, "compared" | "part" | "change"> | string {
  if (component === "scale") return `No body of a staging has a scale, so that of "${node}" is not measured.`;
  // @todo A published result cannot say that channels were compared. The weights
  // of a body are compared by `compareBodies` once it can.
  if (component === "weights") return `The ${component} of "${node}" are not compared across a cut.`;
  const [first, second]: readonly [number | null, number | null] = [stagedBody(previous, node), stagedBody(current, node)];
  if (first === null || second === null) return `"${node}" is no body of the staging ${first === null ? "before" : "after"} the cut.`;
  const [one, two]: readonly [IAutoMovieStagedSampleBody, IAutoMovieStagedSampleBody] =
    [previous.read(before, "left").bodies[first]!, current.read(after).bodies[second]!];
  if (one.type === "absent" || two.type === "absent")
    return `"${node}" does not exist ${one.type === "absent" ? `at ${before} s before` : `at ${after} s after`} the cut.`;
  const rig: IAutoMovieResolvedRig = previous.motion.bodies[first]!.rig;
  if (rig.digest !== current.motion.bodies[second]!.rig.digest) return `"${node}" has another rig after the cut.`;
  const only: number | undefined = link === undefined ? undefined : rig.links.findIndex(({ id }): boolean => id === link);
  if (only === -1) return `"${node}" has no link "${link}".`;
  const { number, change } = compareBodies(one, two, component, only);
  if (change > tolerance)
    return `The ${component} of "${node}/${rig.links[number]!.id}" changes by ${change} ${
      component === "rotation" ? "radians" : "metres"}, more than ${tolerance}.`;
  if (only !== undefined) return { compared: "links", part: rig.links[only]!.id, change };
  return { compared: "root", change: compareBodies(one, two, component, 0).change };
}
