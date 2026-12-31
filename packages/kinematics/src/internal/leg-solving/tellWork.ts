import type {
  IAutoMoviePreparationHost,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

/**
 * Do a part of the work on a staging, and tell an injected host listener when the part begins and when
 * it has ended. Without an injected listener nothing is told, no ambient global is read, and the work is the same.
 *
 * @param part Name of the part.
 * @param address The statement that it is for, or `null` when it serves several.
 * @param host Explicit progress host injected by the caller. Defaults to an empty host.
 */
export function tellWork<Value>(
  staging: string,
  part: string,
  address: IAutoMovieStagingAddress | null,
  work: () => Value,
  host: Pick<IAutoMoviePreparationHost, "__automovieMotionProgress"> = {},
): Value {
  const tell: IAutoMoviePreparationHost["__automovieMotionProgress"] =
    host.__automovieMotionProgress;
  if (tell === undefined) return work();
  const event: IAutoMoviePreparationHost.IStatement = {
    type: "statement",
    staging,
    part,
    address,
  };
  const begin: number = performance.now();
  tell(event);
  try {
    return work();
  } finally {
    tell({ ...event, milliseconds: performance.now() - begin });
  }
}
