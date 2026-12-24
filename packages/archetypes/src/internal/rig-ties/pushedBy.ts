import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

/**
 * A push of one joint against another, such as a lever that lays a hammer back
 * or a tab that folds a flap in.
 *
 * What is pushed is never behind the stroke of what pushes it, and it may stay
 * ahead when that goes back. Both strokes run evenly and end together.
 *
 * @param pushed The joint that is pushed, from its 0.
 * @param by The joint that pushes, from its 0.
 * @param way The whole stroke of what is pushed.
 * @param stroke The whole stroke of what pushes.
 */
export function pushedBy<Dimension extends string>(
  pushed: string,
  by: string,
  way: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  stroke: IAutoMovieModelDeclaration.IBind<number, Dimension>,
): IAutoMovieModelDeclaration.INode<IAutoMovieRigCoupling, Dimension> {
  return {
    type: "sum",
    id: `${pushed}Push`,
    // Each table counts the share of its own stroke.
    terms: [
      {
        coordinate: { of: pushed },
        factor: 1,
        table: { rows: [{ at: 0, value: 0 }, { at: way, value: 1 }] },
      },
      {
        coordinate: { of: by },
        factor: -1,
        table: { rows: [{ at: 0, value: 0 }, { at: stroke, value: 1 }] },
      },
    ],
    range: { least: 0, most: 1 },
  };
}
