import { AutoMovieCoreMotionSail } from "@automovie/core";

/**
 * Prepare a tack through the wind or a jibe through the downwind heading.
 *
 * @see {@link https://github.com/samchon/automovie/blob/ef3713dcc0c6a54f1dff9d9ba1bf6167c6ca1929/packages/core/src/motion/evaluation/AutoMovieCoreMotionSail.ts | Sail turn and film-clock contract}
 * @see {@link https://www.sailing.org/inside-world-sailing/rules-regulations/racingrules | World Sailing Racing Rules 2025–2028, Appendix C rule 13}
 */
export function turn(
  props: AutoMovieCoreMotionSail.ITurn,
): ReturnType<typeof AutoMovieCoreMotionSail.turn> {
  return AutoMovieCoreMotionSail.turn(props);
}
