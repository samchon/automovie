import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import type { IEdit } from "./IEdit";
import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";
import { activeLayers } from "./activeLayers";
import { addTime } from "./addTime";
import { displayTime } from "./displayTime";
import { editMetadata } from "./editMetadata";
import { orderTime } from "./orderTime";
import { pictureIdentity } from "./pictureIdentity";
import { scaleTime } from "./scaleTime";

/**
 * Affine clock parameters precomputed once per span so each frame maps
 * production ratio `t` to `shotSecond` and `filmSecond` by cross-products
 * without per-frame BigInt GCD reductions.
 */
interface ISpanAffine {
  readonly baseLocalN: bigint;
  readonly baseLocalD: bigint;
  readonly baseFilmN: bigint;
  readonly baseFilmD: bigint;
  readonly speedN: bigint;
  readonly speedD: bigint;
}

function prepareSpanAffine(span: ISpan): ISpanAffine {
  const baseLocal: IRatio = addTime(
    span.offset,
    scaleTime({ n: -span.start.n, d: span.start.d }, span.speed),
  );
  const baseFilm: IRatio = addTime(span.origin, baseLocal);
  return {
    baseLocalN: baseLocal.n,
    baseLocalD: baseLocal.d,
    baseFilmN: baseFilm.n,
    baseFilmD: baseFilm.d,
    speedN: span.speed.n,
    speedD: span.speed.d,
  };
}

function evalAffineDisplay(
  baseN: bigint,
  baseD: bigint,
  speedN: bigint,
  speedD: bigint,
  t: IRatio,
): number {
  const td: bigint = t.d * speedD;
  return displayTime({
    n: baseN * td + t.n * speedN * baseD,
    d: baseD * td,
  });
}

