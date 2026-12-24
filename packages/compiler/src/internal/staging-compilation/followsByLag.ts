import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";
import {
  AutoMoviePhysicsLooseFollowing,
  type AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import type { ITimed } from "./ITimed";

/**
 * Whether a part only follows what carries it, a little late, so that nothing simulates it.
 *
 * It is decided by what the author asks and states about a loose part, and by nothing of the
 * movement. So the part is moved in one way through all of its life. A whole body never follows
 * so, and neither do joints that a change releases.
 */
export function followsByLag(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  { body, loose }: AutoMoviePhysicsLooseSimulation.IPart,
): boolean {
  if (loose === null) return false;
  const { rig, simulates = [], from, to } = staging.bodies[body]!;
  const part = rig.rig.loose?.[loose];
  if (part === undefined) return false;
  const { id } = part;
  return AutoMoviePhysicsLooseFollowing.choose({
    type: part.type,
    held: part.type !== "joints" && part.fixed.some(({ points }) => points.length > 0),
    simulated: simulates.includes(loose),
    stated: staging.statements.flatMap((resolved) =>
      seconds[resolved.from]! <= seconds[to]! && seconds[from]! <= seconds[resolved.to]!
        ? statedBy(resolved)
        : [],
    ),
  }).by === "lag";

  /** What one statement does with the part. */
  function statedBy(
    { statement, frames, sets, bodies }: IAutoMovieResolvedStatement,
  ): readonly AutoMoviePhysicsLooseFollowing.IStated[] {
    switch (statement.type) {
      case "relation":
        return frames.slice(0, 2).some(isOnPart) ? ["held"] : [];
      case "cut":
      case "shape":
        return bodies[0] === body && statement.loose === id
          ? [statement.type === "cut" ? "cut" : "shaped"]
          : [];
      case "meeting":
        return isReached(sets) ? ["met"] : [];
      case "addition":
      case "base":
      case "condition":
      case "coupling":
      case "goal":
      case "instant":
      case "keys":
      case "lock":
      case "manner":
      case "path":
      case "release":
      case "replace":
        return [];
      case "influence":
        switch (statement.law.type) {
          case "force":
          case "impulse":
            return isOnPart(frames[0]!) ? ["pushed"] : [];
          case "tie":
            return frames.some(isOnPart) ? ["held"] : [];
          case "field":
          case "fluid":
            return isReached(sets) ? ["immersed"] : [];
        }
    }
  }

  /** Whether a frame lies on the matter of the part now, alone or among others. */
  function isOnPart(frame: IAutoMovieResolvedFrame): boolean {
    if (frame.type === "loose")
      return frame.body === body && rig.sites[frame.site]!.loose === loose;
    return frame.type === "derived" &&
      frame.rule.type !== "held" &&
      frame.rule.type !== "delayed" &&
      frame.rule.type !== "base" &&
      frame.of.some(isOnPart);
  }

  function isReached(sets: IAutoMovieResolvedStatement["sets"]): boolean {
    return sets.some(({ parts, carried }) =>
      carried || parts.some((one) => one.body === body));
  }
}
