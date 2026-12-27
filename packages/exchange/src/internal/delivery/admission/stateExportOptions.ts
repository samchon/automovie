import type {
  AutoMovieExportFeature,
  IAutoMovieExportEvaluation,
  IAutoMovieExportOptions,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { EXPORT_FALLBACKS } from "./EXPORT_FALLBACKS";

/**
 * State what a delivery of some models with their clips asks for: every feature that they
 * have, and only what a file of binary32 numbers and linear keys has to change is allowed.
 */
export function stateExportOptions(
  models: readonly IAutoMovieModel[],
  { format, recipient, clips = [] }: Pick<AutoMovieExport.IModelProps, "format" | "recipient" | "clips">,
): Omit<IAutoMovieExportOptions, "revision"> & { readonly evaluation: IAutoMovieExportEvaluation } {
  const meshes: IAutoMovieMesh[] = models.flatMap(
    ({ parts }: IAutoMovieModel) =>
      parts.flatMap(({ geometry }: IAutoMovieModelPart): IAutoMovieMesh[] =>
        geometry.type === "mesh" ? [geometry.mesh] : [],
      ),
  );
  const skinned: boolean = meshes.some(
    ({ skin }: IAutoMovieMesh): boolean => skin !== null,
  );
  const morphed: boolean = meshes.some(({ targets }: IAutoMovieMesh): boolean =>
    Boolean(targets?.length),
  );
  const driven: boolean =
    models.some(({ rig }: IAutoMovieModel): boolean =>
      [rig?.rig.couplings, rig?.rig.loose, rig?.twists, rig?.floors].some(
        (drivers): boolean => Boolean(drivers?.length),
      )) ||
    meshes.some(({ targets }: IAutoMovieMesh): boolean => Boolean(targets?.some((
      { weight },
    ) => weight)));
  const required: (AutoMovieExportFeature | false)[] = [
    "geometry",
    models.some(({ materials }: IAutoMovieModel): boolean => materials.length > 0) && "material",
    models.some(({ images }: IAutoMovieModel): boolean => Boolean(images?.length)) && "texture",
    skinned && "skin",
    skinned && "influences",
    morphed && "morph",
    clips.length > 0 && "animation",
    clips.length > 0 && "timing",
  ];
  return {
    evaluation: clips.length
      ? {
          type: "clips",
          clips: clips.map(({ id, duration }) => ({ id, start: 0, end: duration })),
        }
      : { type: "rest" },
    target: { format, recipient, extensions: [], influences: 4 },
    required: required.filter((feature): feature is AutoMovieExportFeature => feature !== false),
    allow: [
      grant("geometry", "approximated"),
      ...(skinned ? [grant("skin", "approximated")] : []),
      ...(driven ? [grant("driver", "unsupported")] : []),
      ...(clips.length
        ? [grant("animation", "baked"), grant("animation", "approximated"), grant("timing", "approximated")]
        : []),
    ],
    budgets: [],
    surfaceTolerance: EXPORT_FALLBACKS.surfaceTolerance,
    limits: {
      captureBytes: Number.MAX_SAFE_INTEGER,
      outputBytes: Number.MAX_SAFE_INTEGER,
    },
  };
}

function grant(
  feature: AutoMovieExportFeature,
  loss: IAutoMovieExportOptions.IGrant["loss"],
): IAutoMovieExportOptions.IGrant {
  return { source: null, feature, loss };
}
