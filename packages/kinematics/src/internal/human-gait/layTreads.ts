import {
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitBody } from "./IGaitBody";
import type { IGaitStance } from "./IGaitStance";
import type { IGaitTread } from "./IGaitTread";
import { placeLevel } from "./placeLevel";

/**
 * Lay a flight that an author describes by its measures before a standing body.
 *
 * @param props.start Metres from the toes to the first edge.
 * @param props.direction Whether the flight rises or falls ahead of the body.
 */
export function layTreads(props: {
  entry: IGaitStance;
  body: IGaitBody;
  count: number;
  riser: number;
  tread: number;
  start: number;
  direction: "up" | "down";
}): IGaitTread[] {
  const { entry, body, count, riser, tread, start, direction } = props;
  const middle: IAutoMovieVector3 = V.mean([
    entry.feet.left.position,
    entry.feet.right.position,
  ]);
  const first: number = body.soleLength / 2 + start;
  const rise: number = direction === "up" ? riser : -riser;
  return Array.from(
    { length: count },
    (_tread: unknown, k: number): IGaitTread => ({
      place: placeLevel(middle, entry.root.heading, {
        x: 0,
        y: (k + 1) * rise,
        z: first + (k + 0.5) * tread,
      }),
      depth: tread,
    }),
  );
}
