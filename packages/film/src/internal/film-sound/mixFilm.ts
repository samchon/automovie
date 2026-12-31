import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryPicture,
  AutoMovieGeometryRandom,
  AutoMovieGeometryTextDigest,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieFilmSound,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundPlan,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { ProductionReader } from "../reader/ProductionReader";
import { masterMixedSound } from "../sound-limiting/masterMixedSound";
import { prepareFilmSoundSources } from "../sound-planning/prepareFilmSoundSources";
import { prepareProductionSoundSampler } from "../sound-planning/prepareProductionSoundSampler";
import { resolveSoundSource } from "../sound-planning/resolveSoundSource";
import { mixProductionSound } from "../sound-rendering/mixProductionSound";
import { FILM_SOUND_RATE } from "./FILM_SOUND_RATE";
import type { IFilmRecordings } from "./IFilmRecordings";
import type { IMixFilmProps } from "./IMixFilmProps";
import type { IMixedFilm } from "./IMixedFilm";
import { filmSoundFinding } from "./filmSoundFinding";
import { listSingleCues } from "./listSingleCues";
import { placeFilmDialogue } from "./placeFilmDialogue";
import { readFilmSoundEvents } from "./readFilmSoundEvents";

/**
 * Plan, mix and master a film's sound list from its decoded recordings.
 *
 * What was found of the sound events, repeated cues, lines, recordings of cues and events,
 * mix and master is told in this order. The plan's fingerprint follows from the sound list,
 * the events and the digests of all recordings, and the seed of each cue from the
 * fingerprint and its id.
 */
