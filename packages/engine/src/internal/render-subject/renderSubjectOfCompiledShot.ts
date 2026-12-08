import {
  IAutoMovieCompiledShotSource,
  IAutoMovieFluidDomain,
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingInstallation,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftFurnishing,
  IAutoMovieWaterFeature,
  type IAutoMovieRenderSubject,
  type IAutoMovieRenderSubjectOfCompiledShot,
  type IAutoMovieRenderTextureResidency,
  type IAutoMovieRenderTextureSource,
} from "@automovie/interface";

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
  const recipes: Map<string, IAutoMoviePlantingDomain> = new Map(
    (compiled.plantingDomains ?? []).map(
      (
        domain: IAutoMoviePlantingDomain,
      ): [string, IAutoMoviePlantingDomain] => [domain.id, domain],
    ),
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
    plantings: (compiled.plantingClusters ?? []).map(
      (
        cluster: IAutoMoviePlantingCluster,
      ): {
        domain: IAutoMoviePlantingDomain;
        cluster: IAutoMoviePlantingCluster;
        owner: string | null;
        branchMaterial: string | null;
        leafMaterial: string | null;
        branch: null;
        leaf: null;
      } => {
        const domain: IAutoMoviePlantingDomain | undefined = recipes.get(
          cluster.domain,
        );
        if (domain === undefined)
          throw new Error(
            `render subject cannot stage planting cluster "${cluster.id}": recipe "${cluster.domain}" is absent from the compiled shot`,
          );
        const installation: IAutoMoviePlantingInstallation | undefined =
          plantingOwner.get(cluster.id);
        return {
          domain,
          cluster,
          owner: spaceOwner(installation?.environment, installation?.space),
          branchMaterial: installation?.branchMaterial ?? null,
          leafMaterial: installation?.leafMaterial ?? null,
          branch: null,
          leaf: null,
        };
      },
    ),
  });
}
