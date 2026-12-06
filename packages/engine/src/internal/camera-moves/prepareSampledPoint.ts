import type { IAutoMovieActionTarget, IAutoMovieCompilePerformShotCameras, IAutoMovieCompiledFormation, IAutoMovieEnginePerformShotGateContext, IAutoMovieMotion, IAutoMovieQuaternion, IAutoMovieSampledChannel, IAutoMovieSampledFormationMotion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEnginePopulationFormation } from "../../populationRuntime/AutoMovieEnginePopulationFormation";
import { AutoMovieEngineSequence } from "../../resolve/AutoMovieEngineSequence";
import { channelKey } from "../scene-graph/resolve/channelKey";
import { animatedBaseAt } from "../shot-framing/animatedBaseAt";
import { readPerformShotCentroid } from "../shot-framing/readPerformShotCentroid";
import type { IPointAt } from "./IPointAt";
import type { IPrepareNodePosition } from "./IPrepareNodePosition";

/**
 * Bind the fallback world-point reader after the live resolver has no answer.
 */
export function prepareSampledPoint(
  context: IAutoMovieEnginePerformShotGateContext,
  props: IAutoMovieCompilePerformShotCameras.IProps,
  target: IAutoMovieActionTarget,
  prepareObjects: () => AutoMovieEngineSequence.ISampleClipSequence,
): (t: number) => IAutoMovieVector3 | null {
  if (target.kind === "point") return (): IAutoMovieVector3 => target.point;
  if (target.kind !== "node" && target.kind !== "group") return () => null;

  const nodes: readonly string[] =
    target.kind === "node" ? [target.node] : target.nodes;
  const objects: AutoMovieEngineSequence.ISampleClipSequence | undefined =
    nodes.length === 0 ? undefined : prepareObjects();
  const positions: IPrepareNodePosition[] = nodes.map(
    (node: string): IPrepareNodePosition => {
      const base: IAutoMovieVector3 | undefined = context.nodePositions.get(node);
      if (base === undefined) return () => () => null;
      const place: number = objects!.keys.indexOf(
        channelKey({
          kind: "node",
          node,
          path: "translation",
        }),
      );
      const motion: IAutoMovieMotion | undefined = props.motions[node];
      const facing: IAutoMovieQuaternion | undefined = props.rotations.get(node);
      return (sampled): IPointAt => {
        const channel: number[] | undefined = sampled[place]?.value;
        if (channel !== undefined)
          return (): IAutoMovieVector3 => ({
            x: channel[0]!,
            y: channel[1]!,
            z: channel[2]!,
          });
        // The motion can refuse only when it owns the position at this mark.
        return motion !== undefined && facing !== undefined
          ? animatedBaseAt(base, facing, motion)
          : (): IAutoMovieVector3 => base;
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
        AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(
          props.formationMotions,
          id,
        );
      const point: (
        motion: IAutoMovieSampledFormationMotion,
      ) => IAutoMovieVector3 =
        AutoMovieEnginePopulationFormation.prepareTransformFormationPoint(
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
    if (target.kind === "node") return positions[0]!(sampled)(t);
    return readPerformShotCentroid(
      positions.length + formations.length,
      (index: number): IAutoMovieVector3 | null =>
        index < positions.length
          ? positions[index]!(sampled)(t)
          : formations[index - positions.length]!(t),
    );
  };
}
