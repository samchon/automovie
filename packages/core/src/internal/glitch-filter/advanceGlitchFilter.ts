import type { AutoMovieCorePhysicalGlitchFilter } from "../../physics/dynamics/AutoMovieCorePhysicalGlitchFilter";

/**
 * Advance a glitch-filtered boolean by one update.
 *
 * Ported from IHMC Open Robotics Software, tag 201903_Stable (Apache-2.0):
 * ihmc-robotics-toolkit/src/main/java/us/ihmc/robotics/math/filters/
 * GlitchFilteredYoBoolean.java, set(boolean) l.68-75 and update(boolean)
 * l.77-89.
 */
export function advanceGlitchFilter(
  input: AutoMovieCorePhysicalGlitchFilter.IInput,
): AutoMovieCorePhysicalGlitchFilter.IState {
  const count: number =
    input.value !== input.state.value ? input.state.count + 1 : 0;

  // Reaching the window sets the value, which resets the count (l.68-75).
  return count >= input.window
    ? { value: input.value, count: 0 }
    : { value: input.state.value, count };
}
