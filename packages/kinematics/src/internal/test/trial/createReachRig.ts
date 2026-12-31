import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieRig } from "@automovie/interface";

/**
 * An arm of hinges at equal distances along Z, each with one coordinate `turn`, and the point `tip`
 * at its end. The hinges are named `h0`, `h1` and so on, from the root on.
 *
 * @param axes The axis about which each hinge turns.
 * @param length Metres from one hinge to the next, and from the last one to the tip.
 * @param rest Degrees at which each hinge rests.
 */
export function createReachRig(id: string, axes: readonly ("x" | "y")[], length: number, rest: number): IAutoMovieRig {
  return testInputs.createReachRig(id, axes, length, rest);
}
