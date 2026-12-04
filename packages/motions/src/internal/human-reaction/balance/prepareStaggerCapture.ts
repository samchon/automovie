import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";
import { humanTimingSeconds } from "../../../compose/internal/humanTimingSeconds";
import type { StaggerPendulum } from "./StaggerPendulum";
import { STAGGER_REACTION } from "./stagger-bounds/STAGGER_REACTION";
import { STAGGER_TRANSFER } from "./stagger-bounds/STAGGER_TRANSFER";
import { STAGGER_STEP_TIME } from "./stagger-bounds/STAGGER_STEP_TIME";
import { STAGGER_LATERAL } from "./stagger-bounds/STAGGER_LATERAL";
import { STAGGER_STEP_LENGTH } from "./stagger-bounds/STAGGER_STEP_LENGTH";
import { STAGGER_MAX_STEPS } from "./stagger-bounds/STAGGER_MAX_STEPS";
import { staggerCaptureDistance } from "./staggerCaptureDistance";
import type { IStaggerRecoveryState } from "./stagger-recover/IStaggerRecoveryState";

/**
 * The N-step capture distance of a pushed body in closed form (Koolen et al.
 * 2012, Int J Robot Res 31:1094, eqs. 13, 25, 26): with `q = e^(-omega0 T_s)`
 * per step of time `T_s`, a body whose extrapolated centre of mass starts
 * within `d_N = r_max + l_max q (1 - q^N) / (1 - q)` of its stance ankle can be
 * caught in N steps, `r_max` the base's reach from the ankle and `l_max` the
 * longest step; the first step, after its own time `T_1`, gives `r_max +
 * (l_max
 *
 * - R_max + d_(N-1)) e^(-omega0 T_1)`.
 *
 * Koolen's model steps instantly, onto an optimally oriented foot, anywhere in
 * a disc of radius `l_max`; this recovery's steps take their measured times,
 * land in a region inside that disc and must be admitted by the legs. Every
 * bound here is taken at its most permissive (the largest sole reach, the
 * longest measured step in any direction, the shortest measured swing), so a
 * push outside `d_N` is caught by no recovery of N steps here either: the
 * distance is a necessary screen, never the decision, which stays with the
 * steps (`staggerStep`) and the admission (`staggerAdmission`).
 * Parameter pendulum: The push's pendulum.
 * Returns: The capture distances by step count, and the readers of a state's
 * own offset and of the fewest steps whose distance covers it.
 */
export function prepareStaggerCapture(
  pendulum: StaggerPendulum,
): IStaggerCaptureResult {
  const STEP_TIME: typeof STAGGER_STEP_TIME = STAGGER_STEP_TIME;
  const STEP_LENGTH: typeof STAGGER_STEP_LENGTH = STAGGER_STEP_LENGTH;
  const REACTION: typeof STAGGER_REACTION = STAGGER_REACTION;
  const TRANSFER: typeof STAGGER_TRANSFER = STAGGER_TRANSFER;
  const STEPS: typeof STAGGER_MAX_STEPS = STAGGER_MAX_STEPS;
  const w: number = pendulum.w;
  const body: StaggerPendulum["body"] = pendulum.body;
  const { left, right }: StaggerPendulum["entered"] = pendulum.entered;

  // The most permissive bounds: the farthest sole point from its ankle, the
  // longest measured step, the shortest measured swing.
  const reach: number = Math.max(
    ...(["left", "right"] as const).flatMap(
      (side: AutoMovieHumanSide): number[] =>
        pendulum.outlines[side].map(
          (q: IAutoMovieVector3): number =>
            Math.hypot(
              q.x - pendulum.entered[side].ankle.x,
              q.z - pendulum.entered[side].ankle.z,
            ),
        ),
    ),
  );

  // A step's region is measured from where the foot stood beside the stance
  // foot, so a landing lies within the longest step plus the entry's ankle
  // separation of the stance ankle.
  const longest: number =
    Math.max(STEP_LENGTH.forward, STEP_LENGTH.side, STEP_LENGTH.backward) *
      body.measure.stature +
    Math.hypot(
      left.ankle.x - right.ankle.x,
      left.ankle.z - right.ankle.z,
    );
  const shortest: number = Math.min(
    STEP_TIME.forward,
    STEP_TIME.side,
    STEP_TIME.backward,
  );

  // The first step lifts off no sooner than the unloaded leg of a sideways
  // push does (`LATERAL.footOff` of the reaction and weight shift).
  const first: number =
    Math.min(1, STAGGER_LATERAL.footOff) *
      (humanTimingSeconds(REACTION) +
        humanTimingSeconds(TRANSFER)) +
    shortest;
  const distance: (steps: number) => number = staggerCaptureDistance({
    w,
    reach,
    longest,
    step: shortest,
    first,
  });

  // The push's own distance: its extrapolated centre of mass from the
  // nearer entry ankle, and the fewest steps whose distance covers it.
  function offset(state: IStaggerRecoveryState): number {
    const xi: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      pendulum.centre,
      pendulum.xi(state),
    );
    return Math.min(
      Math.hypot(xi.x - left.ankle.x, xi.z - left.ankle.z),
      Math.hypot(xi.x - right.ankle.x, xi.z - right.ankle.z),
    );
  }
  return {
    distance,
    offset,
    fewest: (state: IStaggerRecoveryState): number => {
      const read: number = offset(state);
      let fewest: number = 0;
      while (fewest <= STEPS && distance(fewest) < read) fewest++;
      return fewest;
    },
  };
}

/*
 * The record of `IStaggerCaptureResult`'s site.
 */
type IStaggerCaptureResult = {
  distance: (steps: number) => number;
  offset: (state: IStaggerRecoveryState) => number;
  fewest: (state: IStaggerRecoveryState) => number;
};
