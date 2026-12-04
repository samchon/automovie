import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";

/*
 * A retained collapsed pole requires every feature's value/first orders to
 * vanish.
 */
export function admitPole(height: readonly number[], collapsed: boolean): void {
  if (collapsed && height.some((x: number): boolean => x !== 0))
    throw new AutoMovieEngineLoftAdmissionError(
      "A deformed pole has no retained collapsed cap value.",
    );
}
