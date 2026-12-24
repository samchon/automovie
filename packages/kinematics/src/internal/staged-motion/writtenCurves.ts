import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";

import type { IBodyCurves } from "./IBodyCurves";

/** The curves of a body of a written motion while one of its placements lasts. */
export function writtenCurves(
  motion: IAutoMovieStagedMotion,
  body: number,
  placement: IAutoMovieStagedPlacement,
): IBodyCurves {
  const { coordinates, still }: IAutoMovieStagedBody = motion.bodies[body]!;
  const holds: { readonly holder: number; readonly carrier: number; readonly link: number } =
    placement.type === "held"
      ? {
          holder: placement.relation,
          carrier: placement.body,
          link: placement.link,
        }
      : { holder: -1, carrier: -1, link: -1 };
  return {
    body,
    still,
    ...holds,
    interval: placement.interval,
    place: motion.curves[placement.place]!,
    attitude: motion.curves[placement.attitude]!,
    coordinates: Array.from(coordinates, (curve) => (curve < 0
      ? null
      : motion.curves[curve]!)),
  };
}
