import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportPrepared,
} from "@automovie/interface";

/** Return only after releasing the lease, preserving a concurrent operation failure. */
export async function useExportLease<T>(
  lease: IAutoMovieExportAdmission | IAutoMovieExportPrepared,
  consume: () => Promise<T>,
): Promise<T> {
  let result: T;
  try {
    result = await consume();
  } catch (cause) {
    try {
      lease.dispose();
    } catch (cleanup) {
      throw new AggregateError(
        [cause, cleanup],
        "Export and source cleanup both failed.",
        { cause },
      );
    }
    throw cause;
  }
  lease.dispose();
  return result;
}
