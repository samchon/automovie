import type { IAutoMovieModelReader } from "@automovie/interface";

/** Hears what is wrong at a field of a wrapped shape that is drawn all the same. */
export type TellWrap = (
  kind: IAutoMovieModelReader.Finding, field: string, reason: string, value?: string | number | null,
  anchor?: number,
) => void;
