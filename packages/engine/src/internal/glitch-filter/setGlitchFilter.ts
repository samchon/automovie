import type { AutoMovieEnginePhysicalGlitchFilter } from "../../physics/AutoMovieEnginePhysicalGlitchFilter";

/** Set a glitch filter to a value with its count cleared (reference l.65-75). */
export function setGlitchFilter(
  value: boolean,
): AutoMovieEnginePhysicalGlitchFilter.IState {
  return { value, count: 0 };
}
