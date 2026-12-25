import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/** Gives every row of a mix one finite weight for each channel. A missing or non-finite one is 0. */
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
    let changed: boolean = row.length !== channels;
    const cleaned: number[] = Array.from(
      { length: channels },
      (_: unknown, channel: number): number => {
        const weight: number | undefined = row[channel];
        if (weight === undefined) return 0;
        if (Number.isFinite(weight)) return weight;
        changed = true;
        findings.push({
          path: `matrix[${index}][${channel}]`,
          reason: `Weight ${weight} is not finite and was taken as 0.`,
        });
        return 0;
      },
    );
    return changed ? cleaned : row;
  });
}
