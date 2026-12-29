import type {
  IAutoMovieConstraintError,
  IAutoMovieFilmSound,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieSoundPlace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareProductionSoundSampler } from "./prepareProductionSoundSampler";
import { resolveSoundSource } from "./resolveSoundSource";

/** Create a null-prototype dictionary safe for arbitrary raw string IDs like `"__proto__"` or `"toString"`. */
function _createSafeRecord<T>(): Record<string, T> {
  return Object.create(null) as Record<string, T>;
}

/** Define an own enumerable property on a dictionary without triggering prototype setters for `"__proto__"`. */
function _setSafeRecord<T>(
  record: Record<string, T>,
  key: string,
  value: T,
): void {
  Object.defineProperty(record, key, {
    value,
    enumerable: true,
    configurable: true,
    writable: true,
  });
}

/** Own-property lookup safe against `Object.prototype` keys (`"toString"`, `"constructor"`, etc.) after `JSON.parse`. */
function _getSafeRecord<T>(
  record: Readonly<Record<string, T>> | undefined,
  key: string,
): T | undefined {
  if (record === undefined) return undefined;
  return Object.prototype.hasOwnProperty.call(record, key)
    ? record[key]
    : undefined;
}

function sampleKeyPositionAt(
  keys: readonly IAutoMovieSoundPlace.IKey[],
  frame: number,
): IAutoMovieVector3 {
  let beforeIdx: number = -1;
  for (let i: number = 0; i < keys.length; ++i) {
    if (keys[i]!.frame <= frame) beforeIdx = i;
    else break;
  }
  if (beforeIdx < 0) return { ...keys[0]!.position };
  const before: IAutoMovieSoundPlace.IKey = keys[beforeIdx]!;
  const after: IAutoMovieSoundPlace.IKey | undefined = keys[beforeIdx + 1];
  if (before.frame === frame || after === undefined || after.cut) {
    return { ...before.position };
  }
  const span: number = after.frame - before.frame;
  const offset: number = frame - before.frame;
  if (span <= 0) return { ...before.position };
  return {
    x: before.position.x + ((after.position.x - before.position.x) * offset) / span,
    y: before.position.y + ((after.position.y - before.position.y) * offset) / span,
    z: before.position.z + ((after.position.z - before.position.z) * offset) / span,
  };
}

/**
 * Clip a pre-resolved sound source trajectory and its room spans to an exact
 * half-open film-frame interval `[startFrame, endFrame)`.
 *
 * Keeps serialized dialogue trajectories (pre-sampled before WAV decoding)
 * bit-consistent with live production sampling over the decoded speech span.
 */
