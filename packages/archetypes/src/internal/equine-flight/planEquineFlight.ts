import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { IQuadrupedStridePlanMoved } from "../quadruped-gait/IQuadrupedStridePlanMoved";
import { EQUINE_JUMP_ROUNDS } from "./EQUINE_JUMP_ROUNDS";
import { EQUINE_JUMP_SETTLE } from "./EQUINE_JUMP_SETTLE";
import type { IEquineJumpFlight } from "./IEquineJumpFlight";
import type { IEquineJumpRequest } from "./IEquineJumpRequest";
import type { IEquineJumpTrial } from "./IEquineJumpTrial";
import { planEquineJump } from "./planEquineJump";
import { shortfallEquineObstacle } from "./shortfallEquineObstacle";

/**
 * Plan a jump's flight and confirm it on the flown body: the closed-form plan
 * (`EquineJump.plan`), then rounds that measure every displayed part over the
 * obstacles (`EquineObstacle.shortfall`), lengthening the held flight by a
 * shortfall's request and shortening it by half a surplus until the tightest
 * part clears within `EquineJump.SETTLE`, at most `EquineJump.ROUNDS` times.
 * @param archetype The source archetype name.
 * @param request The admitted jump.
 * @param plan The trajectory plan.
 * @param trial Assemble the ride with moved landings and, once known, the
 * flight, skipping the footing check.
 * @returns The flight that clears every obstacle by the clearance.
 * @throws {AutoMovieArchetypeRefusal} As `EquineJump.plan` refuses an approach.
 * @throws {RangeError} When the flight still falls short after the last round.
 */
export function planEquineFlight(
  archetype: string,
  request: IEquineJumpRequest,
  plan: AutoMovieArchetypeTrajectory.IPlan,
  trial: (
    moved: readonly IQuadrupedStridePlanMoved[],
    flight: IEquineJumpFlight | undefined,
  ) => IEquineJumpTrial,
): IEquineJumpFlight {
  let flight: IEquineJumpFlight = planEquineJump(
    archetype,
    request,
    plan,
    trial,
  );
  for (let round: number = 0; ; round++) {
    const flown: IEquineJumpTrial = trial(flight.moved, flight);
    const extra: number = shortfallEquineObstacle(
      plan,
      request.start,
      request.obstacles,
      request.clearance,
      flown.strides.secondsAt(flight.takeoff),
      flown.strides.secondsAt(flight.landing),
      flown.sample,
    );
    if (extra <= 0 && extra > -EQUINE_JUMP_SETTLE) return flight;
    if (round === EQUINE_JUMP_ROUNDS) {
      if (extra <= 0) return flight;
      throw new RangeError(
        `The jump's flight still misses its clearance by ${extra} s after ${round} rounds`,
      );
    }

    // A shortfall extends the hold by its whole request; a surplus shortens it by half, so the flight approaches the least clearing one from the clear side.
    const duration: number =
      flight.hold.duration + (extra > 0 ? extra : extra / 2);
    if (duration <= 0) return flight;
    flight = { ...flight, hold: { ...flight.hold, duration } };
  }
}
