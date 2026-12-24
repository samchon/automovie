import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedParted,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";

import type { IBodyCurves } from "./IBodyCurves";
import { partedDuring } from "./partedDuring";

/** The curves of a body of a written motion while one of its placements lasts. */
export function writtenCurves(
  motion: IAutoMovieStagedMotion,
  body: number,
  placement: IAutoMovieStagedPlacement,
): IBodyCurves {
  const written: IAutoMovieStagedBody = motion.bodies[body]!;
  const { coordinates, still }: IAutoMovieStagedBody = written;
  const parted: readonly IAutoMovieStagedParted[] = partedDuring(
    written,
    placement,
  );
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
    ...(parted.length > 0 && {
      parted: parted.map(({ link, place, attitude }) => ({
        link,
        place: motion.curves[place]!,
        attitude: motion.curves[attitude]!,
      })),
    }),
  };
}
