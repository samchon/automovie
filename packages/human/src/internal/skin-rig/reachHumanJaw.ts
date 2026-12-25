import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

/**
 * Take the place nearest to an asked one that the jaw reaches, and name a miss.
 *
 * @param motion The motion, as a sentence begins with it.
 * @param asked The place asked for, mm. One that is no number becomes rest.
 * @param least The least place that the jaw reaches, mm.
 * @param most The furthest place that the jaw reaches, mm.
 * @param notes Takes an entry when the two differ.
 * @returns The place, mm.
 */
export function reachHumanJaw(
  motion: string, asked: number, least: number, most: number, notes: IAutoMovieConstructionDiagnostic[],
): number {
  const reached: number = Number.isNaN(asked)
    ? Math.max(0, least)
    : Math.min(most, Math.max(least, asked));
  if (reached !== asked) notes.push({
    node: "jaw",
    contract: "the jaw reaches the pose asked for",
    detail: `${motion} by ${asked.toFixed(1)} mm lies outside ${least.toFixed(1)} to ${most.toFixed(1)} mm. The jaw goes to ${reached.toFixed(1)} mm.`,
  });
  return reached;
}
