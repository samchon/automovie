import type {
  IAutoMovieResult,
  IAutoMovieViewOutline,
} from "@automovie/interface";

import { value as read } from "../../curve/engineViewOutlineRead/value";

/** Read an outline's finite station value, whatever its derivatives. */
export function value(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
  name: string,
): number {
  const result: IAutoMovieResult<number> = read(outline, station);
  if (!result.success) throw new Error(`${name}: ${result.reason}`);
  return result.value;
}
