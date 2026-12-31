import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import { coordinateAllowance } from "../least-work/coordinateAllowance";
import type { IMeasureContext } from "./IMeasureContext";
import { tieMovement } from "./tieMovement";

/**
 * Cut the time of a body where a tie of its rig engages, lets go or turns back.
 *
 * What a tie remembers is read from the motion alone, from where the body begins to exist. A rig
 * whose ties always bind has one stretch for each time in which it exists.
 */
export function tieStretches(
  { motion, staging }: Pick<IMeasureContext, "motion" | "staging">,
  number: number,
): readonly ITieStretch[] {
  const { rig } = staging.bodies[number]!;
  const { tolerance } = staging.staging;
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const allowance: Float64Array = Float64Array.from(rig.coordinates, (_, one) =>
    coordinateAllowance(rig, one, tolerance),
  );
  return body.exists.flatMap(({ start, end }): readonly ITieStretch[] => {
    const movement: AutoMovieGeometryRigRoomOperations.ITieMovement = tieMovement(motion, number, end);
    const stretches: ITieStretch[] = [];
    let states: readonly AutoMovieGeometryRigRoomOperations.ITieState[] = AutoMovieGeometryRigRoomOperations.carryTies(
      rig,
      null,
      Float64Array.from(rig.coordinates, (_, one) => movement.read(one, start)),
      allowance,
    );
    for (let from: number = start; ; ) {
      const next: AutoMovieGeometryRigRoomOperations.INextTieChange | null = AutoMovieGeometryRigRoomOperations.nextTieChange(
        rig,
        states,
        movement,
        { start: from, end },
        allowance,
        tolerance.time,
      );
      const last: boolean = next === null || next.second >= end;
      stretches.push({
        interval: { start: from, end: last ? end : next!.second },
        states,
        rig: AutoMovieGeometryRigRoomOperations.engageTies(rig, states),
      });
      if (last) return stretches;
      [from, states] = [next!.second, next!.states];
    }
  });
}

/** A time in which no tie of a rig changes its state. */
interface ITieStretch {
  readonly interval: IAutoMovieMotionInterval;

  /** What each coupling remembers, in their order. */
  readonly states: readonly AutoMovieGeometryRigRoomOperations.ITieState[];

  /** The rig with plain couplings alone. */
  readonly rig: IAutoMovieResolvedRig;
}
