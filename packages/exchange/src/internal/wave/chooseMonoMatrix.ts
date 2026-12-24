import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { fitWaveMatrix } from "./fitWaveMatrix";

/**
 * The weights that fold a source to mono: the caller's, else one channel as it is, else
 * the mean of all. The header decides the mean of a front left and right. For any other
 * layout a finding says that nobody chose it.
 *
 * @param matrix The caller's weights, of which the first row counts.
 */
export function chooseMonoMatrix(
  format: Pick<AutoMovieIngestAudio.IWaveFormat, "channels" | "speakers">,
  matrix: readonly (readonly number[])[] | undefined,
  findings: IAutoMovieGltfInspection.IFinding[],
): readonly [readonly number[]] {
  const { channels, speakers }: typeof format = format;
  if (matrix !== undefined && matrix.length !== 0) {
    if (matrix.length > 1)
      findings.push({
        path: "matrix",
        reason: `The sound becomes mono, but the matrix has ${matrix.length} rows. The first was taken.`,
      });
    return [fitWaveMatrix(matrix.slice(0, 1), channels, findings)[0]!];
  }
  if (channels === 1) return [[1]];
  if (
    channels !== 2 ||
    speakers[0] !== "front-left" ||
    speakers[1] !== "front-right"
  )
    findings.push({
      path: "matrix",
      reason: `Nothing says how the ${channels} channels (${speakers.map((speaker: string | null): string => speaker ?? "no speaker").join(", ")}) become mono. Their mean was taken; give a row of weights, or keep them apart by decodeSound.`,
    });
  return [new Array<number>(channels).fill(1 / channels)];
}
