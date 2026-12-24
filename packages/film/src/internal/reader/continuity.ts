import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader,
  IAutoMovieProductionReader,
  IAutoMovieSequenceShot,
} from "@automovie/interface";

import type { IShotReader } from "./IShotReader";
import { eventSubject } from "./eventSubject";
import { stagedContinuity } from "./stagedContinuity";

/** Compare one channel across a hard cut. A text says why it does not continue. */
export function continuity(
  previous: IShotReader,
  current: IShotReader,
  before: number,
  after: number,
  requirement: IAutoMovieSequenceShot.IContinuity,
): Pick<IAutoMovieProductionReader.IContinuity, "compared" | "part" | "change"> | string {
  if (previous.binding.scene.id !== current.binding.scene.id ||
    previous.binding.scene.scope?.length !== current.binding.scene.scope?.length) return "The two plays show different scenes.";
  for (const [i, owner] of (previous.binding.scene.scope ?? []).entries()) {
    const next: typeof owner | undefined = current.binding.scene.scope?.[i];
    if (owner.type !== next?.type || owner.id !== next.id)
      return "The two plays show different scenes.";
  }
  if (previous.staged && current.staged)
    return stagedContinuity(previous.staged, current.staged, before, after, requirement);
  if (previous.staged || current.staged)
    return "Only one of the two plays has a staging, so they do not show one motion.";
  if (requirement.link !== undefined)
    return `A performance does not measure the link "${requirement.link}" of "${requirement.node}".`;
  function select(
    reader: IShotReader.IShot & IShotReader.IPerformed,
    filmSecond: number,
    left: boolean,
  ): IAutoMoviePerformanceReader.ISubject | null {
    const sample: ReturnType<typeof reader.reader.read> = reader.reader.read(
      left ? { filmSecond, side: "left" } : { filmSecond },
    );
    if (!sample.success) return null;
    return eventSubject({ performance: sample.value, environment: reader.stage }, requirement.node)?.performer ??
      null;
  }
  const a: IAutoMoviePerformanceReader.ISubject | null = select(
    previous,
    before,
    true,
  );
  const b: IAutoMoviePerformanceReader.ISubject | null = select(
    current,
    after,
    false,
  );
  if (!a || !b)
    return `"${requirement.node}" is not measured ${a ? "after" : "before"} the cut, or its name fits several performers.`;
  if (a.id !== b.id)
    return `"${requirement.node}" is "${a.id}" before the cut and "${b.id}" after it.`;
  // @todo The performance reader gives the rigid root of a body. Once it gives
  // the value of any channel by its address, scale, weights and every joint
  // are compared here with the same rule, and `compared` names the channel.
  if (
    requirement.component !== "rotation" &&
    requirement.component !== "translation"
  )
    return `The performance does not measure the ${requirement.component} of "${requirement.node}".`;
  const change: number = requirement.component === "rotation"
    ? AutoMovieGeometryQuaternion.angleAfterNormalize(
        a.root.rotation,
        b.root.rotation,
      )
    : AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.subtract(a.root.position, b.root.position),
      );
  if (change <= requirement.tolerance) return { compared: "root", change };
  return `The ${requirement.component} changes by ${change} ${requirement.component === "rotation" ? "radians" : "metres"}, more than ${requirement.tolerance}.`;
}
