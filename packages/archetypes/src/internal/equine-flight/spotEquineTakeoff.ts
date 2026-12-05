import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { IQuadrupedStridePlanMoved } from "../quadruped-gait/IQuadrupedStridePlanMoved";
import type { IEquineJumpCandidate } from "./IEquineJumpCandidate";
import type { IEquineJumpFlight } from "./IEquineJumpFlight";
import type { IEquineJumpRequest } from "./IEquineJumpRequest";
import type { IEquineJumpSpot } from "./IEquineJumpSpot";
import type { IEquineJumpTrial } from "./IEquineJumpTrial";
import type { IEquineObstacleSample } from "./IEquineObstacleSample";
import type { IEquineObstacleObstacle } from "./IEquineObstacleObstacle";
import { leastEquineFlight } from "./leastEquineFlight";

/**
 * One candidate takeoff stride's best spot: the approach's strides lengthen or
 * shorten, each within the gait's declared timing spread at its speed, spread
 * from the leg's start to the push-off, to bring the takeoff to the spot whose
 * flight is least.
 *
 * Riders and horses adjust the approach's strides to meet a fence's takeoff;
 * here the adjustment is bounded by the measured between-horse spread of stride
 * time at the speed (`AutoMovieArchetypeQuadrupedGait.ITiming.deviation`), so
 * every adjusted stride keeps a measured clock.
 * Parameter request: The admitted jump.
 * Parameter plan: The trajectory plan.
 * Parameter trial: Assemble the ride with moved landings, without a hold or with a
 * flight's.
 * Parameter candidate: The candidate's event phases.
 * Parameter gait: The candidate stride's gait.
 * Returns: The spot's flight and its seconds, or undefined when no spot takes
 * off before the first obstacle and clears it within the leg.
 */
export function spotEquineTakeoff(
  request: IEquineJumpRequest,
  plan: AutoMovieArchetypeTrajectory.IPlan,
  trial: (
    moved: readonly IQuadrupedStridePlanMoved[],
    flight: IEquineJumpFlight | undefined,
  ) => IEquineJumpTrial,
  candidate: IEquineJumpCandidate,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
): IEquineJumpSpot | undefined {
  const unflown: IEquineJumpTrial = trial(candidate.moved, undefined);
  function at(phase: number): number {
    return unflown.strides.secondsAt(phase);
  }
  // A takeoff at or past the first obstacle has nothing left to jump.
  if (plan.at(at(candidate.takeoff)).distance >= request.obstacles[0]!.from)
    return undefined;
  const nominal: IEquineJumpFlight = flown(unflown, candidate, LONGEST);
  const midair: IEquineObstacleSample = trial(candidate.moved, nominal).sample(
    nominal.hold.start + nominal.hold.duration / 2,
  );

  // The adjustment's reach on each side, from the declared spread of stride time.
  const push: number = at(candidate.push);
  const window: number =
    push - Math.max(unflown.clock.start, plan.when(request.start));
  const timing: AutoMovieArchetypeQuadrupedGait.ITiming = unflown.clock.timing[gait](
    push,
  );
  const shifts: number[] = [0];
  if (window > 0 && timing.deviation > 0 && timing.stride > timing.deviation)
    for (const sign of [-1, 1]) {
      const reach: number =
        window *
        (1 - timing.stride / (timing.stride + sign * timing.deviation));
      for (let k: number = 1; k <= SPOTS; k++) shifts.push((reach * k) / SPOTS);
    }

  // A gap's landing is read once, where the unheld ride lands its first fore.
  const landed: IEquineObstacleSample | undefined = request.obstacles.some(
    (obstacle: IEquineObstacleObstacle): boolean => obstacle.top === 0,
  )
    ? unflown.sample(at(candidate.landing))
    : undefined;
  let best: IEquineJumpSpot | undefined;
  for (const shift of shifts) {
    const seconds: number | undefined = leastEquineFlight(
      request,
      plan,
      unflown,
      candidate,
      midair,
      unflown.centre,
      landed,
      shift,
    );
    if (seconds !== undefined && (best === undefined || seconds < best.seconds))
      best = {
        seconds,
        flight: flown(unflown, candidate, seconds, shift, window),
      };
  }
  return best;
}

/**
 * A candidate's flight of a given length, held on its unheld trial's clock, its
 * approach adjusted by a shift spread over a window before the push-off.
 */
function flown(
  unflown: IEquineJumpTrial,
  candidate: IEquineJumpCandidate,
  seconds: number,
  shift: number = 0,
  window: number = 0,
): IEquineJumpFlight {
  function at(phase: number): number {
    return unflown.strides.secondsAt(phase);
  }
  return {
    moved: candidate.moved,
    hold: {
      start: at(candidate.hold) + shift,
      duration: seconds - (at(candidate.landing) - at(candidate.takeoff)),
    },
    ...(shift === 0
      ? {}
      : {
          stretch: {
            start: at(candidate.push) - window,
            duration: shift,
            over: window,
          },
        }),
    phase: candidate.hold,
    takeoff: candidate.takeoff,
    landing: candidate.landing,
    approach: candidate.approach,
    recovery: candidate.recovery,
    push: candidate.push,
    absorb: candidate.absorb,
  };
}

/**
 * The nominal flight whose middle posture a candidate's closed form reads,
 * seconds: the longest aerial time Clayton, St George, Sinclair and Hobbs 2021
 * (J Equine Vet Sci 104:103698, Table 1) measured over Olympic fences, 0.73 s
 * over the 1.50 m by 1.80 m spread (verticals to 1.60 m, 0.54 to 0.69 s),
 * fences near the jump's admitted height. Its middle shows the trunk level and
 * the limbs tucked as a real flight's.
 */
const LONGEST: number = 0.73;

/**
 * Takeoff spots tried on each side of a candidate stride's own, evenly across
 * the approach's admitted adjustment: authored, a resolution; the rounds then
 * measure the chosen spot.
 */
const SPOTS: number = 10;
