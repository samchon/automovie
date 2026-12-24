import type { IAutoMovieMaterial } from "@automovie/interface";

/**
 * How far light spreads inside skin before it leaves again, per channel, metres.
 *
 * Each is the standard deviation along one axis of the published diffusion
 * profile, a sum of six Gaussians `w exp(-r^2 / 2v)`: the root of the summed
 * `w v`, 1.383, 0.0682 and 0.0248 mm2 in red, green and blue. One Gaussian of
 * that width stands for the six, so the profile's sharp middle and its long red
 * tail are lost.
 *
 * @reference Eugene d'Eon and David Luebke, "Advanced Techniques for Realistic
 *   Real-Time Skin Rendering", GPU Gems 3, chapter 14, section 14.4.7, figure 14-13, 2007
 */
export const HUMAN_SKIN_DIFFUSION: NonNullable<IAutoMovieMaterial["subsurfaceRadius"]> =
  Object.freeze({ r: 0.001176, g: 0.000261, b: 0.000157 });
