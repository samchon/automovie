import {
  IAutoMovieActionTarget,
  IAutoMovieCompiledFormation,
  IAutoMovieFormationMotion,
  IAutoMovieModel,
  IAutoMovieSceneNode,
  IAutoMovieSkeleton,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMovieCorePerformShotGateContext,
  type IAutoMovieCreatePerformShotSubjectFramer,
  type IAutoMovieFramedBox,
  type IAutoMovieFramedSubject,
  type IAutoMovieSampledChannel,
} from "@automovie/interface";

import { AutoMovieCoreDefaultSubjectHeight } from "../../film/composition/AutoMovieCoreDefaultSubjectHeight";
import type { AutoMovieCoreFilmTypes } from "../../film/composition/AutoMovieCoreFilmTypes";
import { AutoMovieCoreMinMeasuredSubjectHeight } from "../../film/composition/AutoMovieCoreMinMeasuredSubjectHeight";
import { AutoMovieCorePopulationFormation } from "../../populationRuntime/AutoMovieCorePopulationFormation";
import { prepareBakedTransform } from "../film-shared/prepareBakedTransform";
import { ISampleClipSequence } from "../keyframes/clip-playback/ISampleClipSequence";
import { prepareSampleClipSequence } from "../keyframes/clip-playback/prepareSampleClipSequence";
import { modelRestExtent } from "../model-rest-geometry/modelRestExtent";
import { skeletonRestHeight } from "../model-rest-geometry/skeletonRestHeight";
import type { IGroupNodeFraming } from "./IGroupNodeFraming";
import { actorMovementOf } from "./actorMovementOf";
import { formationMemberExtent } from "./formationMemberExtent";
import { framedBoxOf } from "./framedBoxOf";
import { nodeSubjectBox } from "./nodeSubjectBox";
import { nodeSubjectExtent } from "./nodeSubjectExtent";
import { prepareFormationSubjectBox } from "./prepareFormationSubjectBox";
import { resolvedPerformShotPoint } from "./resolvedPerformShotPoint";
import { unionSubjectBoxes } from "./unionSubjectBoxes";

