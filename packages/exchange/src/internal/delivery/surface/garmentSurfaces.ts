import type {
  IAutoMovieExportOutcome,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";

/**
 * State the recorded layers of an outfit as surfaces.
 *
 * A layer that states no recorded seconds is read at its first and its last one, and its
 * samples report the motion between them as lost.
 *
 * @todo Waits for a film to give a staged scene to delivery. Then the loose parts of any
 *   body are surfaces too, each below the node of its `link`, and this becomes one case.
 *
 * @param times Seconds that stand in for the recorded ones of every layer.
 */
export function garmentSurfaces(
  layers: readonly IAutoMovieGarmentLayer[],
  times?: readonly number[],
): AutoMovieExport.ISurface[] {
  return layers.map((
    { history, finish }: IAutoMovieGarmentLayer,
  ): AutoMovieExport.ISurface => {
    const { subject, item, cut, start, end } = history;
    const recorded: readonly number[] | undefined = times ?? history.times;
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
      times: recorded ?? [...new Set([start, end])],
      sample(t: number): AutoMovieExport.ISurfaceSample | null {
        const frame: IAutoMovieGarmentHistory.IFrame | null = history.sample(t);
        if (!frame || frame.time !== t || frame.surface.domain !== subject)
          return null;
        const path: string[] = [
          "garment", subject, "item", item, "cut", cut, "support", frame.support, "time", String(t),
        ];
        return {
          mesh: frame.surface.mesh,
          lost: [
            lose(path, "animation", "A single snapshot omits the recorded trajectory and support changes."),
            lose(path, "physics", "The surface cannot recover panel edits, seam constraints or material response."),
            ...(recorded === undefined
              ? [lose(path.slice(0, 6), "timing", "The garment states no recorded seconds, so its motion is read at its first and last second alone.")]
              : []),
          ],
        };
      },
    };
  });
}

function lose(
  path: readonly string[],
  feature: "animation" | "physics" | "timing",
  reason: string,
): IAutoMovieExportOutcome {
  return {
    source: [...path, feature],
    feature,
    status: "unsupported",
    destination: null,
    evidence: [{ type: "unknown", metric: null, reason }],
  };
}
