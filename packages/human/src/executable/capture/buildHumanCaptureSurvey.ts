import type { IAutoMovieCaptureInstant, IAutoMovieMark } from "@automovie/interface";
import { AutoMovieRenderSceneMotion } from "@automovie/render";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureFigure } from "./IHumanCaptureFigure";
import type { IHumanCaptureFraming } from "./IHumanCaptureFraming";
import type { IHumanCaptureSamples } from "./IHumanCaptureSamples";
import type { IHumanCaptureShot } from "./IHumanCaptureShot";
import type { IHumanCaptureSurveyScene } from "./IHumanCaptureSurveyScene";
import { prepareHumanCaptureCamera } from "./prepareHumanCaptureCamera";
import { prepareHumanCaptureFraming } from "./prepareHumanCaptureFraming";
import { prepareHumanCaptureSamples } from "./prepareHumanCaptureSamples";

/**
 * Draw one person in the poses and from the views of a list of pictures, one per frame.
 *
 * An action is resolved once, and placed again only when the action changes.
 */
export function buildHumanCaptureSurvey(
  figure: IHumanCaptureFigure,
  shots: readonly IHumanCaptureShot[],
  { fps = 1, onPlaced, onContact }: {
    readonly fps?: number;

    /** Hears of each placement, when all transforms are current, and the milliseconds that it took. */
    readonly onPlaced?: (action: IHumanCaptureAction, milliseconds: number) => void;

    /** Hears what the skin's contact did in a placement. */
    readonly onContact?: Parameters<IHumanCaptureFigure["instance"]["applyPose"]>[1];
  } = {},
): IHumanCaptureSurveyScene {
  const { prepared, instance, root, scene, camera, raster, dispose }: IHumanCaptureFigure = figure;
  if (shots.length === 0) throw new Error("A survey needs a picture.");
  const { samples, weights }: IHumanCaptureSamples =
    prepareHumanCaptureSamples(prepared, [...new Set(shots.map(({ action }) => action))]);
  const framing: ReturnType<typeof prepareHumanCaptureFraming> = prepareHumanCaptureFraming(figure, [...new Set(
    shots.filter(({ region }) => region === "body").map(({ action }) => samples.get(action)!.pose),
  )]);
  figure.light?.(framing.radius);
  const place: ReturnType<typeof prepareHumanCaptureCamera> = prepareHumanCaptureCamera(camera);
  let shown: IHumanCaptureShot = shots[0]!;
  let placed: IHumanCaptureAction | undefined;
  return {
    frames: shots,
    samples,
    shown: (): IHumanCaptureShot => shown,
    scene,
    camera,
    fps,
    width: raster,
    height: raster,
    durationSeconds: shots.length / fps,
    instants: shots.map(({ label }, index): IAutoMovieCaptureInstant => ({ seconds: index / fps, label })),
    marks: (): readonly IAutoMovieMark[] => [],
    seek: async (seconds: number): Promise<void> => {
      shown = shots[Math.max(0, Math.min(shots.length - 1, Math.round(seconds * fps)))]!;
      const { action, region, view }: IHumanCaptureShot = shown;
      const { pose } = samples.get(action)!;
      if (placed !== action) {
        placed = undefined;
        const start: number = performance.now();
        AutoMovieRenderSceneMotion.applyWeights(instance.model.object, weights.get(action)!);
        instance.applyPose(pose, onContact);
        root.updateMatrixWorld(true);
        onPlaced?.(action, performance.now() - start);
        placed = action;
      }
      const { centre, distance, overview }: IHumanCaptureFraming = framing.read(region, pose);
      place(centre, distance, view, overview);
    },
    dispose,
  };
}