function _clipResolvedSoundSource(
  resolved: IAutoMovieMixFilmSound.IResolvedSource,
  startFrame: number,
  endFrame: number,
  explicitRoom?: string,
): IAutoMovieMixFilmSound.IResolvedSource {
  if (endFrame <= startFrame) {
    return {
      ...(resolved.warnings !== undefined && resolved.warnings.length > 0
        ? { warnings: resolved.warnings }
        : {}),
    };
  }
  const lastFrame: number = endFrame - 1;
  let clippedPlace: IAutoMovieSoundPlace | undefined;
  if (resolved.place !== undefined && resolved.place.keys.length > 0) {
    const keys = resolved.place.keys;
    const firstKeyFrame: number = keys[0]!.frame;
    const lastKeyFrame: number = keys[keys.length - 1]!.frame;
    // Never extrapolate outside the observed valid range `[firstKeyFrame, lastKeyFrame]`.
    if (firstKeyFrame <= lastFrame && lastKeyFrame >= startFrame) {
      const outKeys: IAutoMovieSoundPlace.IKey[] = [];
      for (const k of keys) {
        if (k.frame < startFrame || k.frame > lastFrame) continue;
        outKeys.push({
          frame: k.frame,
          position: { ...k.position },
          ...(k.cut && k.frame > startFrame ? { cut: true } : {}),
        });
      }
      if (
        firstKeyFrame <= startFrame &&
        (outKeys.length === 0 || outKeys[0]!.frame > startFrame)
      ) {
        outKeys.unshift({
          frame: startFrame,
          position: sampleKeyPositionAt(keys, startFrame),
        });
      }
      if (
        lastFrame > startFrame &&
        lastKeyFrame >= lastFrame &&
        (outKeys.length === 0 || outKeys[outKeys.length - 1]!.frame < lastFrame)
      ) {
        outKeys.push({
          frame: lastFrame,
          position: sampleKeyPositionAt(keys, lastFrame),
        });
      }
      if (outKeys.length > 0) {
        clippedPlace = {
          keys: outKeys as [
            IAutoMovieSoundPlace.IKey,
            ...IAutoMovieSoundPlace.IKey[],
          ],
          ...(resolved.place.referenceMeters === undefined
            ? {}
            : { referenceMeters: resolved.place.referenceMeters }),
        };
      }
    }
  }

  let clippedSpans: IAutoMovieMixFilmSound.ISourceRoomSpan[] | undefined;
  let derivedRoom: string | undefined = explicitRoom;
  if (explicitRoom !== undefined) {
    clippedSpans = [{ startFrame, endFrame, room: explicitRoom }];
  } else if (resolved.roomSpans !== undefined && resolved.roomSpans.length > 0) {
    const spans: IAutoMovieMixFilmSound.ISourceRoomSpan[] = [];
    for (const span of resolved.roomSpans) {
      const a: number = Math.max(startFrame, span.startFrame);
      const b: number = Math.min(endFrame, span.endFrame);
      if (b <= a) continue;
      if (derivedRoom === undefined && span.room !== undefined) {
        derivedRoom = span.room;
      }
      const prev = spans[spans.length - 1];
      if (prev !== undefined && prev.room === span.room) {
        spans[spans.length - 1] = {
          startFrame: prev.startFrame,
          endFrame: b,
          ...(prev.room === undefined ? {} : { room: prev.room }),
        };
      } else {
        spans.push({
          startFrame: a,
          endFrame: b,
          ...(span.room === undefined ? {} : { room: span.room }),
        });
      }
    }
    if (spans.length > 0) clippedSpans = spans;
  } else {
    derivedRoom = resolved.room;
  }

  return {
    ...(clippedPlace === undefined ? {} : { place: clippedPlace }),
    ...(derivedRoom === undefined ? {} : { room: derivedRoom }),
    ...(clippedSpans === undefined ? {} : { roomSpans: clippedSpans }),
    ...(resolved.warnings !== undefined && resolved.warnings.length > 0
      ? { warnings: resolved.warnings }
      : {}),
  };
}

