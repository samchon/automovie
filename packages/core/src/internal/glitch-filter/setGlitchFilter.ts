import type { AutoMovieCorePhysicalGlitchFilter } from "../../physics/dynamics/AutoMovieCorePhysicalGlitchFilter";

/** Set a glitch filter to a value with its count cleared (reference l.65-75). */
export function setGlitchFilter(
  value: boolean,
): AutoMovieCorePhysicalGlitchFilter.IState {
  return { value, count: 0 };
}
