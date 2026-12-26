import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieProductionReader,
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieSequenceShot,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import type { IStagedScene } from "../staged/IStagedScene";
import { compareBodies } from "../staged/compareBodies";
import { stagedBody } from "../staged/stagedBody";

/**
 * Compare one body of a staging across a hard cut. A text says why it does not
 * continue.
 *
 * Every link is compared, because a body whose root stays can still jump with a
 * limb, and `weights` compares every channel. The published change is the greatest
 * one, with the link or channel that has it. A requirement of one link compares
 * that link alone.
 */
export function stagedContinuity(
  previous: IStagedScene,
  current: IStagedScene,
  before: number,
  after: number,
  { node, component, link, tolerance }: IAutoMovieSequenceShot.IContinuity,
  poses?: () => readonly [IAutoMovieStagedSample, IAutoMovieStagedSample],
): Pick<IAutoMovieProductionReader.IContinuity, "compared" | "part" | "change"> | string {
  if (component === "weights" && link !== undefined)
    return `The weights of "${node}" belong to the whole body and not to its link "${link}".`;
  const [first, second]: readonly [number | null, number | null] = [
    stagedBody(previous, node),
    stagedBody(current, node),
  ];
  if (first === null || second === null)
    return `"${node}" is no body of the staging ${first === null ? "before" : "after"} the cut.`;
  const samples = poses?.();
  const one: IAutoMovieStagedSampleBody =
    (samples?.[0] ?? previous.read(before, "left")).bodies[first]!;
  const later: IAutoMovieStagedSampleBody =
    (samples?.[1] ?? current.read(after)).bodies[second]!;
  if (one.type === "absent" || later.type === "absent")
    return `"${node}" does not exist ${one.type === "absent" ? `at ${before} s before` : `at ${after} s after`} the cut.`;
  const rig: IAutoMovieResolvedRig = previous.motion.bodies[first]!.rig;
  const next: IAutoMovieResolvedRig = current.motion.bodies[second]!.rig;
  if ((rig.whole?.digest ?? rig.digest) !== (next.whole?.digest ?? next.digest))
    return `"${node}" has another rig after the cut.`;
  // Two stagings of one body can number its links otherwise.
  const { matchRigs, pickRows } = AutoMovieGeometryRigPoseOperations;
  let two: Pick<typeof later, "frames" | "values"> = later;
  if (rig.digest !== next.digest) {
    const same = matchRigs(next, rig);
    two = {
      frames: component === "weights" ? later.frames : pickRows(later.frames, same.links, 7),
      values: component === "weights" ? pickRows(later.values, same.coordinates, 1) : later.values,
    };
  }
  if (component === "weights") {
    const channels: readonly number[] = rig.coordinates.flatMap(
      ({ motion }, i): number[] => motion === "channel" ? [i] : [],
    );
    if (!channels.length)
      return `"${node}" has no channel whose weight could be compared.`;
    const { number, change } = compareBodies(one, two, "values", channels);
    const { of: part, unit }: IAutoMovieResolvedCoordinate = rig.coordinates[number]!;
    return change <= tolerance ? { compared: "values", part, change } :
      `The channel "${node}/${part}" changes by ${change} in the unit "${unit}", more than ${tolerance}.`;
  }
  const only: number[] | undefined = link === undefined
    ? undefined
    : rig.links.flatMap(({ id }, i): number[] => id === link ? [i] : []);
  if (only?.length === 0) return `"${node}" has no link "${link}".`;
  const { number, change } = compareBodies(one, two, component, only);
  const part: string = rig.links[number]!.id;
  return change <= tolerance ? { compared: "links", part, change } :
    `The ${component} of "${node}/${part}" changes by ${change} ${component === "rotation" ? "radians" : "metres"}, more than ${tolerance}.`;
}
