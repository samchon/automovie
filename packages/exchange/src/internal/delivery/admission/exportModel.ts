import type {
  AutoMovieExportFeature,
  IAutoMovieExportModel,
  IAutoMovieExportOptions,
  IAutoMovieExportSource,
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { EXPORT_FALLBACKS } from "./EXPORT_FALLBACKS";

/** State the request and the source of one model from the model itself. */
export function exportModel(
  props: AutoMovieExport.IModelProps,
): AutoMovieExport.IProps {
  const { model, format, recipient, clips = [] }: AutoMovieExport.IModelProps = props;
  const meshes: IAutoMovieMesh[] = model.parts.flatMap(
    ({ geometry }: IAutoMovieModelPart): IAutoMovieMesh[] =>
      geometry.type === "mesh" ? [geometry.mesh] : [],
  );
  const skinned: boolean = meshes.some(
    ({ skin }: IAutoMovieMesh): boolean => skin !== null,
  );
  const morphed: boolean = meshes.some(
    ({ targets }: IAutoMovieMesh): boolean => Boolean(targets?.length),
  );
  const driven: boolean =
    [model.rig?.rig.couplings, model.rig?.rig.loose, model.rig?.twists, model.rig?.floors].some(
      (drivers): boolean => Boolean(drivers?.length),
    ) ||
    meshes.some(({ targets }): boolean => Boolean(targets?.some(({ weight }) => weight)));
  const required: (AutoMovieExportFeature | false)[] = [
    "geometry",
    model.materials.length > 0 && "material",
    Boolean(model.images?.length) && "texture",
    skinned && "skin",
    skinned && "influences",
    morphed && "morph",
    clips.length > 0 && "animation",
    clips.length > 0 && "timing",
  ];
  const allow: IAutoMovieExportOptions.IGrant[] = [
    grant("geometry", "approximated"),
    ...(skinned ? [grant("skin", "approximated")] : []),
    ...(driven ? [grant("driver", "unsupported")] : []),
    ...(clips.length
      ? [grant("animation", "baked"), grant("animation", "approximated"), grant("timing", "approximated")]
      : []),
  ];
  const revision: string = props.request?.revision ??
    [model.id, ...clips.map(({ id }): string => id)].join("/");
  const request: IAutoMovieExportModel = {
    type: "model",
    model: model.id,
    evaluation: clips.length
      ? {
          type: "clips",
          clips: clips.map(({ id, duration }) => ({ id, start: 0, end: duration })),
        }
      : { type: "rest" },
    target: { format, recipient, extensions: [], influences: 4 },
    required: required.filter((feature): feature is AutoMovieExportFeature => feature !== false),
    allow,
    budgets: [],
    surfaceTolerance: EXPORT_FALLBACKS.surfaceTolerance,
    limits: {
      captureBytes: Number.MAX_SAFE_INTEGER,
      outputBytes: Number.MAX_SAFE_INTEGER,
    },
    ...props.request,
    revision,
  };
  return {
    request,
    source: {
      acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision,
        basis: "right-handed-y-up",
        metersPerUnit: 1,
        captureBytes: 0,
        models: [model],
        scenes: [],
        clips,
        production: null,
        resources: [],
        outcomes: [],
        release(): void {},
        ...props.generation,
      }),
    },
  };
}

function grant(
  feature: AutoMovieExportFeature,
  loss: IAutoMovieExportOptions.IGrant["loss"],
): IAutoMovieExportOptions.IGrant {
  return { source: null, feature, loss };
}
