import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelRelation,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBarPullSize } from "./IBarPullSize";
import { STORAGE_ROUGHNESS } from "./STORAGE_ROUGHNESS";

/**
 * A straight bar on two feet, on the `+Z` face of a door or a drawer's front.
 *
 * @param id The bar's part; its feet are `<id>-foot-1` and `<id>-foot-2`.
 * @param on The part it stands on and the middle of the bar on that part.
 * @param along The axis the bar runs along.
 * @param size The bar's sizes.
 * @param color The color of the bar and its feet.
 * @returns Its parts and how deep its feet run into the bar, the site a hand takes it
 *   by, without the site's name, and the relation that keeps its feet on the face.
 */
export function declareBarPull<D extends string>(
  id: string,
  on: Readonly<{
    part: string;
    align?: Readonly<{ x?: "min" | "max"; y?: "min" | "max" }>;
    x?: Value<D>;
    y?: Value<D>;
  }>,
  along: "x" | "y",
  size: IBarPullSize<D>,
  color: string,
): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
  fit: IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, D>;
  handle: IAutoMovieModelDeclaration.INode<
    Omit<IAutoMovieModelSite<never>, "id">,
    D
  >;
  relation: IAutoMovieModelRelation<never>;
} {
  const radius: Value<D> = scaled<D>(0.5, size.diameter);
  const stand: Value<D> = sum<D>(size.clearance, radius);
  const moved = (from: Value<D> | undefined, shift: Value<D>): Value<D> =>
    from === undefined ? shift : shift === 0 ? from : sum<D>(from, shift);
  const point = (shift: Value<D>, z: Value<D>) => ({
    part: on.part,
    align: { ...on.align, z: "max" as const },
    offset: {
      x: moved(on.x, along === "x" ? shift : 0),
      y: moved(on.y, along === "y" ? shift : 0),
      z,
    },
  });
  const bar = (
    part: string,
    from: ReturnType<typeof point>,
    to: ReturnType<typeof point>,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> => ({
    id: part,
    shape: { type: "strut", radius, from, to },
    color,
    roughness: STORAGE_ROUGHNESS.pulls,
  });
  const inset: Value<D> = scaled<D>(
    0.5,
    difference<D>(size.length, size.diameter),
  );
  const ends = [
    [`${id}-foot-1`, -1],
    [`${id}-foot-2`, 1],
  ] as const;
  return {
    parts: [
      bar(
        id,
        point(scaled<D>(-0.5, size.length), stand),
        point(scaled<D>(0.5, size.length), stand),
      ),
      ...ends.map(([foot, side]) =>
        bar(
          foot,
          point(scaled<D>(side, inset), 0),
          point(scaled<D>(side, inset), stand),
        ),
      ),
    ],
    // Both feet run into the bar's middle.
    fit: { parts: [id, ...ends.map(([foot]) => foot)], depth: radius },
    handle: {
      symmetry: "none",
      at: {
        ...point(0, stand),
        facing: {
          out: { x: 0, y: 0, z: 1 },
          along: along === "x" ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 },
        },
      },
      aperture: size.diameter,
      length: size.length,
    },
    relation: {
      type: "on",
      things: ends.map(([foot]) => ({ part: foot, end: "y-min" as const })),
      of: on.part,
    },
  };
}

type Value<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
