import type {
  IAutoMovieResolveCameraAt,
  IAutoMovieResolvedCamera,
  IAutoMovieSampledChannel,
  IAutoMovieShot,
} from "@automovie/interface";

import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineSequence } from "../../resolve/AutoMovieEngineSequence";

export function prepareResolveCameraAt(
  base: IAutoMovieResolveCameraAt.IBase,
  cameraMotion: IAutoMovieShot["cameraMotion"],
  cameraId: string,
): (time: number) => IAutoMovieResolvedCamera {
  if (cameraMotion === null)
    return (): IAutoMovieResolvedCamera => ({
      position: base.translation,
      rotation: base.rotation,
    });
  const clip: AutoMovieEngineSequence.ISampleClip =
    AutoMovieEngineSequence.prepareSampleClip(cameraMotion);
  const positionAt: number = clip.keys.indexOf(
    AutoMovieEngineResolve.channelKey({
      kind: "node",
      node: cameraId,
      path: "translation",
    }),
  );
  const rotationAt: number = clip.keys.indexOf(
    AutoMovieEngineResolve.channelKey({
      kind: "node",
      node: cameraId,
      path: "rotation",
    }),
  );
  return (time: number): IAutoMovieResolvedCamera => {
    const sampled: IAutoMovieSampledChannel[] = clip.sample(time);
    const position: number[] | undefined = sampled[positionAt]?.value;
    const rotation: number[] | undefined = sampled[rotationAt]?.value;
    return {
      position:
        position === undefined
          ? base.translation
          : { x: position[0]!, y: position[1]!, z: position[2]! },
      rotation:
        rotation === undefined
          ? base.rotation
          : {
              x: rotation[0]!,
              y: rotation[1]!,
              z: rotation[2]!,
              w: rotation[3]!,
            },
    };
  };
}
