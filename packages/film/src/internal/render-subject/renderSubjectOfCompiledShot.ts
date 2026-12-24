import {
  IAutoMovieCompiledShotSource,
  IAutoMovieFluidDomain,
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingInstallation,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftFurnishing,
  IAutoMovieWaterFeature,
  type IAutoMovieRenderDrawable,
  type IAutoMovieRenderSubject,
  type IAutoMovieRenderSubjectOfCompiledShot,
  type IAutoMovieRenderTextureResidency,
  type IAutoMovieRenderTextureSource,
} from "@automovie/interface";

import { AutoMovieFilmRenderNode } from "../../render/AutoMovieFilmRenderNode";
import { bindingOf } from "./bindingOf";
import { renderSubjectOfShot } from "./renderSubjectOfShot";
import { spaceOwner } from "./spaceOwner";

export function renderSubjectOfCompiledShot(
  props: IAutoMovieRenderSubjectOfCompiledShot.IProps,
): IAutoMovieRenderSubject {
  const {
    compiled,
  }: {
    compiled: IAutoMovieCompiledShotSource;
    textures?: readonly IAutoMovieRenderTextureSource[];
    textureResidency?: IAutoMovieRenderTextureResidency;
  } = props;
  const waterOwner: Map<string, IAutoMovieWaterFeature> = bindingOf(
    compiled.waterFeatures ?? [],
    (feature: IAutoMovieWaterFeature): string => feature.domain,
  );
  const softOwner: Map<string, IAutoMovieSoftFurnishing> = bindingOf(
    compiled.softFurnishings ?? [],
    (furnishing: IAutoMovieSoftFurnishing): string => furnishing.domain,
  );
  const plantingOwner: Map<string, IAutoMoviePlantingInstallation> = bindingOf(
    compiled.plantingInstallations ?? [],
    (installation: IAutoMoviePlantingInstallation): string =>
      installation.cluster,
  );
  return renderSubjectOfShot({
    compiled,
    textures: props.textures,
    textureResidency: props.textureResidency,
    waterBodies: (compiled.fluidDomains ?? []).map(
      (
        domain: IAutoMovieFluidDomain,
      ): {
        id: string;
        owner: string | null;
        nodes: never[];
        domain: IAutoMovieFluidDomain;
        cells: null;
        particles: null;
        material: string | null;
      } => {
        const feature: IAutoMovieWaterFeature | undefined = waterOwner.get(
          domain.id,
        );
        return {
          id: domain.id,
          owner: spaceOwner(feature?.environment, feature?.space),
          // The bound domain draws its own free surface, which the mask joins by
          // the viewer's name for it. Naming a scene node here as well would bill
          // the same water twice.
          nodes: [],
          domain,
          cells: null,
          particles: null,
          material: feature?.material ?? null,
        };
      },
    ),
    softBodies: (compiled.softBodyDomains ?? []).map(
      (
        domain: IAutoMovieSoftBodyDomain,
      ): {
        domain: IAutoMovieSoftBodyDomain;
        owner: string | null;
        material: string | null;
      } => {
        const furnishing: IAutoMovieSoftFurnishing | undefined = softOwner.get(
          domain.id,
        );
        return {
          domain,
          owner: spaceOwner(furnishing?.environment, furnishing?.space),
          material: furnishing?.material ?? null,
        };
      },
    ),
    // How finely a plant is drawn is not in the shot, so neither is its cost.
    drawables: (compiled.plantingClusters ?? []).map(
      ({ id }: IAutoMoviePlantingCluster): IAutoMovieRenderDrawable => {
        const installation: IAutoMoviePlantingInstallation | undefined =
          plantingOwner.get(id);
        return {
          id: `planting:${id}`,
          kind: "planting",
          label: null,
          owner: spaceOwner(installation?.environment, installation?.space),
          nodes: [AutoMovieFilmRenderNode.autoMovieInstanceSetNodeName(id)],
          materials: [...new Set(Object.values(installation?.materials ?? {}))],
          cost: null,
        };
      },
    ),
  });
}
