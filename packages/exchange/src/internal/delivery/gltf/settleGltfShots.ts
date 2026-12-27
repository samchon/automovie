import type {
  IAutoMovieCompilerFilm,
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";

import { EXPORT_FALLBACKS } from "../admission/EXPORT_FALLBACKS";
import type { IExportCatalog } from "../admission/IExportCatalog";
import { exportError } from "../admission/exportError";
import type { IGltfShotSource } from "./IGltfShotSource";

/**
 * Settle the binding of every segment against its stage, clock and clip. An operand
 * that cannot be used is told and replaced by the nearest one that can, and only a
 * segment without a stage, a binding or a clock is left out.
 *
 * @param segments Segments in the order of their starts. Two of them can overlap.
 * @param catalog Its clips are prolonged where a shot reads past their end.
 */
export function settleGltfShots(
  segments: readonly IAutoMovieExportSource.ISegment[],
  frameRate: IAutoMovieProductionFrameRate,
  errors: IAutoMovieExportError[],
  catalog: IExportCatalog,
): IGltfShotSource[] {
  const film: IAutoMovieCompilerFilm = catalog.compiler.film;
  const clock: IAutoMovieFilmFrameClock = film.clock;
  const { clips, scenes } = catalog;
  const shots: IGltfShotSource[] = [];
  for (const segment of segments) {
    const { binding, start, end } = segment;
    const scene: IAutoMovieSceneDisplay | undefined = scenes.get(segment.scene);
    // The admission has told a missing stage.
    if (!scene) continue;
    if (!binding) {
      tell(
        start,
        "The segment has no evaluated shot. The delivery goes without it.",
        "Bind the evaluated opening of the shot.",
      );
      continue;
    }
    if (!binding.shot.length)
      tell(start, "The shot has no identity.", "Name the shot of this occurrence.", "identity");
    // Only a shot at the beginning of the requested interval may open before it.
    const opens: boolean = Number.isSafeInteger(binding.origin) && binding.origin >= 0 &&
      (binding.origin === start ||
        (start === (shots[0]?.segment.start ?? start) &&
        binding.origin < start));
    if (!opens)
      tell(start, `The shot opens at frame ${binding.origin}, outside its own segment. It is written from frame ${start}.`,
        "Resolve the original stage before trimming.");
    const origin: number = opens ? binding.origin : start;
    // The opening frame names the files of a shot and its records.
    if (
      shots.some(
        ({ segment: other }): boolean => other.binding.origin === origin,
      )
    ) {
      tell(
        start,
        `Another shot opens at frame ${origin} as well. The delivery goes without this one.`,
        "Give each shot an opening frame of its own.",
        "identity",
      );
      continue;
    }
    const camera: string | null = scene.cameras.length === 0
      ? null
      : (binding.camera ?? scene.cameras[0]!.id);
    if (camera !== binding.camera)
      tell(start, camera === null
        ? `The stage has no camera, although the shot names "${binding.camera}".`
        : `The shot names no camera of its stage. "${camera}" is taken.`,
      "Name a camera of the stage, or null for a stage without one.");
    // Detect binary32 conversion overflow of the viewport aspect ratio.
    const ratio: number = Math.fround(binding.aspectRatio);
    const framed: boolean = ratio > 0 && ratio < Infinity;
    if (!framed)
      tell(start, "The camera framing is ambiguous. It is written for 16 to 9.",
        "Supply viewport width divided by height.");
    if (binding.topology !== "constant")
      tell(start, "A changing surface cannot be represented by one editable rig. The meshes of the opening are written for the whole shot.",
        "Select a constant-topology interval.");
    let opening: number | undefined = binding.outputStartSeconds;
    const placed: ReturnType<IAutoMovieFilmFrameClock["seconds"]> =
      clock.seconds(start, frameRate, origin, opening);
    if (
      !placed.success &&
      placed.errors.some(({ path }): boolean => path === "$input.openingSecond")
    ) {
      tell(
        start,
        "The opening second and the opening frame disagree. The shot opens on its frame.",
        "Bind the original untrimmed opening.",
        "interval",
      );
      opening = undefined;
    }
    const begin: number | null = clock.seconds(
      start,
      frameRate,
      origin,
      opening,
    ).value;
    const last: number | null = end - 1 === start
      ? begin
      : clock.seconds(end - 1, frameRate, origin, opening).value;
    if (begin === null || last === null || (end - start > 1 && last <= begin)) {
      tell(
        start,
        "The clock cannot resolve the displayed frames. The delivery goes without the shot.",
        "Use frames whose seconds a binary64 number can tell apart.",
        "interval",
      );
      continue;
    }
    const rate: number = binding.rate ?? 1;
    const sourceStartSeconds: number = binding.sourceStartSeconds ?? 0;
    // Detect overflow of the mapped shot-clock end time.
    const mapped: boolean = rate > 0 && sourceStartSeconds >= 0 &&
      sourceStartSeconds + last * rate < Infinity;
    if (!mapped)
      tell(start, "The source time of the shot runs backwards or out of range. The manifest states the shot's own seconds.",
        "Supply a positive rate and a nonnegative source second.", "interval");
    const clip: IAutoMovieExportSource.IClip | undefined = binding.clip === null
      ? undefined
      : clips.get(binding.clip);
    if (binding.clip !== null && !clip)
      tell(start, `No usable clip has the ID "${binding.clip}". The shot is written at rest.`,
        "Bind a composed clip covering the complete interval.");
    if (clip && last > clip.duration) {
      tell(
        start,
        `The clip "${clip.id}" ends after ${clip.duration} of ${last} seconds. Its last value is held.`,
        "Bind a composed clip covering the complete interval.",
        "interval",
      );
      clips.set(clip.id, film.holdDeliveryClip(clip, last));
    }
    shots.push({
      begin,
      last,
      segment: {
        ...segment,
        binding: {
          ...binding,
          origin,
          camera,
          aspectRatio: framed
            ? binding.aspectRatio
            : EXPORT_FALLBACKS.aspectRatio,
          topology: "constant",
          outputStartSeconds: opening,
          rate: mapped ? rate : 1,
          sourceStartSeconds: mapped ? sourceStartSeconds : 0,
          clip: clip ? clip.id : null,
        },
      },
    });
  }
  return shots;

  function tell(
    frame: number,
    reason: string,
    fix: string,
    kind: IAutoMovieExportError["kind"] = "binding",
  ): void {
    errors.push(
      exportError(
        kind,
        "production.segments",
        frame,
        "A complete occurrence of a shot",
        reason,
        fix,
      ),
    );
  }
}
