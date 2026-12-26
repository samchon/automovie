import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/** Gives every row of a mix one weight for each channel. A missing one is 0. */
export function fitWaveMatrix(
  matrix: readonly (readonly number[])[],
  channels: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): readonly (readonly number[])[] {
  return matrix.map((
    row: readonly number[],
    index: number,
  ): readonly number[] => {
    if (row.length !== channels)
      findings.push({
        path: `matrix[${index}]`,
        reason: `The row has ${row.length} weights for ${channels} channels. ${row.length < channels ? "The missing ones were taken as 0." : "The surplus ones were ignored."}`,
      });
    return row.length === channels
      ? row
      : Array.from(
          { length: channels },
          (_: unknown, channel: number): number => row[channel] ?? 0,
        );
  });
}
