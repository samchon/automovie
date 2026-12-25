import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { ISpokedWheel } from "./ISpokedWheel";

/**
 * A wheel one can look through: a tyre, a rim, a bored hub and spokes between the
 * hub and the rim. `moving` names all of it, for the joint it spins on to carry.
 */
export function declareSpokedWheel<D extends string>(wheel: ISpokedWheel<D>): {
  parts: Node<IAutoMovieModelElement, D>[];
  fits: Node<IAutoMovieModelFit, D>[];
  connections: Node<IAutoMovieModelConnection, D>[];
  repeats: Node<IAutoMovieModelRepeat, D>[];
  moving: string[];
} {
  const { id, at, radius, build, finish } = wheel;
  const hub: string = wheel.names?.hub ?? `${id}-hub`;
  const spoke: string = wheel.names?.spoke ?? `${id}-spoke`;
  const seat = difference(radius, build.tyre);
  const well = difference(seat, build.rim);
  const ring = (
    outer: IAutoMovieModelDeclaration.IBind<number, D>,
    inner: IAutoMovieModelDeclaration.IBind<number, D>,
    width: IAutoMovieModelDeclaration.IBind<number, D>,
  ) => ({
    type: "tube" as const,
    stations: [scaled(-0.5, width), scaled(0.5, width)].map((y) => ({
      y,
      outer,
      inner,
    })),
  });
  return {
    parts: [
      { id, ...finish.tyre, shape: ring(radius, seat, build.width) },
      { id: `${id}-rim`, ...finish.rim, shape: ring(seat, well, build.width) },
      { id: hub, ...finish.rim, shape: ring(build.hub, build.axle, build.hubLength) },
      {
        // From the hub out to the rim, in the frame of its own copy.
        id: spoke,
        ...finish.spoke,
        shape: {
          type: "strut",
          radius: build.spoke,
          from: { part: null, offset: { x: build.hub } },
          to: { part: null, offset: { x: well } },
        },
      },
    ],
    // The spokes' flat ends stand in the round hub and rim.
    fits: [{ parts: [`${id}-rim`, hub, spoke], depth: build.spoke }],
    connections: [id, `${id}-rim`, hub].map((part) => ({ parent: at, child: { part } })),
    repeats: [{ parts: [spoke], at: { part: hub }, course: { type: "circle" }, count: build.spokes }],
    moving: [
      id,
      `${id}-rim`,
      hub,
      ...Array.from({ length: build.spokes }, (_, k) => `${spoke}-${k}`),
    ],
  };
}

type Node<T, D extends string> = IAutoMovieModelDeclaration.INode<T, D>;
