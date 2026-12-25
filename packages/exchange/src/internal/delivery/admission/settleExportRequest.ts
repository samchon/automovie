import type {
  IAutoMovieExportClips,
  IAutoMovieExportError,
  IAutoMovieExportEvaluation,
  IAutoMovieExportOptions,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieLight,
  IAutoMovieProductionFrameRate,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";

import { EXPORT_FALLBACKS } from "./EXPORT_FALLBACKS";
import type { IExportCatalog } from "./IExportCatalog";
import type { ISettledExport } from "./ISettledExport";
import { exportError } from "./exportError";
import { settleExportClips } from "./settleExportClips";

/**
 * Settle the exact frame coverage or the named second-domain evaluations of a
 * request against its generation. Each operand that the source cannot answer is
 * told and replaced by the nearest one it can. Null if no moment is left to write.
 */
export function settleExportRequest(
  request: IAutoMovieExportRequest,
  generation: IAutoMovieExportSource.IGeneration,
  errors: IAutoMovieExportError[],
  catalog: IExportCatalog,
): ISettledExport | null {
  const production: IAutoMovieExportSource.IProduction | null = generation.production;
  if (request.type === "production") {
    if (production === null) {
      tell(
        "binding",
        "production",
        request.production,
        "The requested production",
        "The generation holds no production clock.",
        "Bind the requested production before capture.",
      );
      return null;
    }
    if (request.production !== production.id)
      tell("binding", "production", request.production, "The requested production",
        `The captured clock belongs to "${production.id}". That one is delivered.`,
        "Bind the requested production before capture.");
    const frameRate: IAutoMovieProductionFrameRate | null = catalog.compiler().film.clock.rate(
      [production.frameRate.numerator, production.frameRate.denominator],
    ).value;
    const { evaluation } = request;
    const start: number = evaluation.type === "frame"
      ? evaluation.frame
      : evaluation.start;
    const limit: number = evaluation.type === "frame"
      ? start + 1
      : evaluation.end;
    const end: number = Math.min(limit, production.frames);
    if (
      frameRate === null ||
      !Number.isSafeInteger(production.frames) ||
      start >= end
    ) {
      tell(
        "interval",
        "evaluation",
        start,
        "A nonempty interval on the exact output clock",
        "The frame range or its rational rate is invalid.",
        "Use integral frames inside the production and a positive rational rate.",
      );
      return null;
    }
    if (limit > end)
      tell("interval", "evaluation", limit, `At most ${end} frames`,
        "The range passes the last frame of the production. It ends there.", "Shorten the range.");
    const segments: IAutoMovieExportSource.ISegment[] = cover(
      production.segments,
      start,
      end,
    );
    if (segments.length === 0) return null;
    const lacking: string[] = request.files === "single"
      ? ["KHR_animation_pointer", "KHR_node_visibility"].filter(
          (name): boolean => !request.target.extensions.includes(name),
        )
      : [];
    if (lacking.length)
      tell("policy", "files", "single", `A recipient with ${lacking.join(" and ")}`,
        "One file shows its shots one at a time by these extensions. Each shot is written to a file of its own.",
        "Select a compatible recipient or a file for each shot.");
    return {
      request: {
        ...request,
        files: lacking.length ? "shots" : request.files,
        production: production.id,
        target: settleTarget(
          new Set(segments.map(({ scene }): string => scene)),
        ),
        evaluation: evaluation.type === "frame"
          ? evaluation
          : {
              type: "range",
              start: segments[0]!.start,
              end: Math.max(...segments.map((segment): number => segment.end)),
            },
      },
      clock: { ...production, frameRate },
      segments,
    };
  }
  if (production !== null)
    tell("binding", "production", production.id, "A subject-local clock",
      "A production clock cannot bind a local evaluation. The subject is written on its own clock.",
      "Supply subject-local evaluations.");
  const evaluation: IAutoMovieExportEvaluation = settleEvaluation(
    request.evaluation,
  );
  if (request.type !== "scene")
    return { request: { ...request, evaluation }, clock: production, segments: [] };
  const stage: IAutoMovieSceneDisplay | undefined = generation.scenes.find(
    ({ id }): boolean => id === request.scene,
  );
  const ratio: number = Math.fround(request.aspectRatio ?? 0);
  // Detect binary32 conversion overflow of the viewport aspect ratio.
  const framed: boolean = !stage?.cameras.length ||
    (ratio > 0 &&
    ratio < Infinity);
  if (!framed)
    tell("binding", "aspectRatio", request.aspectRatio ?? null, "A positive viewport aspect ratio",
      "The camera framing is ambiguous. It is written for 16 to 9.", "Supply viewport width divided by height.");
  return {
    request: {
      ...request,
      evaluation,
      target: settleTarget(new Set([request.scene])),
      aspectRatio: framed ? request.aspectRatio : EXPORT_FALLBACKS.aspectRatio,
    },
    clock: production,
    segments: [],
  };

  /** The segments inside the interval, by their starts. Each keeps what it shares with another. */
  function cover(
    sources: readonly IAutoMovieExportSource.ISegment[],
    start: number,
    end: number,
  ): IAutoMovieExportSource.ISegment[] {
    const segments: IAutoMovieExportSource.ISegment[] = [];
    const usable: IAutoMovieExportSource.ISegment[] = sources.filter(
      (segment): boolean => {
        const sound: boolean = Number.isSafeInteger(segment.start) &&
          Number.isSafeInteger(segment.end) &&
          segment.end > segment.start;
        if (!sound)
          broken(segment.start, "A segment holds no frame. The delivery goes without it.");
        return sound;
      },
    );
    let next: number = start;
    for (const segment of usable.sort((a, b): number => a.start - b.start)) {
      const first: number = Math.max(start, segment.start);
      const last: number = Math.min(end, segment.end);
      if (last <= first) continue;
      if (first > next)
        broken(next, "No segment covers the frames from here to the next one.");
      segments.push({ ...segment, start: first, end: last });
      next = Math.max(next, last);
    }
    if (next < end)
      broken(next, "No segment covers the frames from here to the end.");
    return segments;
  }

  function broken(frame: number, reason: string): void {
    tell(
      "interval",
      "production.segments",
      frame,
      "A segment for every frame",
      reason,
      "Cover the entire requested interval.",
    );
  }

  function settleEvaluation(
    source: IAutoMovieExportEvaluation,
  ): IAutoMovieExportEvaluation {
    if (source.type === "rest") return source;
    const { clips } = catalog;
    settleExportClips(generation.clips, errors, clips);
    if (source.type === "snapshot") {
      const clip: IAutoMovieExportSource.IClip | undefined = bound(source.clip);
      if (clip === undefined) return { type: "rest" };
      if (source.seconds > clip.duration) outside(source.clip, clip.duration);
      return {
        ...source,
        seconds: Math.min(Math.max(0, source.seconds), clip.duration),
      };
    }
    const spans: IAutoMovieExportClips.IClip[] = [];
    const names: Set<string> = new Set();
    for (const span of source.clips) {
      const clip: IAutoMovieExportSource.IClip | undefined = bound(span.id);
      if (clip === undefined) continue;
      if (span.end > clip.duration) outside(span.id, clip.duration);
      const start: number = Math.max(0, span.start);
      const end: number = Math.min(span.end, clip.duration);
      // The request check has told a span that ends before it starts.
      if (start >= end) continue;
      const wanted: string = (span.name ?? span.id) || "clip";
      let name: string = wanted;
      for (let n: number = 2; names.has(name); ++n) name = `${wanted}#${n}`;
      names.add(name);
      spans.push({ id: span.id, name, start, end });
    }
    return spans.length ? { type: "clips", clips: spans } : { type: "rest" };
  }

  function bound(id: string): IAutoMovieExportSource.IClip | undefined {
    const clip: IAutoMovieExportSource.IClip | undefined = catalog.clips.get(
      id,
    );
    if (clip === undefined)
      tell("binding", "evaluation", id, "A bound evaluation",
        "No usable evaluation has this ID. The subject is written without it.", "Bind the clip to this subject.");
    return clip;
  }

  function outside(id: string, duration: number): void {
    tell(
      "interval",
      "evaluation",
      id,
      `Times from 0 to ${duration} seconds`,
      "The request reads past the end of the clip. It ends there.",
      "Choose times within the clip duration.",
    );
  }

  /** A hard cone has no counterpart in glTF, which needs two angles. */
  function settleTarget(
    stages: ReadonlySet<string>,
  ): IAutoMovieExportOptions.ITarget {
    const { target } = request;
    const { spotPenumbra } = target;
    if (spotPenumbra !== undefined && spotPenumbra > 0 && spotPenumbra <= 1)
      return target;
    const spots: boolean = target.extensions.includes("KHR_lights_punctual") &&
      generation.scenes.some(({ id, lights }): boolean =>
        stages.has(id) && lights.some(({ type }: IAutoMovieLight): boolean => type === "spot"));
    if (!spots) return target;
    // The request check has told an unusable fraction.
    if (spotPenumbra === undefined)
      tell("policy", "target.spotPenumbra", null, "A positive transition fraction at most one",
        `The source has a hard cone and the recipient requires two different angles. The edge fades over ${EXPORT_FALLBACKS.spotPenumbra} of the cone.`,
        "Select an explicit transition and allow light approximation.");
    return { ...target, spotPenumbra: EXPORT_FALLBACKS.spotPenumbra };
  }

  function tell(...finding: Parameters<typeof exportError>): void {
    errors.push(exportError(...finding));
  }
}
