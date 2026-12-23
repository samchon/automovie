import type {
  IAutoMovieExportOutcome,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";

/**
 * State the recorded layers of an outfit as surfaces.
 *
 * @todo `IAutoMovieGarmentHistory` does not state its recorded seconds. Once it does,
 *   they replace `times`, which the caller gives until then.
 */
export function garmentSurfaces(
  layers: readonly IAutoMovieGarmentLayer[],
  times: readonly number[],
): AutoMovieExport.ISurface[] {
  return layers.map(({ history, finish }: IAutoMovieGarmentLayer): AutoMovieExport.ISurface => {
    const { subject, item, cut, start, end } = history;
    return {
      id: subject,
      name: item,
      // @todo `IAutoMovieGarmentLayer.finish` picks four members of a material. Once it
      //   is the whole material, it is handed on without these defaults.
      material: {
        name: null,
        emissive: null,
        opacity: finish.baseColor.a ?? 1,
        baseColorTexture: null,
        ...finish,
      },
      interval: { start, end },
      times,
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
