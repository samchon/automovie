import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { AutoMovieKinematicsTieCarrying } from "../../services/AutoMovieKinematicsTieCarrying";
import { carryBodyTies } from "../joint-keeping/carryBodyTies";

/**
 * Read what the ties of the bodies that begin to exist in a leg remember from the poses in which it has
 * them begin.
 *
 * A statement can place a body at its first second otherwise than it is declared, and its ties can bind
 * otherwise there. The leg is then played once more with these states. They are not read a second time,
 * so a pose and a tie that change each other cost one round.
 *
 * @param props.from Second at which the leg begins.
 * @param props.until Second at which it ends.
 * @returns `null` where the leg was played with the right ones.
 */
export function readBegunTies(props: {
  readonly staging: Pick<IAutoMovieResolvedStaging, "staging" | "bodies">;
  readonly seconds: Float64Array;
  readonly ties: AutoMovieKinematicsStepPlaying.ILegTies;
  readonly motion: () => IAutoMovieStagedMotion | null;
  readonly from: number;
  readonly until: number;
}): AutoMovieKinematicsStepPlaying.ILegTies | null {
  const { staging: { staging, bodies }, seconds, ties, from, until } = props;
  if (ties.isRead) return null;
  const states: Map<string, readonly ITieState[]> = new Map(ties.states);
  let isOther: boolean = false;
  for (const [number, body] of bodies.entries()) {
    const known: readonly ITieState[] | undefined = ties.states.get(body.id);
    const begin: number = seconds[body.from]!;
    if (
      known === undefined ||
      !(from <= begin && begin < until && begin < seconds[body.to]!)
    )
      continue;
    const motion: IAutoMovieStagedMotion | null = props.motion();
    if (motion === null) return null;
    const misses = AutoMovieKinematicsTieCarrying.missesOf(body.rig, staging.tolerance);
    const read: readonly ITieState[] = carryBodyTies(
      body,
      body.start?.ties ?? null,
      AutoMovieKinematicsTieCarrying.valuesAt(motion, number, begin, "right"),
      staging.tolerance,
      misses,
    );
    states.set(body.id, read);
    let miss = Infinity;
    for (const value of misses) miss = Math.min(miss, value);
    const isNear = (one: number, other: number): boolean =>
      Math.abs(one - other) <= miss;
    isOther ||= read.some(({ engaged, at, caught }, index) => {
      const old: ITieState = known[index]!;
      return (
        engaged !== old.engaged ||
        !isNear(at, old.at) ||
        !isNear(caught ?? 0, old.caught ?? 0)
      );
    });
  }
  return isOther ? { ...ties, states, isRead: true } : null;
}

type ITieState = AutoMovieGeometryRigRoomOperations.ITieState;
