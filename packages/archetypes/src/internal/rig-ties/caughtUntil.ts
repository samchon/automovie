import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

/**
 * A sear that catches what is drawn back in each notch it has passed, until
 * another coordinate has gone past a value: a hammer, a cock or a string that
 * waits for its trigger.
 *
 * What is drawn back goes on freely away from 0, and between two notches it may
 * come back to the last one.
 *
 * @param drawn The joint that is caught.
 * @param by The joint that lets it go, 0 while the sear holds.
 * @param freed The last value of that one at which the sear still holds.
 * @param notches The values of the drawn joint at which it is caught, rising
 *   and each above 0.
 */
export function caughtUntil<Dimension extends string>(
  drawn: string,
  by: string,
  freed: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  notches: readonly IAutoMovieModelDeclaration.IBind<number, Dimension>[],
): IAutoMovieModelDeclaration.INode<IAutoMovieRigCoupling, Dimension> {
  return {
    type: "sum",
    id: `${drawn}Sear`,
    // The table counts the notches that have been passed.
    terms: [
      {
        coordinate: { of: drawn },
        factor: 1,
        table: {
          rows: [0, ...notches].map((at, value) => ({ at, value })),
        },
      },
    ],
    range: { least: 0, most: notches.length },
    while: [{ coordinate: { of: by }, range: { least: 0, most: freed } }],
    oneWay: { toward: "greater", pitch: 1 },
  };
}
