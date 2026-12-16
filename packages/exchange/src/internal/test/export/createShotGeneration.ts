import type { IAutoMovieExportSource, IAutoMovieModel, IAutoMovieTransform } from "@automovie/interface";

/**
 * Stage one model as placement `prop` in scene `stage` on a five-frame
 * production at 24000/1001 fps, viewed by camera `eye`.
 *
 * Shot `open` occupies output frame 0 and shot `close` frames 1 to 4. Both
 * occurrences keep their original openings when the requested range starts
 * later, so trimming never rebinds a shot clock.
 */
export function createShotGeneration(
  model: IAutoMovieModel,
  clips: readonly IAutoMovieExportSource.IClip[],
  start: number,
  bindings: readonly [Partial<IAutoMovieExportSource.IShot>, Partial<IAutoMovieExportSource.IShot>],
): IAutoMovieExportSource.IGeneration {
  const transform: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
  };
  const segments: IAutoMovieExportSource.ISegment[] = [];
  for (const [index, origin] of [0, 1].entries()) {
    const end: number = origin === 0 ? 1 : 5;
    if (start >= end) continue;
    segments.push({
      start: Math.max(start, origin), end, scene: "stage",
      binding: {
        shot: origin === 0 ? "open" : "close", origin, camera: "eye", aspectRatio: 2,
        topology: "constant", clip: null, ...bindings[index],
      },
    });
  }
  return {
    revision: "rev", captureBytes: 0, basis: "right-handed-y-up", metersPerUnit: 1,
    models: [model], clips, resources: [], outcomes: [], release(): void {},
    production: { id: "film", frames: 5, frameRate: { numerator: 24000, denominator: 1001 }, segments },
    scenes: [{
      id: "stage", name: null, lights: [],
      nodes: [{ id: "prop", model: model.id, transform, motion: null, pose: null }],
      cameras: [{
        id: "eye", transform, fovY: 60, near: 0.1, far: 100,
        depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
      }],
    }],
  };
}
