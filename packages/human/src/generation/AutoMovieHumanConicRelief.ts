import type {
  IAutoMovieHumanConicRelief,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

/**
 * The compact forms a family's relief nets are stored in, and their expansion to the nets the engine reads.
 *
 * A net repeats numbers in two ways the body's symmetry gives. A net of a median part whose window stands about the median plane is its
 * own mirror image: its column `b` equals its column `columns - 1 - b`, the map the engine's uniform cubic gives a window reflected
 * about its middle (`AutoMovieLoftRelief.height`: control `i` of `n` stands at parameter `i - 1` of `[0, n - 3]`, and the reflection
 * `x -> n - 3 - x` sends it to `n - 1 - i`). And a net fitted on one side of such a part has a twin on the other, the same heights with
 * their columns in the other order. A module stores the half and names the twin; `list` returns the full nets.
 *
 * Every expansion copies stored doubles and computes nothing, so a figure built from the expanded nets is built from the same numbers
 * as one whose module wrote them all out.
 */
export namespace AutoMovieHumanConicRelief {
  /** Authored height count carried by an expansion without changing its numeric entries. */
  const STORED = Symbol("stored relief height count");

  /**
   * The full heights of a net that is its own mirror image, from its stored half.
   *
   * @param rows The net's rows.
   * @param columns The net's columns, odd: the middle column is its own image and is stored once.
   * @param half Columns 0 to `(columns - 1) / 2` of every row, row by row.
   * @returns `rows * columns` heights, row by row: each row's stored columns, then the columns before the middle in reverse.
   */
  export function mirrored(
    rows: number,
    columns: number,
    half: readonly number[],
  ): number[] {
    if (columns % 2 !== 1)
      throw new Error(
        "mirrored: a net of " +
          rows +
          " by " +
          columns +
          " has no middle column to reflect about",
      );
    const kept: number = (columns + 1) / 2;
    if (half.length !== rows * kept)
      throw new Error(
        "mirrored: " +
          half.length +
          " heights given for " +
          rows +
          " rows of " +
          kept +
          " stored columns",
      );
    const out: number[] = new Array<number>(rows * columns);
    for (let a: number = 0; a < rows; ++a)
      for (let b: number = 0; b < columns; ++b)
        out[a * columns + b] = half[a * kept + Math.min(b, columns - 1 - b)]!;
    return Object.defineProperty(out, STORED, { value: half.length });
  }

  /**
   * A net's twin across the median plane: the original's stations, rows, columns and heights with every row's columns in the other
   * order, under the twin's own name, window and directions.
   *
   * @param original The net fitted on one side.
   * @param own The twin's name, phase window and directions.
   */
  export function twin(
    original: IAutoMovieLoftRelief,
    own: Omit<IAutoMovieHumanConicRelief.ITwin, "twin">,
  ): IAutoMovieLoftRelief {
    if ((original.turn === undefined) !== (own.turn === undefined))
      throw new Error(
        "twin: " +
          own.name +
          " and " +
          original.name +
          " do not both turn their cast",
      );
    if (original.shift !== undefined)
      throw new Error(
        "twin: " +
          original.name +
          " carries a station map, which no twin reflects",
      );
    // A direction field's angles turn toward the original's own `turn`; the twin's would need them reflected with its window, which no
    // twin does yet, and copied as they are they would cast the twin's height across the median plane.
    if (original.bearing !== undefined)
      throw new Error(
        "twin: " +
          original.name +
          " carries a direction field, which no twin reflects",
      );
    const { rows, columns }: IAutoMovieLoftRelief = original;
    const heights: number[] = new Array<number>(rows * columns);
    for (let a: number = 0; a < rows; ++a)
      for (let b: number = 0; b < columns; ++b)
        heights[a * columns + b] =
          original.heights[a * columns + (columns - 1 - b)]!;
    return {
      name: own.name,
      stations: original.stations,
      phases: own.phases,
      axis: own.axis,
      ...(own.turn === undefined ? {} : { turn: own.turn }),
      rows,
      columns,
      heights: Object.defineProperty(heights, STORED, { value: 0 }),
    };
  }

  /**
   * A family's nets from their stored list, in its order: a net written whole or through `mirrored` stands as it is, and a twin is the
   * reflection of the net it names, which must stand before it.
   */
  export function list(
    entries: readonly (
      | IAutoMovieHumanConicRelief.IEntry
      | IAutoMovieHumanConicRelief.ILegacyEntry
    )[],
  ): IAutoMovieLoftRelief[] {
    const out: IAutoMovieLoftRelief[] = [];
    for (const raw of entries) {
      const entry: IAutoMovieHumanConicRelief.IEntry = admitEntry(raw);
      if (entry.type === "direct") {
        out.push(entry.net);
        continue;
      }
      const original: IAutoMovieLoftRelief | undefined = out.find(
        (relief: IAutoMovieLoftRelief): boolean => relief.name === entry.twin,
      );
      if (original === undefined)
        throw new Error(
          "list: " +
            entry.name +
            " reflects " +
            entry.twin +
            ", which does not stand before it",
        );
      out.push(
        twin(original, {
          name: entry.name,
          phases: entry.phases,
          axis: entry.axis,
          ...(entry.turn === undefined ? {} : { turn: entry.turn }),
        }),
      );
    }
    return out;
  }

  /** How many heights a net's module stores: its half's for a mirrored net, none for a twin, and all of them for a net written whole. */
  export function stored(relief: IAutoMovieLoftRelief): number {
    const heights: ExpandedHeights = relief.heights;
    return heights[STORED] ?? heights.length;
  }

  type ExpandedHeights = readonly number[] & { readonly [STORED]?: number };
}

/*
 * Tag an untagged stored entry once, so `list` reads only the tag. Generated
 * family data still writes nets and twins untagged; an untagged entry is a
 * twin exactly when it names the net it reflects.
 */
function admitEntry(
  entry: IAutoMovieHumanConicRelief.IEntry | IAutoMovieHumanConicRelief.ILegacyEntry,
): IAutoMovieHumanConicRelief.IEntry {
  if (entry.type !== undefined) return entry;
  return entry.twin === undefined
    ? { type: "direct", net: entry }
    : { ...entry, type: "reflected" };
}
