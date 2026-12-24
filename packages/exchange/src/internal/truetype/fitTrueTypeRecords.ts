import type { IAutoMovieFont } from "@automovie/interface";

import { formatCount } from "../text/formatCount";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";

/** Number of the stated records that the bytes hold. Tells the ones that are missing. */
export function fitTrueTypeRecords(props: IRecords): number {
  const { source, at, size, count, what, findings }: IRecords = props;
  const length: number = source.bytes.byteLength;
  const fitting: number = Math.max(
    0,
    Math.min(count, Math.floor((length - at) / size)),
  );
  if (fitting < count)
    findings.push({
      path: source.name,
      reason: `The table states ${formatCount(count, what)}, and its ${formatCount(length, "byte")} hold ${fitting}. The others were left out.`,
    });
  return fitting;
}

/** Records of one size that follow each other. */
interface IRecords {
  readonly source: ITrueTypeBytes;

  /** Byte of the first record. */
  readonly at: number;

  /** Bytes of one record. */
  readonly size: number;

  /** Records that the file states. */
  readonly count: number;

  /** Name of one record. */
  readonly what: string;

  readonly findings: IAutoMovieFont.IFinding[];
}
