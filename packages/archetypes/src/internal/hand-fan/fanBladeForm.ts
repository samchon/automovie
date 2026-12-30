import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { sum } from "../authored-measures/sum";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { outlineForm } from "../detail-forms/outlineForm";

/** The pierced lights of one blade: from where to where up it, and their half width by its foot's. */
const LIGHTS = [
  [0.12, 0.42, 0.45],
  [0.48, 0.8, 0.5],
  [0.86, 1.02, 0.55],
] as const;

/**
 * A blade of a brisé fan with its edges eased and its stick pierced, about the rivet with its
 * tip up `+Y`.
 *
 * @param blade The fan's radius, the length of a stick, half its width at the foot and at the
 *   tip and its thickness, metres.
 * @param build Where the blade has its full width and where the round of its tip begins.
 */
export function fanBladeForm<D extends string>(
  blade: Readonly<Record<"radius" | "stick" | "foot" | "tip" | "thickness", Bind<D>>>,
  build: { readonly shoulder: number; readonly corner: number },
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISweep, D> {
  const { radius, stick, foot, tip, thickness } = blade;
  const { shoulder, corner } = build;
  const high: Bind<D> = scaled(shoulder, radius);
  /** A place along the stick, past the rivet at 0. */
  const up = (share: Bind<D>): Bind<D> => scaled(share, stick);
  return outlineForm<D>(
    [
      {
        center: { x: 0, y: 0 },
        radii: { x: foot, y: foot },
        from: 180,
        to: 360,
      },
      { x: foot, y: stick },
      { x: tip, y: high },
      {
        center: { x: 0, y: high },
        radii: { x: tip, y: scaled(difference<never>(1, shoulder), radius) },
        from: corner,
        to: difference<never>(180, corner),
      },
      { x: scaled(-1, tip), y: high },
      { x: scaled(-1, foot), y: stick },
    ],
    thickness,
    [
      [0, 0.996],
      [0.3, 1],
      [0.7, 1],
      [1, 0.996],
    ],
    LIGHTS.map(([from, to, wide]) => [
      { x: 0, y: up(from) },
      { x: scaled(wide, foot), y: up(sum<never>(from, 0.06)) },
      { x: scaled(wide, foot), y: up(difference<never>(to, 0.06)) },
      { x: 0, y: up(to) },
      { x: scaled(scaled<never>(-1, wide), foot), y: up(difference<never>(to, 0.06)) },
      { x: scaled(scaled<never>(-1, wide), foot), y: up(sum<never>(from, 0.06)) },
    ]),
  );
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
