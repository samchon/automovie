import type {
  IAutoMovieExportOutcome,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";

/**
 * State the recorded layers of an outfit as surfaces.
 *
 * @param times Seconds that stand in for the recorded ones of every layer.
 * @throws When a layer states no recorded seconds and the caller gives none.
 */
export function garmentSurfaces(
  layers: readonly IAutoMovieGarmentLayer[],
  times?: readonly number[],
): AutoMovieExport.ISurface[] {
  return layers.map(({ history, finish }: IAutoMovieGarmentLayer): AutoMovieExport.ISurface => {
    const { subject, item, cut, start, end } = history;
    const recorded: readonly number[] | undefined = times ?? history.times;
    if (recorded === undefined)
      throw new Error(
        `The garment "${subject}" states no recorded seconds. Give them as the second argument.`,
      );
    return {
      id: subject,
      name: item,
      material: {
        name: null,
        emissive: null,
        opacity: finish.baseColor.a ?? 1,
        baseColorTexture: null,
        ...finish,
      },
      interval: { start, end },
      times: recorded,
      sample(t: number): AutoMovieExport.ISurfaceSample | null {
        const frame: IAutoMovieGarmentHistory.IFrame | null = history.sample(t);
        if (!frame || frame.time !== t || frame.surface.domain !== subject) return null;
        const path: string[] = [
          "garment", subject, "item", item, "cut", cut, "support", frame.support, "time", String(t),
        ];
        return {
          mesh: frame.surface.mesh,
          lost: [
            lose(path, "animation", "A single snapshot omits the recorded trajectory and support changes."),
            lose(path, "physics", "The surface cannot recover panel edits, seam constraints or material response."),
          ],
        };
      },
    };
  });
}

function lose(
  path: readonly string[],
  feature: "animation" | "physics",
  reason: string,
): IAutoMovieExportOutcome {
  return {
    source: [...path, feature], feature, status: "unsupported", destination: null,
    evidence: [{ type: "unknown", metric: null, reason }],
  };
}