export function createPerformShotSubjectFramer(
  context: AutoMovieCoreFilmTypes.ICreatePerformShotSubjectFramerContext,
  props: IAutoMovieCreatePerformShotSubjectFramer.IProps,
): (on: IAutoMovieActionTarget, start?: number) => IAutoMovieFramedSubject {
  const stagedNodes: Map<string, IAutoMovieSceneNode> = new Map(
    context.staged.scene.nodes.map(
      (entry: IAutoMovieSceneNode): [string, IAutoMovieSceneNode] => [
        entry.id,
        entry,
      ],
    ),
  );
  const drivenNodes: string[] = [];
  for (const clip of props.objectMotions)
    for (const track of clip.tracks)
      if (track.channel.kind === "node" && track.channel.path === "translation")
        drivenNodes.push(track.channel.node);
  const objects: ISampleClipSequence | undefined =
    drivenNodes.length === 0
      ? undefined
      : prepareSampleClipSequence(props.objectMotions);
  /*
   * Prepare a node's model-space extent, with a rig fallback when the model has
   * no measured extent.
   */
  function nodeExtent(
    node: string,
    modelExtents?: Map<IAutoMovieModel, IAutoMovieSubjectBox | null>,
  ): IAutoMovieSubjectBox {
    const staffed: IAutoMovieSceneNode | undefined = stagedNodes.get(node);
    const model: IAutoMovieModel | undefined =
      staffed === undefined
        ? undefined
        : (props.models ?? []).find(
            (entry: IAutoMovieModel): boolean => entry.id === staffed.model,
          );
    let extent: IAutoMovieSubjectBox | null = null;
    if (model !== undefined) {
      const prepared: IAutoMovieSubjectBox | null | undefined =
        modelExtents?.get(model);
      if (prepared !== undefined) extent = prepared;
      else {
        extent = modelRestExtent(model);
        modelExtents?.set(model, extent);
      }
    }
    const rig: IAutoMovieSkeleton | null =
      extent === null ? context.skeleton(node) : null;
    return nodeSubjectExtent(
      extent,
      rig === null ? null : skeletonRestHeight(rig),
    );
  }
  /*
   * The staged rotation and scale of a node, at a supplied translation.
   */
  function placement(
    node: string | null,
    translation: IAutoMovieVector3,
  ): IAutoMovieTransform {
    const staffed: IAutoMovieSceneNode | undefined =
      node === null ? undefined : stagedNodes.get(node);
    return {
      translation,
      rotation: staffed?.transform.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
      scale: staffed?.transform.scale ?? { x: 1, y: 1, z: 1 },
    };
  }
  return (
    on: IAutoMovieActionTarget,
    start: number = 0,
  ): IAutoMovieFramedSubject => {
    if (on.kind === "group") {
      const nodes: IGroupNodeFraming[] = [];
      // Group instances share rest geometry. Placements and rig fallbacks
      // are still evaluated for each node.
      const modelExtents:
        | Map<IAutoMovieModel, IAutoMovieSubjectBox | null>
        | undefined = on.nodes.length > 1 ? new Map() : undefined;
      let actorDriven: boolean = false;
      for (const node of on.nodes) {
        const point: IAutoMovieVector3 | undefined =
          context.nodePositions.get(node);
        if (point === undefined) continue;
        const at: ((seconds: number) => IAutoMovieVector3) | null =
          actorMovementOf(props, node, point);
        actorDriven ||= at !== null;
        nodes.push({
          node,
          extent: nodeExtent(node, modelExtents),
          at: at ?? (() => point),
        });
      }
      const movingNodes: boolean = on.nodes.some((node: string): boolean =>
        drivenNodes.includes(node),
      );
      const formationBoxes: ((t: number) => IAutoMovieSubjectBox)[] = [];
      for (const id of on.formations ?? []) {
        const formation: IAutoMovieCompiledFormation | undefined =
          context.formationById.get(id);
        if (formation === undefined) continue;
        const box = prepareFormationSubjectBox(
          formation,
          formationMemberExtent(formation, props.models),
        );
        const motion = AutoMovieCorePopulationFormation.prepareSampleFormationMotion(
          props.formationMotions,
          id,
        );
        formationBoxes.push((t): IAutoMovieSubjectBox =>
          box(motion(Math.max(0, t))),
        );
      }
      /*
       * Evaluate all group boxes on one freshly sampled shot instant.
       */
      const bakedOf: (
        | ((
            sampled: readonly (IAutoMovieSampledChannel | undefined)[],
          ) => IAutoMovieTransform | null)
        | undefined
      )[] = nodes.map(({ node }: IGroupNodeFraming) =>
        objects !== undefined && drivenNodes.includes(node)
          ? prepareBakedTransform(objects.keys, node)
          : undefined,
      );
      function groupBox(seconds: number): IAutoMovieSubjectBox | null {
        const channels:
          | readonly (IAutoMovieSampledChannel | undefined)[]
          | undefined = movingNodes ? objects!.sample(seconds) : undefined;
        return unionSubjectBoxes([
          ...nodes.map(
            (
              { extent, at }: IGroupNodeFraming,
              place: number,
            ): IAutoMovieSubjectBox =>
              nodeSubjectBox(
                (channels !== undefined && bakedOf[place] !== undefined
                  ? bakedOf[place]!(channels)
                  : null) ?? placement(nodes[place]!.node, at(seconds)),
                extent,
              ),
          ),
          ...formationBoxes.map((box): IAutoMovieSubjectBox => box(seconds)),
        ]);
      }
      const opening: IAutoMovieSubjectBox | null = groupBox(start);
      // Resolution depends on staged identities, which stay fixed across samples.
      if (opening !== null) {
        const framed: IAutoMovieFramedBox = framedBoxOf(opening);
        const moving: boolean =
          actorDriven ||
          movingNodes ||
          (on.formations ?? []).some((id: string): boolean =>
            props.formationMotions.some(
              (cue: IAutoMovieFormationMotion): boolean => cue.formation === id,
            ),
          );
        return {
          base: framed.base,
          height:
            framed.height >= AutoMovieCoreMinMeasuredSubjectHeight
              ? framed.height
              : AutoMovieCoreDefaultSubjectHeight,
          radius: framed.radius,
          at: moving
            ? (seconds: number): IAutoMovieVector3 =>
                framedBoxOf(groupBox(seconds)!).base
            : null,
        };
      }
    }
    const point: IAutoMovieVector3 = resolvedPerformShotPoint(context, on);
    const node: string | null = on.kind === "node" ? on.node : null;
    const extent: IAutoMovieSubjectBox =
      node === null ? nodeSubjectExtent(null, null) : nodeExtent(node);
    const actorAt: ((seconds: number) => IAutoMovieVector3) | null =
      node === null ? null : actorMovementOf(props, node, point);
    if (node !== null && drivenNodes.includes(node)) {
      const driven: string = node;
      const bakedAt: ReturnType<typeof prepareBakedTransform> =
        prepareBakedTransform(objects!.keys, driven);
      function frameAt(seconds: number): IAutoMovieFramedBox {
        return framedBoxOf(
          nodeSubjectBox(
            bakedAt(objects!.sample(seconds)) ??
              placement(driven, actorAt?.(seconds) ?? point),
            extent,
          ),
        );
      }
      return {
        ...frameAt(start),
        at: (seconds: number): IAutoMovieVector3 => frameAt(seconds).base,
      };
    }
    const framed: IAutoMovieFramedBox = framedBoxOf(
      nodeSubjectBox(placement(node, point), extent),
    );
    const shift: IAutoMovieVector3 = {
      x: framed.base.x - point.x,
      y: framed.base.y - point.y,
      z: framed.base.z - point.z,
    };
    const targetAt: IAutoMovieCorePerformShotGateContext["targetAt"] =
      context.targetAt;
    const animated: ((seconds: number) => IAutoMovieVector3) | null =
      on.kind === "bone" && targetAt !== undefined
        ? (seconds: number): IAutoMovieVector3 => targetAt(on, seconds) ?? point
        : actorAt;
    const at: ((seconds: number) => IAutoMovieVector3) | null =
      animated === null
        ? null
        : (seconds: number): IAutoMovieVector3 => {
            const value: IAutoMovieVector3 = animated(seconds);
            return {
              x: value.x + shift.x,
              y: value.y + shift.y,
              z: value.z + shift.z,
            };
          };
    return {
      base: at?.(start) ?? framed.base,
      height: framed.height,
      radius: framed.radius,
      at,
    };
  };
}
