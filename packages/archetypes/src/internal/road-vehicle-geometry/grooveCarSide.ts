import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { sum } from "../authored-measures/sum";
import type { CarDimension } from "./CarDimension";
import type { ICarLayout } from "./ICarLayout";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/**
 * The groove that guides a sliding door, in the wall behind its opening. It lies on the
 * belt line, over the wheel arch.
 *
 * @returns Its lower and its upper edge above the ground, and its length: the way of the
 *   door and the arm that runs in it.
 */
export function grooveCarSide(
  l: ICarLayout,
): Record<"foot" | "head" | "length", Bind<number>> {
  return {
    foot: l.belt,
    head: sum(l.belt, l.build.sliding.groove),
    length: sum(l.d.sideDoorWidth, l.build.sliding.arm.length),
  };
}
