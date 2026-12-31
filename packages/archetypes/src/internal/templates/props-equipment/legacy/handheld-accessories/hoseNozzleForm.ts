import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../../../../primitives/shapes/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * The outside of a fog nozzle from its swivel to its bumper: shares of the length, and of the
 * way from the passage to the widest place.
 */
const OUTSIDE = [
  [0, 0.8],
  [0.015, 1],
  [0.1, 1],
  [0.13, 0.7],
  [0.18, 0.66],
  [0.42, 0.66],
  [0.47, 0.9],
  [0.5, 1],
  [0.7, 1],
  [0.73, 0.8],
  [0.84, 0.8],
  [0.87, 1],
  [0.97, 1],
  [1, 0.86],
] as const;

/**
 * A nozzle with its waist for the hand, its valve body and its bumper round the open passage,
 * from its rear up `+Y`.
 *
 * @param nozzle Its length and the radii of its widest place, of the hose's bore and of its
 *   outlet, metres.
 */
export function hoseNozzleForm<D extends string>(
  nozzle: Readonly<Record<"length" | "outer" | "bore" | "outlet", Bind<D>>>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing["form"], D> {
  const { length, outer, bore, outlet } = nozzle;
  // The passage narrows evenly from the hose's bore to the outlet.
  const profile = OUTSIDE.map(([up, share]) => ({
    x: sum(
      scaled<D>(difference<never>(1, share), sum(scaled(difference<never>(1, up), bore), scaled(up, outlet))),
      scaled<D>(share, outer),
    ),
    y: scaled<D>(up, length),
  }));
  return AutoMovieArchetypeSketch.revolve<D>([
    ...profile,
    { x: outlet, y: length },
    { x: bore, y: 0 },
    profile[0]!,
  ]);
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
