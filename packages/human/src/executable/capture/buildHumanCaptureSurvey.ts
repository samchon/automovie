import type { IAutoMovieCaptureInstant, IAutoMovieMark, IAutoMovieRigPose } from "@automovie/interface";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureFigure } from "./IHumanCaptureFigure";
import type { IHumanCaptureFraming } from "./IHumanCaptureFraming";
import type { IHumanCaptureShot } from "./IHumanCaptureShot";
import type { IHumanCaptureSurveyScene } from "./IHumanCaptureSurveyScene";
import { prepareHumanCaptureCamera } from "./prepareHumanCaptureCamera";
import { prepareHumanCaptureFraming } from "./prepareHumanCaptureFraming";

/**
 * Draw one person in the poses and from the views of a list of pictures, one per frame.
 *
 * The person is placed again only when the action changes.
 */
export function buildHumanCaptureSurvey(
  figure: IHumanCaptureFigure,
  shots: readonly IHumanCaptureShot[],
  { fps = figure.studio?.fps ?? 1, onPlaced, onContact, onPoseFaults }: {
    readonly fps?: number;

    /** Hears of each placement, when all transforms are current, and the milliseconds that it took. */
    readonly onPlaced?: (action: IHumanCaptureAction, milliseconds: number) => void;

    /** Hears what the skin's contact did in a placement. */
    readonly onContact?: Parameters<IHumanCaptureFigure["instance"]["applyPose"]>[1];

    /** Receives limits and unresolved coordinates before a placement can be used. */
    readonly onPoseFaults?: (faults: ReturnType<IHumanCaptureFigure["instance"]["applyPose"]>) => void;
  } = {},
): IHumanCaptureSurveyScene {
  const { instance, root, scene, camera, raster, dispose }: IHumanCaptureFigure = figure;
  if (shots.length === 0) throw new Error("A survey needs a picture.");
  const framing = figure.studio ?? frameSurvey(figure, shots);
  figure.light?.(framing.radius);
  const place: ReturnType<typeof prepareHumanCaptureCamera> = prepareHumanCaptureCamera(camera);
  let shown: IHumanCaptureShot = shots[0]!;
  let placed: IHumanCaptureAction | undefined;
  return {
    frames: shots,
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
      if (placed !== action) {
        placed = undefined;
        const start: number = performance.now();
        const faults: ReturnType<typeof instance.applyPose> = instance.applyPose(action.pose, onContact);
        root.updateMatrixWorld(true);
        if (faults.length !== 0) onPoseFaults?.(faults);
        onPlaced?.(action, performance.now() - start);
        figure.checkPlacement?.(action, faults);
        figure.follow?.();
        placed = action;
      }
      const { centre, distance, overview }: IHumanCaptureFraming = framing.read(region, action.pose);
      place(centre, distance, view, overview);
    },
    dispose,
  };
}

/** A whole-body shot needs the common radius. Only figure shots also need their own scale. */
function frameSurvey(
  figure: IHumanCaptureFigure,
  shots: readonly IHumanCaptureShot[],
): ReturnType<typeof prepareHumanCaptureFraming> {
  const whole = new Set<IAutoMovieRigPose>();
  const figures = new Set<IAutoMovieRigPose>();
  for (const { action, region } of shots) {
    if (region !== "body" && region !== "figure") continue;
    const { pose } = action;
    whole.add(pose);
    if (region === "figure") figures.add(pose);
  }
  return prepareHumanCaptureFraming(figure, [...whole], figures);
}