/** Convert an internal `resolveSoundSource` result into a plain JSON-serializable record. */
function _toSerializableResolvedSource(
  resolved: resolveSoundSource.IResolved,
): IAutoMovieMixFilmSound.IResolvedSource {
  const roomSpans: IAutoMovieMixFilmSound.ISourceRoomSpan[] =
    resolved.roomSpans.map(
      (span): IAutoMovieMixFilmSound.ISourceRoomSpan => ({
        startFrame: span.startFrame,
        endFrame: span.endFrame,
        ...(span.room === undefined ? {} : { room: span.room }),
      }),
    );
  const warnings: readonly IAutoMovieConstraintError[] = resolved.warnings;
  return {
    ...(resolved.place === undefined ? {} : { place: resolved.place }),
    ...(resolved.room === undefined ? {} : { room: resolved.room }),
    ...(roomSpans.length === 0 ? {} : { roomSpans }),
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}

/**
 * Pre-resolve JSON-serializable spatial trajectories, room spans, and findings
 * for every item in a film's sound list that declares a `source` without an
 * explicit `place` (#8847 / #9001).
 *
 * Returns `undefined` immediately with ZERO production reads when no cue,
 * dialogue line, or room-tone bed requires source resolution.
 */
export function prepareFilmSoundSources(
  props: prepareFilmSoundSources.IProps,
): IAutoMovieMixFilmSound.ISourcePreparation | undefined {
  const { sound, production, frameRate, totalFrames } = props;
  const hasCueSource: boolean = sound.cues.some(
    (cue): boolean => cue.place === undefined && cue.source !== undefined,
  );
  const hasLineSource: boolean = sound.lines.some(
    (line): boolean => line.place === undefined && line.source !== undefined,
  );
  const hasBedSource: boolean =
    sound.roomTone?.some((bed): boolean => bed.source !== undefined) ?? false;
  if (!hasCueSource && !hasLineSource && !hasBedSource) {
    return undefined;
  }

  const sampler: resolveSoundSource.ISampler = prepareProductionSoundSampler({
    production,
    frameRate,
    speakers: sound.speakers,
    rooms: sound.rooms,
  });

  const cues: Record<string, IAutoMovieMixFilmSound.IResolvedSource> =
    _createSafeRecord();
  let cueCount: number = 0;
  if (hasCueSource) {
    const seenCues: Set<string> = new Set();
    for (let index: number = 0; index < sound.cues.length; ++index) {
      const cue = sound.cues[index]!;
      if (seenCues.has(cue.id)) continue;
      seenCues.add(cue.id);
      if (cue.place !== undefined || cue.source === undefined) continue;
      const resolved = resolveSoundSource({
        path: `$input.plan.cues[${index}]`,
        startFrame: cue.startFrame,
        endFrame: cue.startFrame + cue.durationFrames,
        explicitPlace: cue.place,
        explicitRoom: cue.room,
        source: cue.source,
        sampler,
      });
      _setSafeRecord(cues, cue.id, _toSerializableResolvedSource(resolved));
      ++cueCount;
    }
  }

  const lines: Record<string, IAutoMovieMixFilmSound.IResolvedSource> =
    _createSafeRecord();
  let lineCount: number = 0;
  if (hasLineSource) {
    const seenLines: Set<string> = new Set();
    for (let index: number = 0; index < sound.lines.length; ++index) {
      const line = sound.lines[index]!;
      if (seenLines.has(line.id)) continue;
      seenLines.add(line.id);
      if (line.place !== undefined || line.source === undefined) continue;
      const startFrame: number = Math.max(0, line.startFrame);
      const endFrame: number = Math.max(startFrame, totalFrames);
      const resolved = resolveSoundSource({
        path: `$input.plan.dialogue[${index}]`,
        startFrame,
        endFrame,
        explicitPlace: line.place,
        explicitRoom: line.room,
        source: line.source,
        sampler,
      });
      _setSafeRecord(lines, line.id, _toSerializableResolvedSource(resolved));
      ++lineCount;
    }
  }

  const roomTone: Record<string, IAutoMovieMixFilmSound.IResolvedSource> =
    _createSafeRecord();
  let bedCount: number = 0;
  if (hasBedSource && sound.roomTone !== undefined) {
    const seenBeds: Set<string> = new Set();
    for (let index: number = 0; index < sound.roomTone.length; ++index) {
      const bed = sound.roomTone[index]!;
      if (seenBeds.has(bed.id)) continue;
      seenBeds.add(bed.id);
      if (bed.source === undefined) continue;
      const startFrame: number = Math.max(0, bed.startFrame);
      const endFrame: number = Math.min(totalFrames, bed.endFrame);
      if (startFrame >= endFrame) continue;
      const resolved = resolveSoundSource({
        path: `$input.plan.roomTone[${index}]`,
        startFrame,
        endFrame,
        source: bed.source,
        sampler,
      });
      _setSafeRecord(roomTone, bed.id, _toSerializableResolvedSource(resolved));
      ++bedCount;
    }
  }

  if (cueCount === 0 && lineCount === 0 && bedCount === 0) {
    return undefined;
  }
  return {
    ...(cueCount === 0 ? {} : { cues }),
    ...(lineCount === 0 ? {} : { lines }),
    ...(bedCount === 0 ? {} : { roomTone }),
  };
}

export namespace prepareFilmSoundSources {
  export interface IProps {
    readonly sound: IAutoMovieFilmSound;
    readonly production: IAutoMovieProductionReader;
    readonly frameRate: IAutoMovieProductionFrameRate;
    readonly totalFrames: number;
  }

  export const createSafeRecord = _createSafeRecord;
  export const setSafeRecord = _setSafeRecord;
  export const getSafeRecord = _getSafeRecord;
  export const clipResolvedSoundSource = _clipResolvedSoundSource;
  export const toSerializableResolvedSource = _toSerializableResolvedSource;
}
