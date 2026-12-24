import { AutoMovieGeometryProductionModelOperations as Model } from "@automovie/geometry";
import {
  AutoMovieNodeKind,
  IAutoMovieModel,
  IAutoMovieNode,
  IAutoMoviePropArticulation,
  IAutoMoviePropSpec,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
  type IAutoMovieSceneToNodes,
} from "@automovie/interface";

import { lowerSkeletonNodes } from "./lowerSkeletonNodes";

/**
 * Lower staged placements, cameras, lights and registered articulation
 * subtrees to resolver nodes.
 *
 * Placements retain their rest transform. A registered model and prop
 * specification cannot both supply the same placement. Missing entries throw
 * when registries are supplied, unless partial models are enabled. Without
 * registries, placements are emitted without model subtrees.
 *
 * The composition pass separately checks the resulting parent graph.
 */
export function sceneToNodes(
  props: IAutoMovieSceneToNodes.IProps,
): IAutoMovieNode[] {
  const {
    scene,
    models,
    props: propSpecs,
    allowPartialModels = false,
  }: {
    scene: IAutoMovieSceneDisplay;
    models?: Record<string, IAutoMovieModel>;
    props?: Record<string, IAutoMoviePropSpec>;
    allowPartialModels?: boolean;
  } = props;
  const nodes: IAutoMovieNode[] = [];

  for (const placement of scene.nodes) {
    nodes.push({
      id: placement.id,
      name: null,
      parent: null,
      kind: "group",
      transform: placement.transform,
      mesh: null,
      camera: null,
      light: null,
      skin: null,
    });
    if (models === undefined && propSpecs === undefined) continue;
    const spec: IAutoMoviePropSpec | undefined = propSpecs && Object.hasOwn(propSpecs, placement.model)
      ? propSpecs[placement.model]
      : undefined;
    const model: IAutoMovieModel | undefined = models && Object.hasOwn(models, placement.model)
      ? models[placement.model]
      : undefined;
    if (spec !== undefined && model !== undefined)
      throw new Error(
        `sceneToNodes scene "${scene.id}" resolves model "${placement.model}" at node "${placement.id}" in BOTH the props and models registries: the registries contradict (a forged prop carries its own model)`,
      );
    if (spec !== undefined) {
      if (spec.articulation !== null)
        nodes.push(
          ...lowerArticulationNodes(
            spec.articulation,
            Model.placementNodePrefix(placement.id),
            placement.id,
          ),
        );
      continue;
    }
    if (model === undefined && allowPartialModels) continue;
    if (model === undefined)
      throw new Error(
        `sceneToNodes scene "${scene.id}" places model "${placement.model}" at node "${placement.id}" but the registry has no such model`,
      );
    if (model.skeleton === null) continue;
    nodes.push(
      ...lowerSkeletonNodes({
        skeleton: model.skeleton,
        prefix: Model.placementNodePrefix(placement.id),
        rootParent: placement.id,
      }),
    );
  }

  for (const camera of scene.cameras)
    nodes.push({
      id: camera.id,
      name: null,
      parent: null,
      kind: "camera",
      transform: camera.transform,
      mesh: null,
      camera: camera.id,
      light: null,
      skin: null,
    });

  for (const light of scene.lights)
    nodes.push({
      id: light.id,
      name: null,
      parent: null,
      kind: "light",
      transform: light.transform,
      mesh: null,
      camera: null,
      light: light.id,
      skin: null,
    });

  return nodes;
}

/**
 * Lower a prop's articulation joints under its placement: ids and parent refs
 * take the placement prefix, a `null` parent seats directly under the placement
 * group (props declare their own root joint: no synthetic root is added, unlike
 * the skeleton lowering), and every other node field (kind, transform, payload
 * refs) carries verbatim (`forgeProp` already gated well-formedness).
 */
function lowerArticulationNodes(
  articulation: IAutoMoviePropArticulation,
  prefix: string,
  rootParent: string,
): IAutoMovieNode[] {
  return articulation.nodes.map(
    (
      node: IAutoMovieNode,
    ): {
      id: string;
      parent: string;
      name: string | null;
      kind: AutoMovieNodeKind;
      transform: IAutoMovieTransform;
      mesh: string | null;
      camera: string | null;
      light: string | null;
      skin: string | null;
    } => ({
      ...node,
      id: `${prefix}${node.id}`,
      parent: node.parent === null ? rootParent : `${prefix}${node.parent}`,
    }),
  );
}
