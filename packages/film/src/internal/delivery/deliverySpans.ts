import type {
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieFilmFrameClock,
} from "@automovie/interface";

import type { IDeliverySpan } from "./IDeliverySpan";

export function deliverySpans(
  request: IAutoMovieExportRequest,
  generation: IAutoMovieExportSource.IGeneration,
  clock: IAutoMovieFilmFrameClock,
): IDeliverySpan[] | null {
  const clips: Map<string, IAutoMovieExportSource.IClip> = new Map();
  for (const clip of generation.clips) {
    if (!clips.has(clip.id) && clip.duration >= 0) clips.set(clip.id, clip);
    else return null;
  }
  const spans: IDeliverySpan[] = [];
  if (request.type === "production") {
    const edit: IAutoMovieExportSource.IProduction | null = generation.production;
    if (!edit || edit.id !== request.production) return null;
    const range: typeof request.evaluation = request.evaluation;
    const first: number = range.type === "frame" ? range.frame : range.start;
    const limit: number = range.type === "frame" ? range.frame + 1 : range.end;
    if (
      !(Number.isSafeInteger(first) &&
      Number.isSafeInteger(limit) &&
      first >= 0 &&
      first < limit &&
      limit <= edit.frames)
    )
      return null;
    let previous: number = first;
    for (const segment of edit.segments) {
      const a: number = Math.max(first, segment.start);
      const b: number = Math.min(limit, segment.end);
      if (b <= a) continue;
      // A gap is what the provider left out, and it has told it. Two shots of a dissolve
      // share frames, and each keeps all of its own.
      if (a < previous) return null;
      previous = a;
      const shot: IAutoMovieExportSource.IShot | undefined = segment.binding;
      if (!shot || shot.topology !== "constant") return null;
      const clip: IAutoMovieExportSource.IClip | null = shot.clip === null
        ? null
        : (clips.get(shot.clip) ?? null);
      if (shot.clip !== null && !clip) return null;
      // The manifest holds the final encoded frame until the exclusive end.
      const last: number = b - 1;
      if (a !== first && shot.origin !== a) return null;
      const start: number | null = clock.seconds(a, edit.frameRate).value;
      const end: number | null = last === a
        ? start
        : clock.seconds(last, edit.frameRate).value;
      const localStart: number | null = clock.seconds(
        a,
        edit.frameRate,
        shot.origin,
        shot.outputStartSeconds,
      ).value;
      const localEnd: number | null = last === a
        ? localStart
        : clock.seconds(last, edit.frameRate, shot.origin, shot.outputStartSeconds).value;
      if (start === null || end === null || localStart === null || localEnd === null ||
        (last > a && localEnd <= localStart) ||
        (clip && localEnd > clip.duration)) return null;
      const origin: number = shot.sourceStartSeconds ?? 0;
      const rate: number = shot.rate ?? 1;
      // Reject negative origin, non-positive rate, or mapped end-time overflow.
      if (origin >= 0 && rate > 0 && origin + localEnd * rate < Infinity) {
        // Valid mapped shot span.
      } else return null;
      spans.push({
        entryId: String(shot.origin),
        clip,
        output: [start, end],
        source: [origin + localStart * rate, origin + localEnd * rate],
        origin: start,
        localStart,
        localEnd,
        aspect: shot.aspectRatio,
        scene: generation.scenes.find(
          (item): boolean => item.id === segment.scene,
        ),
      });
    }

  } else {
    const id: string = request.type === "model" ? request.model : request.scene;
    if (request.type === "model" ? !generation.models.some((model): boolean => model.id === id) :
      !generation.scenes.some((scene): boolean => scene.id === id)) return null;
    const evaluation: typeof request.evaluation = request.evaluation;
    const optics: Pick<IDeliverySpan, "scene" | "aspect"> = request.type === "model"
      ? {}
      : {
          scene: generation.scenes.find((item): boolean => item.id === id),
          aspect: request.type === "scene" ? request.aspectRatio : undefined,
        };
    if (evaluation.type === "rest") spans.push({
      entryId: id, clip: null, output: [0, 0], source: null, origin: 0, localStart: 0, localEnd: 0,
    });
    else if (evaluation.type === "snapshot") {
      const clip: IAutoMovieExportSource.IClip | undefined = clips.get(
        evaluation.clip,
      );
      const t: number = evaluation.seconds;
      if (!clip || t < 0 || t > clip.duration) return null;
      spans.push({
        ...optics,
        entryId: clip.id,
        clip,
        output: [t, t],
        source: null,
        origin: t,
        localStart: t,
        localEnd: t,
      });
    } else for (const item of evaluation.clips) {
      const clip: IAutoMovieExportSource.IClip | undefined = clips.get(item.id);
      if (
        !clip ||
        item.start < 0 ||
        item.start >= item.end ||
        item.end > clip.duration
      )
        return null;
      spans.push({
        ...optics,
        entryId: item.name ?? item.id,
        clip,
        output: [item.start, item.end],
        source: null,
        origin: item.start,
        localStart: item.start,
        localEnd: item.end,
      });
    }
  }
  return spans.length && new Set(spans.map((item: IDeliverySpan): string => item.entryId)).size === spans.length
    ? spans
    : null;
}
