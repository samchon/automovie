import type { IAutoMovieShotContractSubjectReader } from "@automovie/interface";
import {
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledFormationHero,
  IAutoMovieFormationDesign,
  IAutoMovieSceneNode,
} from "@automovie/interface";
import { productionRuntimeModelId } from "../../model/internal/productionRuntimeModelId";
import { quaternionClose } from "./quaternionClose";
import { vectorClose } from "./vectorClose";

/*
 * Whether every promoted hero has a scene node within the declared transform
 * comparison tolerance, built from the design's model group.
 */
export function heroesMaterialized(
  reader: IAutoMovieShotContractSubjectReader,
  design: IAutoMovieFormationDesign,
  formation: IAutoMovieCompiledFormation,
): boolean {
  return formation.heroes.every(
    (hero: IAutoMovieCompiledFormationHero): boolean => {
      const node: IAutoMovieSceneNode | undefined = reader.node(hero.actor);
      return (
        node !== undefined &&
        vectorClose(node.transform.translation, hero.transform.translation) &&
        quaternionClose(node.transform.rotation, hero.transform.rotation) &&
        vectorClose(node.transform.scale, hero.transform.scale) &&
        node.model === productionRuntimeModelId(design.model)
      );
    },
  );
}
