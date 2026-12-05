import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";

/**
 * Require every relief to vanish to first order at a collapsed pole.
 *
 * Throws otherwise.
 */
export function admitPole(height: readonly number[], collapsed: boolean): void {
  if (collapsed && height.some((x: number): boolean => x !== 0))
    throw new AutoMovieEngineLoftAdmissionError(
      "A deformed pole has no retained collapsed cap value.",
    );
}
