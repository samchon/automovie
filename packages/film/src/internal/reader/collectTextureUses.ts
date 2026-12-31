import type {
  IAutoMovieFilmView,
  IAutoMovieSceneEnvironmentUse,
  IAutoMovieSurfaceGraphicImageUse,
  IAutoMovieTextureClosureInput,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { ITextureUses } from "./ITextureUses";

/**
 * Retain the bindings of every prepared play, including layouts between
 * frame samples. Model ids can repeat across scopes. Keep the exact draw's
 * index for local images and leave meshes and image bytes with the compiler.
 */
export function collectTextureUses(): ITextureUses {
  const indices: Map<IAutoMovieTextureClosureInput.IModel, number> = new Map();
  const models: IAutoMovieTextureClosureInput.IModel[] = [];
  const scenes: IAutoMovieSceneEnvironmentUse[] = [];
  const surfaceImages: IAutoMovieSurfaceGraphicImageUse[] = [];

  function model(source: IAutoMovieTextureClosureInput.IModel): number {
    const known: number | undefined = indices.get(source);
    if (known !== undefined) return known;
    const index: number = models.length;
    indices.set(source, index);
    models.push({
      id: source.id,
      materials: source.materials,
      images: (source.images ?? []).map(({ id }) => ({ id })),
    });
    return index;
  }

  function visual(
    shot: IBinding["shot"],
    view: Pick<IAutoMovieFilmView, "draws" | "instances" | "lighting">,
  ): void {
    const environment: NonNullable<IAutoMovieFilmView["lighting"]>["image"] | undefined =
      view.lighting?.image;
    if (environment && environment.image !== null)
      scenes.push({
        shot: shot.id,
        environment: {
          image: environment.image,
          imageColorSpace: environment.imageColorSpace ?? null,
        },
      });
    for (const set of view.instances ?? [])
      for (const prototype of set.prototypes) model(prototype.model.model);

    // Render resolves a node to the last draw for that placement.
    const owners: Map<string, number> | undefined = shot.surfaceGraphics?.length
      ? new Map()
      : undefined;
    for (const draw of view.draws) {
      const index: number = model(draw.model);
      owners?.set(draw.placement, index);
    }
    if (!owners) return;
    for (const track of shot.surfaceGraphics ?? []) {
      const index: number | undefined = owners.get(track.node);
      if (index === undefined) continue;
      for (const key of track.keys)
        for (const layer of key.graphic.layers)
          if (layer.kind === "image")
            surfaceImages.push({
              shot: shot.id,
              model: models[index]!.id,
              modelIndex: index,
              asset: layer.asset,
            });
    }
  }

  function snapshot(): IAutoMovieTextureClosureInput.IInventory {
    return structuredClone({ models, scenes, surfaceImages });
  }

  return { model, visual, snapshot };
}
