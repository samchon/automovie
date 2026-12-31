import type { IAutoMovieModelLine } from "@automovie/interface";

import type { IObjectPart } from "../object-parts/IObjectPart";

/** One continuous length of webbing sewn at its ends, with its grip on the moving cord. */
export function bagWebbing(
  cord: IAutoMovieModelLine.IMatter,
  radius: IObjectPart.Measure,
  points: readonly [IObjectPart.Point, IObjectPart.Point, ...IObjectPart.Point[]],
  name: string,
  grip: IObjectPart.ISite,
): IObjectPart.IPiece {
  const first: IObjectPart.Point = points[0];
  const last: IObjectPart.Point = points[points.length - 1]!;
  const { on, ...site } = grip;
  return {
    matter: "fabric",
    on,
    shape: {
      type: "path",
      points: points.map(([x, y, z]) => ({ x, y, z })),
      radius,
      round: points.length > 2,
    },
    yields: { type: "cord", matter: cord },
    mount: first,
    at: first,
    pins: { end: { own: last, at: last } },
    sites: { [name]: site },
  };
}
