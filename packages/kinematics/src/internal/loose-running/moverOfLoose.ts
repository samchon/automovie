import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";
import {
  AutoMoviePhysicsLooseFollowing,
  type AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ILooseMover } from "./ILooseMover";

/**
 * Tell what moves a part: a simulation, the lag behind what carries it, or, for loose joints, the pose of its body.
 *
 * It is decided by what the author asks and states about a loose part, and by nothing of the
 * movement. A part named in `simulates` is simulated throughout its life. Otherwise a
 * sheet follows by its lag until a fitted support begins or a statement requires forces.
 * A whole body is always
 * simulated here, and so are joints that a change releases.
 */
export function moverOfLoose(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  { body, loose }: AutoMoviePhysicsLooseSimulation.IPart,
): ILooseMover {
  if (loose === null) return SIMULATED;
  const { rig, simulates = [], from, to } = staging.bodies[body]!;
  const part = rig.rig.loose?.[loose];
  if (part === undefined) return SIMULATED;
  const { id, type } = part;
  const simulated: boolean = simulates.includes(loose);
  const { by } = AutoMoviePhysicsLooseFollowing.choose({ type, simulated, stated: [] });
  if (by === "simulation") return SIMULATED;
  if (by === "pose") return { by, from: Infinity };

  const life: IAutoMovieMotionInterval = { start: seconds[from]!, end: seconds[to]! };
  const acts: IAct[] = [];
  for (const fit of staging.bodies[body]!.fittings ?? []) {
    if (fit.part !== loose) continue;
    const second = Math.max(life.start, seconds[fit.from]!);
    if (second < Math.min(life.end, seconds[fit.to]!)) acts.push({ second, kind: "held" });
  }
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const resolved: IAutoMovieResolvedStatement = staging.statements[i]!;
    const kind: AutoMoviePhysicsLooseFollowing.IStated | null = statedBy(resolved);
    if (kind === null) continue;
    const second: number = beginOf(i, resolved);
    if (second < Infinity) acts.push({ second, kind });
  }
  // What a statement did goes on behind its end. Any one that needs forces decides alone, and those before it
  // have not, so each is asked for by itself.
  for (const { second, kind } of acts.sort((a, b) => a.second - b.second))
    if (AutoMoviePhysicsLooseFollowing.choose({ type, simulated, stated: [kind] }).by === "simulation")
      return { by: "simulation", from: second };
  return { by, from: Infinity };

  /** What one statement does with the part. */
  function statedBy(
    { statement, frames, sets, bodies }: IAutoMovieResolvedStatement,
  ): AutoMoviePhysicsLooseFollowing.IStated | null {
    switch (statement.type) {
      case "relation":
        if (!(frames[0] && isOnPart(frames[0])) && !(frames[1] && isOnPart(frames[1]))) return null;
        // Surfaces that touch are a contact of the part. Only frames give a hold.
        return statement.meet === "frames" ? "held" : "met";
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

  /** Second of its life from which a statement acts on the part, or `Infinity` where it only touches this life or misses it. */
  function beginOf(
    number: number,
    { statement, frames }: IAutoMovieResolvedStatement,
  ): number {
    const whole: IAutoMovieMotionInterval = statementInterval(staging, seconds, number);
    if (whole.start > whole.end) return Infinity;
    const during: IAutoMovieMotionInterval | null =
      statement.type === "influence" || statement.type === "cut"
        ? lifeOfFrames(staging, seconds, frames, whole)
        : whole;
    if (during === null) return Infinity;
    const isAtOnce: boolean = statement.type === "cut"
      ? during.start === during.end
      : statement.type === "influence" && statement.law.type === "impulse";
    const isIn: boolean = life.start === life.end
      ? during.start <= life.start && life.end <= during.end
      : isAtOnce
        ? life.start <= during.start && during.start < life.end
        : during.start < during.end && during.start < life.end && life.start < during.end;
    return isIn ? Math.max(during.start, life.start) : Infinity;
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

/** What a statement does with the part, from a second of its life on. */
interface IAct {
  readonly second: number;
  readonly kind: AutoMoviePhysicsLooseFollowing.IStated;
}

const SIMULATED: ILooseMover = { by: "simulation", from: -Infinity };
