import type {
  IAutoMovieActionTarget,
  IAutoMovieCompilePerformShotCameras,
  IAutoMovieCompiledFormation,
  IAutoMovieCorePerformShotGateContext,
  IAutoMovieMotion,
  IAutoMovieQuaternion,
  IAutoMovieSampledChannel,
  IAutoMovieSampledFormationMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCorePopulationFormation } from "../../populationRuntime/AutoMovieCorePopulationFormation";
import { ISampleClipSequence } from "../keyframes/clip-playback/ISampleClipSequence";
import { channelKey } from "../scene-graph/resolve/channelKey";
import { animatedBaseAt } from "../shot-framing/animatedBaseAt";
import { readPerformShotCentroid } from "../shot-framing/readPerformShotCentroid";
import type { IPointAt } from "./IPointAt";
import type { IPrepareNodePosition } from "./IPrepareNodePosition";

/**
 * Bind the fallback world-point reader after the live resolver has no answer.
 */
export function prepareSampledPoint(
  context: IAutoMovieCorePerformShotGateContext,
  props: IAutoMovieCompilePerformShotCameras.IProps,
  target: IAutoMovieActionTarget,
  prepareObjects: () => ISampleClipSequence,
  roots: Map<string, IPointAt> = new Map(),
): (t: number) => IAutoMovieVector3 | null {
  if (target.kind === "point") return (): IAutoMovieVector3 => target.point;
  if (target.kind !== "node" && target.kind !== "group") return () => null;

  const nodes: readonly string[] =
    target.kind === "node" ? [target.node] : target.nodes;
  const objects: ISampleClipSequence | undefined =
    nodes.length === 0 ? undefined : prepareObjects();
  let reachable: boolean = true;
  let conditional: boolean = false;
  const positions: IPrepareNodePosition[] = nodes.map(
    (node: string): IPrepareNodePosition => {
      if (!reachable) return () => null;
      const base: IAutoMovieVector3 | undefined = context.nodePositions.get(node);
      if (base === undefined) {
        reachable = false;
        return () => null;
      }
      const place: number = objects!.keys.indexOf(
        channelKey({
          kind: "node",
          node,
          path: "translation",
        }),
      );
      let fallback: IPointAt | undefined = roots.get(node);
      if (fallback === undefined) {
        const motion: IAutoMovieMotion | undefined = props.motions[node];
        const facing: IAutoMovieQuaternion | undefined = props.rotations.get(node);
        if (motion === undefined || facing === undefined)
          fallback = (): IAutoMovieVector3 => base;
        else if (place < 0 && !conditional)
          fallback = animatedBaseAt(base, facing, motion);
        else {
          // A translation track can hide even an inadmissible motion. Bind
          // on first demand to preserve refusal order across the group.
          let read: IPointAt | undefined;
          fallback = (t: number): IAutoMovieVector3 | null => {
            read ??= animatedBaseAt(base, facing, motion);
            return read(t);
          };
        }
        roots.set(node, fallback);
      }
      if (place < 0) return fallback;
      // An earlier optional motion may refuse before later nodes are reached.
      conditional = true;
      const position: IPointAt = fallback;
      return (
        t: number,
        sampled: readonly (IAutoMovieSampledChannel | undefined)[],
      ): IAutoMovieVector3 | null => {
        const channel: number[] | undefined = sampled[place]?.value;
        return channel === undefined
          ? position(t)
          : { x: channel[0]!, y: channel[1]!, z: channel[2]! };
      };
    },
  );

  const ids: readonly string[] =
    target.kind === "group" ? (target.formations ?? []) : [];
  const formations: IPointAt[] = ids.map(
    (id: string): IPointAt => {
      const formation: IAutoMovieCompiledFormation | undefined =
        context.formationById.get(id);
      if (formation === undefined) return () => null;
      const motion: (t: number) => IAutoMovieSampledFormationMotion =
        AutoMovieCorePopulationFormation.prepareSampleFormationMotion(
          props.formationMotions,
          id,
        );
      const point: (
        motion: IAutoMovieSampledFormationMotion,
      ) => IAutoMovieVector3 =
        AutoMovieCorePopulationFormation.prepareTransformFormationPoint(
          formation.centroid,
          formation.anchor,
          formation.facingDeg,
        );
      return (t: number): IAutoMovieVector3 => point(motion(t));
    },
  );
  return (t: number): IAutoMovieVector3 | null => {
    const sampled: (IAutoMovieSampledChannel | undefined)[] =
      objects?.sample(t) ?? [];
    if (target.kind === "node") return positions[0]!(t, sampled);
    return readPerformShotCentroid(
      positions.length + formations.length,
      (index: number): IAutoMovieVector3 | null =>
        index < positions.length
          ? positions[index]!(t, sampled)
          : formations[index - positions.length]!(t),
    );
  };
}
