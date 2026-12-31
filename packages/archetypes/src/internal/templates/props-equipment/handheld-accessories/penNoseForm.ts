import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../../../primitives/shapes/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * A ballpoint's nose cone and the refill that stands out of it: shares of the length, and of
 * the way from the writing ball to the barrel.
 */
const NOSE = [
  [0, 1],
  [0.1, 0.96],
  [0.3, 0.84],
  [0.52, 0.66],
  [0.7, 0.46],
  [0.78, 0.34],
  [0.785, 0.2],
  [0.93, 0.12],
  [0.98, 0.05],
  [1, 0],
] as const;

/**
 * The point of a pen from the end of its barrel down to its writing ball, along its own `+Y`.
 *
 * @param barrel Radius of the barrel, metres.
 * @param ball Radius of the writing ball, metres.
 * @param length From the barrel to the ball's end, metres.
 */
export function penNoseForm<D extends string>(
  barrel: Measure<D>,
  ball: Measure<D>,
  length: Measure<D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, D> {
  return AutoMovieArchetypeSketch.revolve<D>(
    NOSE.map(([up, share]) => ({
      x: sum<D>(scaled<D>(difference<never>(1, share), ball), scaled<D>(share, barrel)),
      y: scaled<D>(up, length),
    })),
  );
}

type Measure<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
