import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";
import {
  AutoMoviePhysicsLooseFollowing,
  type AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import type { ITimed } from "../leg-solving/ITimed";

/**
 * Tell what moves a part: a simulation, the lag behind what carries it, or, for loose joints, the pose of its body.
 *
 * It is decided by what the author asks and states about a loose part, and by nothing of the
 * movement. So the part is moved in one way through all of its life. A whole body is always
 * simulated here, and so are joints that a change releases.
 */
export function moverOfLoose(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  { body, loose }: AutoMoviePhysicsLooseSimulation.IPart,
): AutoMoviePhysicsLooseFollowing.IChosen["by"] {
  if (loose === null) return "simulation";
  const { rig, simulates = [], from, to } = staging.bodies[body]!;
  const part = rig.rig.loose?.[loose];
  if (part === undefined) return "simulation";
  const { id } = part;
  const fromSecond: number = seconds[from]!;
  const toSecond: number = seconds[to]!;
  const stated: AutoMoviePhysicsLooseFollowing.IStated[] = [];
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const resolved: IAutoMovieResolvedStatement = staging.statements[i]!;
    if (seconds[resolved.from]! <= toSecond && fromSecond <= seconds[resolved.to]!) {
      const kind: AutoMoviePhysicsLooseFollowing.IStated | null = statedBy(resolved);
      if (kind !== null) stated.push(kind);
    }
  }
  return AutoMoviePhysicsLooseFollowing.choose({
    type: part.type,
    simulated: simulates.includes(loose),
    stated,
  }).by;

  /** What one statement does with the part. */
  function statedBy(
    { statement, frames, sets, bodies }: IAutoMovieResolvedStatement,
  ): AutoMoviePhysicsLooseFollowing.IStated | null {
    switch (statement.type) {
      case "relation":
        return (frames[0] && isOnPart(frames[0])) || (frames[1] && isOnPart(frames[1])) ? "held" : null;
      case "cut":
      case "shape":
        return bodies[0] === body && statement.loose === id
          ? (statement.type === "cut" ? "cut" : "shaped")
          : null;
      case "meeting":
        return isReached(sets) ? "met" : null;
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
      case "set":
        return null;
      case "influence":
        switch (statement.law.type) {
          case "force":
          case "impulse":
            return isOnPart(frames[0]!) ? "pushed" : null;
          case "tie":
            return frames.some(isOnPart) ? "held" : null;
          case "field":
          case "fluid":
            return isReached(sets) ? "immersed" : null;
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
