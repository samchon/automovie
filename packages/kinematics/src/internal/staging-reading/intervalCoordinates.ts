import type {
  IAutoMovieStagingIntervalTracks,
  IAutoMovieStagingTracks,
} from "@automovie/interface";

/**
 * List interval coordinates in declaration order.
 *
 * A report needs only the names. When compiling, index the values of each shape
 * in the same pass. The unnamed list gives the rest values.
 */
export function intervalCoordinates(
  { owns, shapes }: IAutoMovieStagingIntervalTracks,
  index?: (
    shape: string | undefined,
    values: ReadonlyMap<string, number>,
  ) => void,
): ReadonlyMap<string, IAutoMovieStagingTracks.IChange> {
  const coordinates: Map<string, IAutoMovieStagingTracks.IChange> = new Map();
  collect(owns);
  for (const [shape, changes] of Object.entries(shapes))
    collect(changes, shape);
  return coordinates;

  function collect(
    changes: readonly IAutoMovieStagingTracks.IChange[],
    shape?: string,
  ): void {
    const values: Map<string, number> | undefined = index === undefined
      ? undefined
      : new Map();
    for (const change of changes) {
      const name: string = JSON.stringify([change.of, change.axis]);
      if (!coordinates.has(name)) coordinates.set(name, change);
      if (values !== undefined && !values.has(name))
        values.set(name, change.value);
    }
    if (values !== undefined) index!(shape, values);
  }
}