export function mixFilm(
  props: IMixFilmProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieResult<
  IMixedFilm,
  IAutoMovieVideoEncodingError | IAutoMovieConstraintError
> {
  const { sound, eventPreparation: prepared, recordings }: IMixFilmProps = props;
  const events: IAutoMovieMixFilmSound.IEvents | undefined = readFilmSoundEvents(
    props,
  );
  const errors: (IAutoMovieConstraintError | IAutoMovieVideoEncodingError)[] = [];
  const warnings: (IAutoMovieConstraintError | IAutoMovieVideoEncodingError)[] = [];
  function take<Part>(
    result: IAutoMovieResult<Part, IAutoMovieConstraintError | IAutoMovieVideoEncodingError, Part | null>,
  ): Part | null {
    if (!result.success) errors.push(...result.errors);
    warnings.push(...(result.warnings ?? []));
    return result.value;
  }
  if (prepared !== undefined) take(prepared);

  const single: ReturnType<typeof listSingleCues> = listSingleCues(sound.cues);
  const heardAt: ReadonlySet<number> = new Set(
    single.map(({ index }): number => index),
  );
  for (const [index, cue] of sound.cues.entries())
    if (!heardAt.has(index))
      errors.push(filmSoundFinding(
        `$input.sound.cues[${index}].id`,
        cue.id,
        "A unique film sound cue ID.",
        `Film sound declares cue id "${cue.id}" more than once.`,
        "Assign a distinct cue ID before rendering.",
      ));

  const clock: Pick<
    IAutoMovieProductionSoundPlan,
    "fps" | "frameRate" | "sampleRate"
  > = {
    fps: props.frameRate.numerator / props.frameRate.denominator,
    frameRate: props.frameRate,
    sampleRate: FILM_SOUND_RATE,
  };
  const placed: ReturnType<typeof placeFilmDialogue> = placeFilmDialogue(
    props,
    clock,
    recordings.lines,
  );
  take(placed);
  const lines: IAutoMovieMixFilmSound.ILine[] = placed.value;

  const assets: Map<string, Float32Array> = new Map();
  const digests: Record<string, string> =
    prepareFilmSoundSources.createSafeRecord();
  const listedAssets: Map<string, string> = new Map();
  for (const { cue, index } of single)
    if (!listedAssets.has(cue.asset))
      listedAssets.set(cue.asset, `$input.sound.cues[${index}].asset`);
  for (const [index, event] of (events?.events ?? []).entries())
    if (
      event.sound?.source?.type === "recording" &&
      !listedAssets.has(event.sound.source.asset)
    )
      listedAssets.set(
        event.sound.source.asset,
        `$input.events.events[${index}].sound.source.asset`,
      );
  for (const [asset, path] of listedAssets) {
    const read: ReturnType<typeof recordings.assets.get> = recordings.assets.get(asset);
    if (read === undefined) {
      errors.push(filmSoundFinding(
        path,
        asset,
        "The recording of each asset that `listRecordings` names.",
        `Film sound has no recording of "${asset}", so what plays it is silent.`,
        "Read every listed asset and give it by its name.",
      ));
      continue;
    }
    const recording: IFilmRecordings.IAsset | null = take(read);
    if (recording === null) continue;
    prepareFilmSoundSources.setSafeRecord(digests, asset, recording.digest);
    if (recording.samples !== null) assets.set(asset, recording.samples);
  }

  const activeCues = single.filter(({ cue }): boolean => assets.has(cue.asset));
  const needsSourceResolution: boolean =
    activeCues.some(
      ({ cue }): boolean => cue.place === undefined && cue.source !== undefined,
    ) ||
    lines.some(
      ({ line }): boolean =>
        line.place === undefined && line.source !== undefined,
    ) ||
    (sound.roomTone?.some((bed): boolean => bed.source !== undefined) ?? false);

  let effectiveSources: IAutoMovieMixFilmSound.ISourcePreparation | undefined;
  let trajectoryFingerprintInput:
    | {
        readonly cues?: Readonly<
          Record<
            string,
            Pick<
              IAutoMovieMixFilmSound.IResolvedSource,
              "place" | "room" | "roomSpans"
            >
          >
        >;
        readonly lines?: Readonly<
          Record<
            string,
            Pick<
              IAutoMovieMixFilmSound.IResolvedSource,
              "place" | "room" | "roomSpans"
            >
          >
        >;
        readonly roomTone?: Readonly<
          Record<
            string,
            Pick<
              IAutoMovieMixFilmSound.IResolvedSource,
              "place" | "room" | "roomSpans"
            >
          >
        >;
      }
    | undefined;

  if (
    needsSourceResolution &&
    (props.production !== undefined || props.sourcePreparation !== undefined)
  ) {
    const liveSampler: resolveSoundSource.ISampler | undefined =
      props.production !== undefined
        ? prepareProductionSoundSampler({
            production: props.production,
            frameRate: props.frameRate,
            speakers: sound.speakers,
            rooms: sound.rooms,
          })
        : undefined;
    const prepared = props.sourcePreparation;
    const originalLineIndex: Map<string, number> = new Map();
    for (let idx: number = 0; idx < sound.lines.length; ++idx) {
      const id: string = sound.lines[idx]!.id;
      if (!originalLineIndex.has(id)) originalLineIndex.set(id, idx);
    }

    const resolvedCues: Record<string, IAutoMovieMixFilmSound.IResolvedSource> =
      prepareFilmSoundSources.createSafeRecord();
    const fpCues: Record<
      string,
      Pick<IAutoMovieMixFilmSound.IResolvedSource, "place" | "room" | "roomSpans">
    > = prepareFilmSoundSources.createSafeRecord();
    let cueCount: number = 0;
    for (const { cue, index: originalCueIndex } of activeCues) {
      if (cue.place !== undefined || cue.source === undefined) continue;
      let entry: IAutoMovieMixFilmSound.IResolvedSource | undefined;
      if (liveSampler !== undefined) {
        entry = prepareFilmSoundSources.toSerializableResolvedSource(
          resolveSoundSource({
            path: `$input.plan.cues[${originalCueIndex}]`,
            startFrame: cue.startFrame,
            endFrame: cue.startFrame + cue.durationFrames,
            explicitPlace: cue.place,
            explicitRoom: cue.room,
            source: cue.source,
            sampler: liveSampler,
          }),
        );
      } else {
        const preCue = prepareFilmSoundSources.getSafeRecord(
          prepared?.cues,
          cue.id,
        );
        if (preCue !== undefined) {
          entry = prepareFilmSoundSources.clipResolvedSoundSource(
            preCue,
            cue.startFrame,
            cue.startFrame + cue.durationFrames,
            cue.room,
          );
        }
      }
      if (entry !== undefined) {
        prepareFilmSoundSources.setSafeRecord(resolvedCues, cue.id, entry);
        prepareFilmSoundSources.setSafeRecord(fpCues, cue.id, {
          ...(entry.place === undefined ? {} : { place: entry.place }),
          ...(entry.room === undefined ? {} : { room: entry.room }),
          ...(entry.roomSpans === undefined ? {} : { roomSpans: entry.roomSpans }),
        });
        ++cueCount;
      }
    }

    const resolvedLines: Record<string, IAutoMovieMixFilmSound.IResolvedSource> =
      prepareFilmSoundSources.createSafeRecord();
    const fpLines: Record<
      string,
      Pick<IAutoMovieMixFilmSound.IResolvedSource, "place" | "room" | "roomSpans">
    > = prepareFilmSoundSources.createSafeRecord();
    let lineCount: number = 0;
    for (let i: number = 0; i < lines.length; ++i) {
      const { line } = lines[i]!;
      if (line.place !== undefined || line.source === undefined) continue;
      const origLineIdx: number = originalLineIndex.get(line.id) ?? i;
      let entry: IAutoMovieMixFilmSound.IResolvedSource | undefined;
      if (liveSampler !== undefined) {
        entry = prepareFilmSoundSources.toSerializableResolvedSource(
          resolveSoundSource({
            path: `$input.plan.dialogue[${origLineIdx}]`,
            startFrame: line.startFrame,
            endFrame: line.endFrame,
            explicitPlace: line.place,
            explicitRoom: line.room,
            source: line.source,
            sampler: liveSampler,
          }),
        );
      } else {
        const preLine = prepareFilmSoundSources.getSafeRecord(
          prepared?.lines,
          line.id,
        );
        if (preLine !== undefined) {
          entry = prepareFilmSoundSources.clipResolvedSoundSource(
            preLine,
            line.startFrame,
            line.endFrame,
            line.room,
          );
        }
      }
      if (entry !== undefined) {
        prepareFilmSoundSources.setSafeRecord(resolvedLines, line.id, entry);
        prepareFilmSoundSources.setSafeRecord(fpLines, line.id, {
          ...(entry.place === undefined ? {} : { place: entry.place }),
          ...(entry.room === undefined ? {} : { room: entry.room }),
          ...(entry.roomSpans === undefined ? {} : { roomSpans: entry.roomSpans }),
        });
        ++lineCount;
      }
    }

    const resolvedBeds: Record<string, IAutoMovieMixFilmSound.IResolvedSource> =
      prepareFilmSoundSources.createSafeRecord();
    const fpBeds: Record<
      string,
      Pick<IAutoMovieMixFilmSound.IResolvedSource, "place" | "room" | "roomSpans">
    > = prepareFilmSoundSources.createSafeRecord();
    let bedCount: number = 0;
    if (sound.roomTone !== undefined) {
      const seenBeds: Set<string> = new Set();
      for (let i: number = 0; i < sound.roomTone.length; ++i) {
        const bed = sound.roomTone[i]!;
        if (seenBeds.has(bed.id)) continue;
        seenBeds.add(bed.id);
        if (bed.source === undefined) continue;
        const startFrame: number = Math.max(0, bed.startFrame);
        const endFrame: number = Math.min(props.totalFrames, bed.endFrame);
        if (startFrame >= endFrame) continue;
        let entry: IAutoMovieMixFilmSound.IResolvedSource | undefined;
        if (liveSampler !== undefined) {
          entry = prepareFilmSoundSources.toSerializableResolvedSource(
            resolveSoundSource({
              path: `$input.plan.roomTone[${i}]`,
              startFrame,
              endFrame,
              source: bed.source,
              sampler: liveSampler,
            }),
          );
        } else {
          const preBed = prepareFilmSoundSources.getSafeRecord(
            prepared?.roomTone,
            bed.id,
          );
          if (preBed !== undefined) {
            entry = prepareFilmSoundSources.clipResolvedSoundSource(
              preBed,
              startFrame,
              endFrame,
            );
          }
        }
        if (entry !== undefined) {
          prepareFilmSoundSources.setSafeRecord(resolvedBeds, bed.id, entry);
          prepareFilmSoundSources.setSafeRecord(fpBeds, bed.id, {
            ...(entry.place === undefined ? {} : { place: entry.place }),
            ...(entry.room === undefined ? {} : { room: entry.room }),
            ...(entry.roomSpans === undefined
              ? {}
              : { roomSpans: entry.roomSpans }),
          });
          ++bedCount;
        }
      }
    }

    if (cueCount > 0 || lineCount > 0 || bedCount > 0) {
      effectiveSources = {
        ...(cueCount === 0 ? {} : { cues: resolvedCues }),
        ...(lineCount === 0 ? {} : { lines: resolvedLines }),
        ...(bedCount === 0 ? {} : { roomTone: resolvedBeds }),
      };
      trajectoryFingerprintInput = {
        ...(cueCount === 0 ? {} : { cues: fpCues }),
        ...(lineCount === 0 ? {} : { lines: fpLines }),
        ...(bedCount === 0 ? {} : { roomTone: fpBeds }),
      };
    }
  }

  const fingerprint: string = AutoMovieGeometryTextDigest.sha256(
    AutoMovieGeometryCanonicalJson.canonicalize({
      sound,
      lines: lines.map(({ receipt }): string => receipt.pcmDigest),
      assets: digests,
      ...(events === undefined ? {} : { events }),
      ...(trajectoryFingerprintInput === undefined
        ? {}
        : { sourceTrajectories: trajectoryFingerprintInput }),
    }),
  );
  const plan: IAutoMovieProductionSoundPlan = {
    version: 1,
    inputFingerprint: fingerprint,
    ...clock,
    totalFrames: props.totalFrames,
    channels: sound.layout?.speakers.length ?? 2,
    ...(sound.layout === undefined ? {} : { layout: structuredClone(sound.layout) }),
    ...(events?.propagationProfile === undefined
      ? {}
      : { propagationProfile: events.propagationProfile }),
    ...(sound.scoreDucking === undefined
      ? {}
      : { scoreDucking: { ...sound.scoreDucking } }),
    ...(sound.rooms === undefined ? {} : { rooms: structuredClone(sound.rooms) }),
    events: (events?.events ?? []).filter(({ sound: own }): boolean =>
      own?.source?.type !== "recording" || assets.has(own.source.asset)),
    cues: activeCues.map(
      ({ cue }): IAutoMovieProductionSoundPlan["cues"][number] => ({
        ...cue,
        seed: Number.parseInt(
          AutoMovieGeometryRandom.hashFnv1a64(
            AutoMovieGeometryPicture.utf8Bytes(`${fingerprint}|cue|${cue.id}`),
          ).slice(8),
          16,
        ),
      }),
    ),
    dialogue: lines.map(
      ({ line }): IAutoMovieProductionSoundPlan["dialogue"][number] => line,
    ),
    ...(sound.roomTone === undefined
      ? {}
      : {
          roomTone: sound.roomTone.map(
            (
              bed: NonNullable<IAutoMovieFilmSound["roomTone"]>[number],
            ): NonNullable<IAutoMovieFilmSound["roomTone"]>[number] => ({
              ...bed,
            }),
          ),
        }),
  };

  // The mix levels each line to the dialogue target. The master stage then
  // meets the integrated target under the true-peak ceiling without analyzing
  // the intermediate mix twice.
  const observer = work ?? ProductionReader.soundWork(props.production);
  let master: ReturnType<typeof masterMixedSound>;
  let releaseMix: (() => void) | undefined;
  try {
    const mix: ReturnType<typeof mixProductionSound> = mixProductionSound(
      {
        plan,
        dialogue: new Map(
          lines.map(({ line, samples }): [string, Float32Array] => [line.id, samples]),
        ),
        assets,
        ...(props.loudness === undefined ? {} : { loudness: props.loudness }),
      },
      undefined,
      undefined,
      effectiveSources,
      observer,
      observer && ((bytes): void => {
        releaseMix = observer.reserve(bytes);
      }),
    );
    take(mix);
    master = masterMixedSound(
      plan,
      mix.value.pcm,
      mix.value.loudness,
      observer,
    );
  } finally {
    releaseMix?.();
  }
  take(master);
  const { pcm, analysis, loudness }: typeof master.value = master.value;
  const adopted: ReadonlySet<string> = new Set(
    loudness.lines.map(({ id }): string => id),
  );
  const value: IMixedFilm = {
    plan,
    pcm,
    analysis,
    loudness,
    lines: lines.filter(({ line }): boolean => adopted.has(line.id)),
  };
  return {
    ...(errors.length === 0 ? { success: true } : { success: false, errors }),
    value,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
