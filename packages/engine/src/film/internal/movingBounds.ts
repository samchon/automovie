import {
  IAutoMovieMotion,
  IAutoMovieScene,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IAutoMovieSampledChannel } from "@automovie/interface";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineBeat } from "../AutoMovieEngineBeat";
import type { IMeasuredObstacle } from "./IMeasuredObstacle";

/*
 * The box around a moving node's current root that holds its deformation radius
 * scaled by its largest absolute scale component.
 */
export function movingBounds(
  obstacle: IMeasuredObstacle,
  actorMotion: IAutoMovieMotion | undefined,
  sampled: Map<string, IAutoMovieSampledChannel>,
  seconds: number,
): IAutoMovieSubjectBox {
  const node: IAutoMovieScene["nodes"][number] = obstacle.node;
  const base: IAutoMovieTransform =
    actorMotion === undefined
      ? node.transform
      : AutoMovieEngineBeat.foldRoot(
          node.transform,
          AutoMovieEngineMotionSampling.sampleRoot(actorMotion, seconds),
        );
  const translation: number[] | undefined = sampled.get(
    AutoMovieEngineResolve.channelKey({ kind: "node", node: node.id, path: "translation" }),
  )?.value;
  const scale: number[] | undefined = sampled.get(
    AutoMovieEngineResolve.channelKey({ kind: "node", node: node.id, path: "scale" }),
  )?.value;
  const center: IAutoMovieVector3 =
    translation === undefined
      ? base.translation
      : { x: translation[0]!, y: translation[1]!, z: translation[2]! };
  const factor: number =
    scale === undefined
      ? Math.max(
          Math.abs(base.scale.x),
          Math.abs(base.scale.y),
          Math.abs(base.scale.z),
        )
      : Math.max(Math.abs(scale[0]!), Math.abs(scale[1]!), Math.abs(scale[2]!));
  const radius: number = obstacle.radius * factor;
  return {
    min: { x: center.x - radius, y: center.y - radius, z: center.z - radius },
    max: { x: center.x + radius, y: center.y + radius, z: center.z + radius },
  };
}
