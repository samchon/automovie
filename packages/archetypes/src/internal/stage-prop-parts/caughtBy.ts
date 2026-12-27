import type { IAutoMovieModelCoupling } from "@automovie/interface";

/**
 * A sear that catches a drawn move of a part in each notch it has passed, until its trigger
 * has gone past a value.
 *
 * The drawn move goes on freely away from 0, and between two notches it may come back to the
 * last one. The rig of a part takes plain numbers, so the notches and the release are stated.
 *
 * @param drawn The move that is caught.
 * @param by The move that lets it go, 0 while the sear holds.
 * @param freed The last value of that one at which the sear still holds.
 * @param notches The values of the drawn move at which it is caught, rising and above 0.
 */
export function caughtBy(
  drawn: string,
  by: string,
  freed: number,
  notches: readonly number[],
): IAutoMovieModelCoupling {
  return {
    type: "sum",
    id: `${drawn}Sear`,
    // The table counts the notches that have been passed.
    terms: [
      {
        coordinate: { of: drawn },
        factor: 1,
        table: { rows: [0, ...notches].map((at, value) => ({ at, value })) },
      },
    ],
    range: { least: 0, most: notches.length },
    while: [{ coordinate: { of: by }, range: { least: 0, most: freed } }],
    oneWay: { toward: "greater", pitch: 1 },
  };
}
