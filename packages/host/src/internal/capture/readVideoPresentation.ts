import type { IAutoMovieCaptureVideoSource } from "@automovie/interface";

/**
 * Read the source ticks of the extracted stills from FFmpeg's `framecrc` list:
 * the line `#tb 0: numerator/denominator`, and for each frame in PNG order a row
 * `stream, dts, pts, duration, size, checksum`.
 *
 * @param clock The whole list.
 * @param streamIndex The absolute stream index the extraction mapped.
 * @param selected The source index of each still.
 * @reference FFmpeg documentation, the `framecrc` muxer.
 */
export function readVideoPresentation(
  clock: string,
  streamIndex: number,
  fileSha256: string,
  selected: readonly number[],
): IAutoMovieCaptureVideoSource.IPresentation {
  const bases: RegExpExecArray[] = [
    ...clock.matchAll(/^#tb 0:\s*(\d+)\/(\d+)\s*$/gmu),
  ];
  const timeBase: readonly [number, number] = [
    Number(bases[0]?.[1]),
    Number(bases[0]?.[2]),
  ];
  if (
    bases.length !== 1 ||
    !timeBase.every((term: number): boolean => Number.isSafeInteger(term) && term > 0)
  )
    return {
      success: false,
      reason: "The selected frames do not share one exact decoder time base.",
    };

  const rows: string[] = clock
    .split(/\r?\n/u)
    .filter((line: string): boolean => line.trim() !== "" && !line.startsWith("#"));
  if (rows.length !== selected.length || rows.length === 0)
    return {
      success: false,
      reason: "The decoded frame clock does not cover the complete selection.",
    };
  const frames: IAutoMovieCaptureVideoSource.IFrame[] = [];
  for (const [index, row] of rows.entries()) {
    const ticks: string | undefined = /^0,\s*-?\d+,\s*(-?\d+),/u.exec(row)?.[1];
    if (!Number.isSafeInteger(Number(ticks)))
      return {
        success: false,
        reason: "A selected frame has missing or invalid presentation ticks.",
      };
    frames.push({ frame: selected[index]!, ticks: Number(ticks) });
  }
  return { success: true, fileSha256, streamIndex, timeBase, frames };
}
