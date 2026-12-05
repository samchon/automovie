import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * What a foot in flight claims of the pelvis: it bears nothing, so it asks no
 * lowering of its own, only what its stance claimed as it left and what its
 * next stance claims as it lands, passed from one to the other on a
 * minimum-jerk weight (Flash and Hogan 1985), so the pelvis is continuous
 * with its rate through both contact events.
 * Parameter ends: The lowering the leg claims at its toe-off and at its heel
 * strike, metres.
 * Returns: The claim at a ratio of the swing, metres.
 */
export function prepareRunStanceAirborne(
  ends: readonly [number, number],
): (u: number) => number {
  const left: number = ends[0];
  const gap: number = ends[1] - ends[0];
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (u: number): number =>
    left + gap * share(Math.min(1, Math.max(0, u)));
}