export function scheduleEdit(
  edit: IEdit,
): ReturnType<IAutoMovieCompilerFilm["schedule"]> {
  if (edit.count > 0xffffffff)
    return { success: false, value: null, errors: [filmFinding(
      "film.schedule", "clock", ["frames"], edit.count, "An addressable array of frames",
      "The encoded schedule exceeds the maximum array length.", "Request a shorter edit.",
    )] };
  const { numerator, denominator } = edit.display.rate;
  const rateN: bigint = BigInt(numerator);
  const rateD: bigint = BigInt(denominator);
  const hasLayers: boolean = edit.layers.length > 0;
  const spanAffines: Map<ISpan, ISpanAffine> = new Map();
  for (const span of edit.spans)
    if (span.entry.play) spanAffines.set(span, prepareSpanAffine(span));
  if (hasLayers)
    for (const span of edit.layers)
      if (span.entry.play) spanAffines.set(span, prepareSpanAffine(span));

  const frames: IAutoMovieCompilerFilm.IFrame[] = [];
  const deliveredCut: IAutoMovieCompilerFilm.ICutEntry[] = [];
  let firstLive: number = 0;
  let spanCursor: number = 0;
  function close(end: number): void {
    const span: ISpan = edit.spans[deliveredCut.length]!;
    deliveredCut.push({
      ...structuredClone(span.entry),
      liveFrames: [firstLive, end],
    });
    firstLive = end;
  }
  const spanCount: number = edit.spans.length;
  for (let index: number = 0; index < edit.count; ++index) {
    const t: IRatio = edit.boundaries.get(index) ?? {
      n: BigInt(index) * rateD,
      d: rateN,
    };
    while (
      deliveredCut.length < spanCount &&
      orderTime(t, edit.spans[deliveredCut.length]!.end) >= 0n
    )
      close(index);
    // Advance monotonic span cursor instead of binary-searching every frame.
    while (
      spanCursor < spanCount &&
      orderTime(t, edit.spans[spanCursor]!.activeEnd) >= 0n
    )
      ++spanCursor;
    // Plain frame direct path: one active span and no layers skips blend lists
    // and pictureIdentity completely while preserving exact output fields.
    if (
      !hasLayers &&
      spanCursor < spanCount &&
      orderTime(t, edit.spans[spanCursor]!.activeStart) >= 0n &&
      (spanCursor + 1 >= spanCount ||
        orderTime(t, edit.spans[spanCursor + 1]!.activeStart) < 0n)
    ) {
      const span: ISpan = edit.spans[spanCursor]!;
      const entryId: string = span.entry.entryId;
      const play = span.entry.play;
      if (play) {
        const affine: ISpanAffine = spanAffines.get(span)!;
        frames.push({
          index,
          productionSecond: displayTime(t),
          sources: [
            {
              entryId,
              shotId: play.shotId,
              shotSecond: evalAffineDisplay(
                affine.baseLocalN,
                affine.baseLocalD,
                affine.speedN,
                affine.speedD,
                t,
              ),
              filmSecond: evalAffineDisplay(
                affine.baseFilmN,
                affine.baseFilmD,
                affine.speedN,
                affine.speedD,
                t,
              ),
            },
          ],
          live: entryId,
          shown: entryId,
          transition: null,
          entries: [entryId],
        });
      } else {
        frames.push({
          index,
          productionSecond: displayTime(t),
          sources: [],
          live: null,
          shown: null,
          transition: null,
          entries: [entryId],
        });
      }
      continue;
    }
    const plays: ISpan[] = [];
    for (
      let s: number = spanCursor;
      s < spanCount && orderTime(t, edit.spans[s]!.activeStart) >= 0n;
      ++s
    )
      plays.push(edit.spans[s]!);
    const layers: ILayerSpan[] = !hasLayers
      ? []
      : activeLayers(edit, t, false);
    const entries: [string, ...string[]] = [
      (plays[0] ?? layers[0])!.entry.entryId,
    ];
    for (let i: number = 1; i < plays.length; ++i)
      entries.push(plays[i]!.entry.entryId);
    for (let i: number = plays.length === 0 ? 1 : 0; i < layers.length; ++i)
      entries.push(layers[i]!.entry.entryId);
    const sources: IAutoMovieCompilerFilm.ISource[] = [];
    for (const span of plays) {
      if (!span.entry.play) continue;
      const affine: ISpanAffine = spanAffines.get(span)!;
      sources.push({
        entryId: span.entry.entryId,
        shotId: span.entry.play.shotId,
        shotSecond: evalAffineDisplay(
          affine.baseLocalN,
          affine.baseLocalD,
          affine.speedN,
          affine.speedD,
          t,
        ),
        filmSecond: evalAffineDisplay(
          affine.baseFilmN,
          affine.baseFilmD,
          affine.speedN,
          affine.speedD,
          t,
        ),
      });
    }
    for (const span of layers) {
      if (!span.entry.play) continue;
      const affine: ISpanAffine = spanAffines.get(span)!;
      sources.push({
        entryId: span.entry.entryId,
        shotId: span.entry.play.shotId,
        shotSecond: evalAffineDisplay(
          affine.baseLocalN,
          affine.baseLocalD,
          affine.speedN,
          affine.speedD,
          t,
        ),
        filmSecond: evalAffineDisplay(
          affine.baseFilmN,
          affine.baseFilmD,
          affine.speedN,
          affine.speedD,
          t,
        ),
      });
    }
    const { live, shown, transition, weights } = pictureIdentity(
      plays,
      t,
      false,
      layers,
    );
    frames.push({
      index,
      productionSecond: displayTime(t),
      sources,
      live,
      shown,
      transition,
      entries,
      ...(plays.length > 2 || layers.length ? { weights } : {}),
    });
  }
  while (deliveredCut.length < spanCount) close(edit.count);
  return {
    success: true,
    value: {
      rate: { numerator, denominator },
      frames,
      deliveredCut,
      terminal: edit.display.duration,
      ...editMetadata(edit),
    },
  };
}
