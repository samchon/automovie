import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

/**
 * The part `key` repeated in rows as `key1-cap`, `key2-cap` and so on, counted from the
 * upper left as a telephone's keys are.
 *
 * @param columns How many keys stand in a row.
 * @param rows How many rows there are.
 * @param pitch From one key to the next either way, in metres.
 * @param middle The middle of the field, its `+Y` up.
 */
export function keyGrid<D extends string>(
  columns: number,
  rows: number,
  pitch: number,
  middle: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, D>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, D> {
  const from = (count: number, index: number) => (index -
    (count -
    1) / 2) *
    pitch;
  return {
    parts: ["key"],
    course: {
      type: "places",
      places: Array.from({ length: rows }, (_, row) =>
        Array.from({ length: columns }, (__, column) => ({
          ...middle,
          reach: { x: from(columns, column), y: -from(rows, row) },
        }))).flat(),
    },
    first: 1,
    separator: "",
    tail: "-cap",
  };
}
