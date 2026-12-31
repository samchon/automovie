import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import {
  IAutoMovieProductionAcousticResponse,
  IAutoMovieProductionDialogueLine,
  IAutoMovieProductionSoundCue,
  type AutoMovieEventSoundSource,
  type IAutoMovieConstraintError,
  type IAutoMovieMixFilmSound,
  type IAutoMovieProductionSoundEvent,
  type IAutoMovieRenderProductionSound,
  type IAutoMovieRenderedProductionSound,
  type IAutoMovieResult,
  type IAutoMovieSoundPlace,
  type IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { IRoomEchoes } from "../early-reflections/IRoomEchoes";
import { mixEventEchoes } from "../early-reflections/mixEventEchoes";
import { acousticResponseFinding } from "../interior-acoustics/acousticResponseFinding";
import { applyTransmissionBands } from "../interior-acoustics/applyTransmissionBands";
import { mixProductionRoomTone } from "../room-tone/mixProductionRoomTone";
import { resolveProductionLoudness } from "../sound-limiting/resolveProductionLoudness";
import { levelProductionDialogueLine } from "../sound-mixing/levelProductionDialogueLine";
import { productionScoreDuckingEnvelope } from "../sound-mixing/productionScoreDuckingEnvelope";
import { prepareFilmSoundSources } from "../sound-planning/prepareFilmSoundSources";
import { resolveSoundSource } from "../sound-planning/resolveSoundSource";
import type { IAbsorptionWork } from "../sound-propagation/IAbsorptionWork";
import { prepareSoundAbsorption } from "../sound-propagation/prepareSoundAbsorption";
import type { ISoundRooms } from "../sound-rooms/ISoundRooms";
import { prepareSoundRooms } from "../sound-rooms/prepareSoundRooms";
import type { IFourier } from "../sound-spectrum/IFourier";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
import { preparePlacedGains } from "../spatial-sound/preparePlacedGains";
import { prepareSoundStage } from "../spatial-sound/prepareSoundStage";
import type { IMixedProductionSound } from "./IMixedProductionSound";
import type { IRenderProductionSoundCueSampleRanges } from "./IRenderProductionSoundCueSampleRanges";
import { assertMixWithinFloat32 } from "./assertMixWithinFloat32";
import type { colourNoise } from "./colourNoise";
import { cueSampleRanges } from "./cueSampleRanges";
import { edgeEnvelope } from "./edgeEnvelope";
import { eventStartSample } from "./eventStartSample";
import { mixCue } from "./mixCue";
import { mixEvent } from "./mixEvent";
import { prepareSoundSampleClock } from "./prepareSoundSampleClock";
import { productionSoundFinding } from "./productionSoundFinding";
import { renderEventSignal } from "./renderEventSignal";
import { settleSoundPlan } from "./settleSoundPlan";
import { silentEvents } from "./silentEvents";
import { standInCue } from "./standInCue";

/**
 * Default anti-click edge fade in seconds (`0.005 s` = `5 ms`) applied when a
 * dialogue line declares no edge fade: standard broadcast/DAW edit de-click
 * ramp long enough to suppress step-discontinuity clicks above ~200 Hz while
 * remaining shorter than stop-consonant bursts (~10-20 ms) across sample rates
 * `>= 1 kHz`.
 */
const SPEECH_EDGE_SECONDS: number = 0.005;

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Mix a sound plan into PCM without running the final analysis pass.
 *
 * `renderProductionSound` adds the analysis for direct callers, while `mixFilm`
 * hands the unanalyzed mix directly to mastering so the mix is not metered twice.
 */
export function mixProductionSound(
  props: IAutoMovieRenderProductionSound.IProps,
  fourier?: IFourier,
  sourceSampler?: resolveSoundSource.ISampler,
  preparedSources?: IAutoMovieMixFilmSound.ISourcePreparation,
  work?: IAutoMovieWorkObserver,
  reserveMix?: (bytes: number) => void,
): IAutoMovieResult<IMixedProductionSound, IAutoMovieConstraintError> {
  const scope: IAbsorptionWork | undefined = work && { observer: work, releases: [] };
  try {
    return mix(props, fourier, sourceSampler, preparedSources, scope, reserveMix);
  } finally {
    // Room sends can first use a filter when the final bus is mixed.
    if (scope) for (const release of scope.releases) release();
  }
}

function mix(
  props: IAutoMovieRenderProductionSound.IProps,
  fourier?: IFourier,
  sourceSampler?: resolveSoundSource.ISampler,
  preparedSources?: IAutoMovieMixFilmSound.ISourcePreparation,
  scope?: IAbsorptionWork,
  reserveMix?: (bytes: number) => void,
): IAutoMovieResult<IMixedProductionSound, IAutoMovieConstraintError> {
  const work: IAutoMovieWorkObserver | undefined = scope?.observer;
  const errors: IAutoMovieConstraintError[] = [];
  const warnings: IAutoMovieConstraintError[] = [
    ...silentEvents(props.plan.events),
  ];
  const plan: typeof props.plan = settleSoundPlan(props.plan, errors);
  const clock = prepareSoundSampleClock(plan);
  const sampleAtFrame: typeof clock.at = clock.at;
  const stage: ISoundStage = prepareSoundStage(plan.layout);
  const { channels, everywhere }: ISoundStage = stage;
  // Every cue is placed on the sample clock before any sample is mixed, so a
  // cue that contradicts its own source is refused before the work it would
  // have wasted, and each placement is computed once for the mix that follows.
  const cues: {
    index: number;
    cue: IAutoMovieProductionSoundCue;
    range: IRenderProductionSoundCueSampleRanges;
    source: Float32Array<ArrayBufferLike>;
  }[] = [];
  for (const [index, cue] of plan.cues.entries()) {
    const placed: ReturnType<typeof cueSampleRanges> = cueSampleRanges(
      plan,
      cue,
      index,
      sampleAtFrame,
    );
    const source: Float32Array<ArrayBufferLike> | undefined =
      props.assets?.get(cue.asset);
    if (!placed.success) errors.push(...placed.errors);
    if (!source?.length) {
      warnings.push({
        ...productionSoundFinding(
          "coverage", `$input.plan.cues[${index}].asset`, cue.asset,
          "An adopted recording for every cue.",
          `Production sound cue "${cue.id}" names the audio asset "${cue.asset}", which ${source ? "has no sample" : "was not supplied"}, so a stand-in of its bus is heard.`,
          "Adopt the recording or remove the cue.",
        ),
        severity: "warning",
      });
      if (placed.success) {
        // A cue of no gain is never heard, so nothing stands in for it.
        if (scope && cue.gain !== 0) {
          const { start, end } = placed.value.presentation;
          scope.releases.push(scope.observer.reserve((end - start) * Float32Array.BYTES_PER_ELEMENT));
        }
        const heard: Float32Array = cue.gain === 0 ? new Float32Array(0) : standInCue(
          cue,
          placed.value,
          plan.sampleRate,
          work,
        );
        cues.push({
          index,
          cue,
          range: { ...placed.value, source: { start: 0, end: heard.length } },
          source: heard,
        });
      }
    } else if (placed.success) cues.push({ index, cue, range: placed.value, source });
    warnings.push(...(placed.warnings ?? []));
  }
  function recordingOf(
    event: IAutoMovieProductionSoundEvent,
  ): Float32Array<ArrayBufferLike> | undefined {
    const source: AutoMovieEventSoundSource | undefined = event.sound?.source;
    const recording: Float32Array<ArrayBufferLike> | undefined = source?.type === "recording"
      ? props.assets?.get(source.asset)
      : undefined;
    return recording?.length ? recording : undefined;
  }
  for (const [index, event] of plan.events.entries()) {
    const source: AutoMovieEventSoundSource | undefined = event.sound?.source;
    if (source?.type !== "recording" || recordingOf(event)) continue;
    warnings.push({
      ...productionSoundFinding(
        "coverage", `$input.plan.events[${index}].sound.source.asset`, source.asset,
        "An adopted recording for every event that names one.",
        `Sound event "${event.id}" names the audio asset "${source.asset}", which ${props.assets?.has(source.asset) ? "has no sample" : "was not supplied"}, so ${event.kind === "contact" ? "the materials of its bodies are heard" : "it is silent"}.`,
        "Adopt the recording, or declare a graph for the event.",
      ),
      severity: "warning",
    });
  }
  const targets: Pick<
    IAutoMovieRenderedProductionSound.ILoudness,
    "intent" | "source" | "dialogueLufs" | "ceilingDbtp"
  > = resolveProductionLoudness(props.loudness, errors);
  const sampleFrames: number = sampleAtFrame(plan.totalFrames);
  const dialogue: {
    index: number;
    line: IAutoMovieProductionDialogueLine;
    source: Float32Array<ArrayBufferLike>;
    start: number;
    end: number;
  }[] = [];
  for (const [index, line] of plan.dialogue.entries()) {
    const source: Float32Array<ArrayBufferLike> | undefined = props.dialogue?.get(
      line.id,
    );
    if (!source?.length) {
      warnings.push({
        ...productionSoundFinding(
          "coverage", `$input.plan.dialogue[${index}]`, line.id,
          "A recording for every line of speech.",
          `Production sound dialogue line "${line.id}" has ${source ? "a recording without a sample" : "no recording"} and stays silent.`,
          "Generate or adopt the line's speech.",
        ),
        severity: "warning",
      });
      continue;
    }
    const validSpan: boolean =
      Number.isSafeInteger(line.startFrame) && Number.isSafeInteger(line.endFrame) &&
      line.startFrame >= 0 && line.endFrame <= plan.totalFrames &&
      line.startFrame < line.endFrame;
    const start: number = validSpan ? sampleAtFrame(line.startFrame) : 0;
    const end: number = validSpan ? sampleAtFrame(line.endFrame) : 0;
    if (!validSpan || source.length > end - start) {
      errors.push(productionSoundFinding(
        "temporal", `$input.plan.dialogue[${index}]`,
        { id: line.id, startFrame: line.startFrame, endFrame: line.endFrame, samples: source.length },
        "A speech span inside the film with room for the source at its native sample rate.",
        `Production sound dialogue line "${line.id}" has ${source.length} samples, but its speech span from frame ${line.startFrame} to ${line.endFrame} holds ${end - start} samples inside the ${sampleFrames}-sample film.`,
        "Move the line within the film or extend its span to include its unchanged samples.",
      ));
      continue;
    }
    dialogue.push({ index, line, source, start, end });
  }
  const scoreEnvelope: Float32Array | undefined =
    productionScoreDuckingEnvelope(
      plan.scoreDucking,
      cues.some(({ cue }) => cue.bus === "music" && cue.gain > 0),
      dialogue,
      sampleFrames,
      clock,
      work,
      scope && ((bytes): void => {
        scope.releases.push(scope.observer.reserve(bytes));
      }),
    );
  reserveMix?.(sampleFrames * channels * Float32Array.BYTES_PER_ELEMENT);
  const pcm: Float32Array<ArrayBuffer> = new Float32Array(
    sampleFrames * channels,
  );
  // A room sounds from the full-range loudspeakers alone.
  const full: number[] = [...everywhere.keys()].filter(
    (channel): boolean => everywhere[channel]! > 0,
  );
  const roomStage: ISoundStage = full.length === channels
    ? stage
    : prepareSoundStage({
        speakers: full.map((channel) => plan.layout!.speakers[channel]!),
      });
  const rooms: ISoundRooms = prepareSoundRooms(plan, full, errors);
  // Distance and air change the direct sound alone. A source fills its room as
  // it does at its reference distance.
  const law = plan.propagationProfile?.distanceGain;
  const reference: number = law?.kind === "inverse-distance-v1"
    ? law.referenceMeters
    : 1;
  // The float and integer views of a kernel key share one binary64 slot.
  if (scope) scope.releases.push(scope.observer.reserve(Float64Array.BYTES_PER_ELEMENT));
  const readAbsorption: ReturnType<typeof prepareSoundAbsorption> = prepareSoundAbsorption(fourier);
  const signalReleases: (() => void)[] | undefined = work && [];
  const absorb: ReturnType<typeof prepareSoundAbsorption> = scope
    ? (samples, propagation, rate) => readAbsorption(samples, propagation, rate, scope, signalReleases)
    : readAbsorption;
  const passThrough = (samples: Float64Array): Float64Array => samples;
  let filters: colourNoise.IFilters | undefined;
  /** The sound of one source, made once for its direct way, its echoes and its room. */
  function withSignal(
    event: IAutoMovieProductionSoundEvent,
    play: (samples: Float64Array) => void,
  ): void {
    try {
      const signal = renderEventSignal(
        event,
        plan.sampleRate,
        Math.max(
          0,
          sampleFrames - eventStartSample(event, plan.sampleRate, sampleAtFrame),
        ),
        recordingOf(event),
        work,
        filters ??= new Map(),
        signalReleases,
      );
      play(signal);
    } finally {
      while (signalReleases?.length) signalReleases.pop()!();
    }
  }
  for (const [index, event] of plan.events.entries()) {
    const response: IAutoMovieProductionAcousticResponse | undefined = event.acousticResponse;
    if (response) {
      function locate(
        finding: IAutoMovieConstraintError,
      ): IAutoMovieConstraintError {
        return {
          ...finding,
          location: {
            ...finding.location,
            subject: finding.location?.subject ?? event.id,
            filmTime: finding.location?.filmTime ?? sampleAtFrame(event.frame) / plan.sampleRate,
          },
        };
      }
      const fault: IAutoMovieConstraintError | null = response.success
        ? acousticResponseFinding(response.value)
        : null;
      if (!response.success) errors.push(...response.errors.map(locate));
      if (fault) errors.push(locate(fault));
      warnings.push(...(response.warnings ?? []).map(locate));
      if (event.propagation?.boundary === "trimmed-at-segment") continue;
      function heard(
        out: Float32Array<ArrayBufferLike>,
        level: number,
        at: ISoundStage,
        signal: Float64Array,
        absorbSignal: typeof absorb = absorb,
      ): void {
        mixEvent(
          out,
          plan.sampleRate,
          { ...event, densityGain: event.densityGain * level },
          sampleAtFrame,
          at,
          signal,
          absorbSignal,
          work,
        );
      }
      if (response.success && !fault && response.value.path === "same-room")
        rooms.respond(response.value, (bus, gain): void =>
          withSignal(event, (signal) => {
            const absorbed: Float64Array = absorb(signal, event.propagation, plan.sampleRate);
            heard(pcm, 1, stage, absorbed, passThrough);
            heard(bus, gain, roomStage, absorbed, passThrough);
          }));
      else if (
        response.success &&
        !fault &&
        response.value.path === "different-room"
      ) {
        const { transmissionBands: bands, transmissionGain } = response.value;
        withSignal(event, (rawSignal) => {
          if (bands !== undefined && bands.length > 0) {
            const release = work?.reserve(rawSignal.byteLength);
            try {
              heard(pcm, 1, stage,
                applyTransmissionBands(rawSignal, 1, plan.sampleRate, bands, work));
            } finally {
              release?.();
            }
          } else heard(pcm, transmissionGain!, stage, rawSignal);
        });
      } else {
        withSignal(event, (signal) => heard(pcm, 1, stage, signal));
      }
      continue;
    }
    const home: string | null = rooms.locate(event);
    if (event.propagation?.boundary === "trimmed-at-segment") {
      rooms.send(home, `$input.plan.events[${index}].sound.room`, reference, null);
      continue;
    }
    const echoes: IRoomEchoes | null = rooms.echoes(
      home,
      event.emitter,
      event.listener,
    );
    function direct(signal: Float64Array): void {
      mixEvent(pcm, plan.sampleRate, event, sampleAtFrame, stage, signal, absorb, work);
      if (echoes)
        mixEventEchoes(pcm, plan.sampleRate, event, echoes,
          (event.propagation && law) ?? { kind: "inverse-distance-v1", referenceMeters: 1 },
          sampleAtFrame, stage, signal, work);
    }
    const reverberates: boolean = rooms.send(home, `$input.plan.events[${index}].sound.room`,
      event.sound?.referenceMeters ?? reference,
      (bus, gain): void => withSignal(event, (signal) => {
        direct(signal);
        mixEvent(bus, plan.sampleRate, {
          ...event, attenuation: gain,
          ...(event.propagation && { propagation: {
            profile: event.propagation.profile, arrivalFrame: event.propagation.arrivalFrame,
            arrivalTimeSeconds: event.propagation.arrivalTimeSeconds, boundary: event.propagation.boundary,
            distanceGain: gain, highFrequencyGain: null,
          } }),
        }, sampleAtFrame, roomStage, signal, absorb, work);
      }), echoes?.order);
    if (!reverberates) withSignal(event, direct);
  }
  const hasUnpreparedSoundSources: boolean =
    cues.some(
      ({ cue }) =>
        cue.place === undefined &&
        cue.source !== undefined &&
        prepareFilmSoundSources.getSafeRecord(preparedSources?.cues, cue.id) ===
          undefined,
    ) ||
    dialogue.some(
      ({ line }) =>
        line.place === undefined &&
        line.source !== undefined &&
        prepareFilmSoundSources.getSafeRecord(
          preparedSources?.lines,
          line.id,
        ) === undefined,
    ) ||
    (plan.roomTone?.some(
      (bed) =>
        bed.source !== undefined &&
        prepareFilmSoundSources.getSafeRecord(
          preparedSources?.roomTone,
          bed.id,
        ) === undefined,
    ) ?? false);
  let planSourceSampler: resolveSoundSource.ISampler | undefined = sourceSampler;
  if (hasUnpreparedSoundSources && planSourceSampler === undefined) {
    // Without a bound production reader, only declared plan rooms exist as
    // spatial regions; never fabricate moving body or site poses from events.
    const roomCenters = new Map<string, { x: number; y: number; z: number }>();
    for (const room of plan.rooms ?? []) {
      if (!room.faces || room.faces.length === 0) continue;
      let sx: number = 0;
      let sy: number = 0;
      let sz: number = 0;
      let count: number = 0;
      for (const face of room.faces) {
        for (const p of face.outline) {
          sx += p.x;
          sy += p.y;
          sz += p.z;
          ++count;
        }
      }
      if (count > 0) {
        roomCenters.set(room.id, { x: sx / count, y: sy / count, z: sz / count });
      }
    }
    planSourceSampler = {
      listenerAt() {
        return {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        };
      },
      bodyAt() {
        return null;
      },
      siteAt() {
        return null;
      },
      regionAt(path) {
        if (path.length !== 1) return null;
        const center = roomCenters.get(path[0]);
        if (!center) return null;
        return { center, room: path[0] };
      },
    };
  }
  for (const { index: cueIndex, cue, range, source } of cues) {
    let effectiveCue: IAutoMovieProductionSoundCue = cue;
    let cueRoomSpans: readonly IAutoMovieMixFilmSound.ISourceRoomSpan[] | undefined;
    if (cue.place === undefined && cue.source !== undefined) {
      const preResolved = prepareFilmSoundSources.getSafeRecord(
        preparedSources?.cues,
        cue.id,
      );
      if (preResolved !== undefined) {
        if (preResolved.warnings !== undefined) {
          warnings.push(...preResolved.warnings);
        }
        if (
          preResolved.roomSpans !== undefined &&
          preResolved.roomSpans.length > 1
        ) {
          cueRoomSpans = preResolved.roomSpans;
        }
        if (preResolved.place !== undefined || preResolved.room !== cue.room) {
          effectiveCue = {
            ...cue,
            ...(preResolved.place === undefined
              ? {}
              : { place: preResolved.place }),
            ...(preResolved.room === undefined ? {} : { room: preResolved.room }),
          };
        }
      } else if (planSourceSampler !== undefined) {
        const resolved = resolveSoundSource({
          path: `$input.plan.cues[${cueIndex}]`,
          startFrame: cue.startFrame,
          endFrame: cue.startFrame + cue.durationFrames,
          explicitPlace: cue.place,
          explicitRoom: cue.room,
          source: cue.source,
          sampler: planSourceSampler,
        });
        warnings.push(...resolved.warnings);
        if (resolved.roomSpans.length > 1) {
          cueRoomSpans = resolved.roomSpans;
        }
        if (resolved.place !== undefined || resolved.room !== cue.room) {
          effectiveCue = {
            ...cue,
            ...(resolved.place === undefined ? {} : { place: resolved.place }),
            ...(resolved.room === undefined ? {} : { room: resolved.room }),
          };
        }
      }
    }
    const envelope: Float32Array | undefined = effectiveCue.bus === "music"
      ? scoreEnvelope
      : undefined;
    mixCue(pcm, effectiveCue, range, source, envelope, sampleAtFrame, stage, undefined, work);
    const cueSendRef: number =
      effectiveCue.place?.referenceMeters ??
      effectiveCue.source?.referenceMeters ??
      1;
    if (cueRoomSpans !== undefined) {
      for (const span of cueRoomSpans) {
        if (span.room === undefined) continue;
        const clipStart: number = Math.max(
          range.presentation.start,
          sampleAtFrame(span.startFrame),
        );
        const clipEnd: number = Math.min(
          range.presentation.end,
          sampleAtFrame(span.endFrame),
        );
        if (clipEnd <= clipStart) continue;
        rooms.send(
          span.room,
          `$input.plan.cues[${cueIndex}].room`,
          cueSendRef,
          effectiveCue.gain === 0 ? null : (bus, gain): void =>
            mixCue(
              bus,
              {
                ...effectiveCue,
                gain: effectiveCue.gain * gain,
                ...(effectiveCue.place && {
                  place: { keys: effectiveCue.place.keys },
                }),
              },
              range,
              source,
              envelope,
              sampleAtFrame,
              roomStage,
              {
                start: clipStart,
                end: clipEnd,
                startFrame: Math.max(effectiveCue.startFrame, span.startFrame),
              },
              work,
            ),
        );
      }
    } else {
      rooms.send(
        effectiveCue.room,
        `$input.plan.cues[${cueIndex}].room`,
        cueSendRef,
        effectiveCue.gain === 0 ? null : (bus, gain): void =>
          mixCue(
            bus,
            {
              ...effectiveCue,
              gain: effectiveCue.gain * gain,
              ...(effectiveCue.place && {
                place: { keys: effectiveCue.place.keys },
              }),
            },
            range,
            source,
            envelope,
            sampleAtFrame,
            roomStage,
            undefined,
            work,
          ),
      );
    }
  }
  const roomTonePlaces: Map<string, IAutoMovieSoundPlace> = new Map();
  if (
    plan.roomTone !== undefined &&
    (preparedSources?.roomTone !== undefined || planSourceSampler !== undefined)
  ) {
    for (const [bedIndex, bed] of plan.roomTone.entries()) {
      if (bed.source === undefined) continue;
      const startFrame: number = Math.max(0, bed.startFrame);
      const endFrame: number = Math.min(plan.totalFrames, bed.endFrame);
      if (startFrame >= endFrame) continue;
      const preResolved = prepareFilmSoundSources.getSafeRecord(
        preparedSources?.roomTone,
        bed.id,
      );
      if (preResolved !== undefined) {
        if (preResolved.warnings !== undefined) {
          warnings.push(...preResolved.warnings);
        }
        if (preResolved.place !== undefined) {
          roomTonePlaces.set(bed.id, preResolved.place);
        }
      } else if (planSourceSampler !== undefined) {
        const resolved = resolveSoundSource({
          path: `$input.plan.roomTone[${bedIndex}]`,
          startFrame,
          endFrame,
          source: bed.source,
          sampler: planSourceSampler,
        });
        warnings.push(...resolved.warnings);
        if (resolved.place !== undefined) {
          roomTonePlaces.set(bed.id, resolved.place);
        }
      }
    }
  }
  warnings.push(
    ...mixProductionRoomTone(
      pcm,
      plan,
      stage,
      roomTonePlaces.size > 0 ? roomTonePlaces : undefined,
      work,
    ),
  );
  const lines: IAutoMovieRenderedProductionSound.ILoudness["lines"] = [];
  for (const { index, line: rawLine, source, start } of dialogue) {
    let line: IAutoMovieProductionDialogueLine = rawLine;
    let lineRoomSpans:
      | readonly IAutoMovieMixFilmSound.ISourceRoomSpan[]
      | undefined;
    if (rawLine.place === undefined && rawLine.source !== undefined) {
      const preResolvedRaw = prepareFilmSoundSources.getSafeRecord(
        preparedSources?.lines,
        rawLine.id,
      );
      if (preResolvedRaw !== undefined) {
        const clipped = prepareFilmSoundSources.clipResolvedSoundSource(
          preResolvedRaw,
          rawLine.startFrame,
          rawLine.endFrame,
          rawLine.room,
        );
        if (clipped.warnings !== undefined) {
          warnings.push(...clipped.warnings);
        }
        if (clipped.roomSpans !== undefined && clipped.roomSpans.length > 1) {
          lineRoomSpans = clipped.roomSpans;
        }
        if (clipped.place !== undefined || clipped.room !== rawLine.room) {
          line = {
            ...rawLine,
            ...(clipped.place === undefined ? {} : { place: clipped.place }),
            ...(clipped.room === undefined ? {} : { room: clipped.room }),
          };
        }
      } else if (planSourceSampler !== undefined) {
        const resolved = resolveSoundSource({
          path: `$input.plan.dialogue[${index}]`,
          startFrame: rawLine.startFrame,
          endFrame: rawLine.endFrame,
          explicitPlace: rawLine.place,
          explicitRoom: rawLine.room,
          source: rawLine.source,
          sampler: planSourceSampler,
        });
        warnings.push(...resolved.warnings);
        if (resolved.roomSpans.length > 1) {
          lineRoomSpans = resolved.roomSpans;
        }
        if (resolved.place !== undefined || resolved.room !== rawLine.room) {
          line = {
            ...rawLine,
            ...(resolved.place === undefined ? {} : { place: resolved.place }),
            ...(resolved.room === undefined ? {} : { room: resolved.room }),
          };
        }
      }
    }
    // The line is measured and mixed from the same faded samples in the same
    // place, so its level follows what is heard rather than whatever level its
    // generator wrote. How far away it is counts only after that.
    const rise: number = (line.fadeInSeconds ??
      SPEECH_EDGE_SECONDS) *
      plan.sampleRate;
    const fall: number = (line.fadeOutSeconds ??
      SPEECH_EDGE_SECONDS) *
      plan.sampleRate;
    const release = work?.reserve(source.byteLength);
    let deferred: boolean = false;
    try {
      work?.debit("traversed", 2 * source.byteLength);
      const shaped: Float32Array = new Float32Array(source);
      // Only samples within the fade-in or fade-out edge have an envelope below 1.
      const riseEnd: number = rise > 0 ? Math.min(shaped.length, Math.ceil(rise)) : 0;
      work?.debit("operations", riseEnd);
      work?.debit("traversed", 2 * riseEnd * shaped.BYTES_PER_ELEMENT);
      for (let at: number = 0; at < riseEnd; ++at)
        shaped[at] = shaped[at]! * edgeEnvelope(at, shaped.length, rise, fall);
      const fallStart: number = fall > 0
        ? Math.max(riseEnd, shaped.length - Math.ceil(fall))
        : shaped.length;
      work?.debit("operations", shaped.length - fallStart);
      work?.debit("traversed", 2 * (shaped.length - fallStart) * shaped.BYTES_PER_ELEMENT);
      for (let at: number = fallStart; at < shaped.length; ++at)
        shaped[at] = shaped[at]! * edgeEnvelope(at, shaped.length, rise, fall);
      const linePlace: IAutoMovieSoundPlace | undefined = line.place && {
        keys: line.place.keys,
      };
      const lineSpreadMeters: number | undefined =
        line.source?.type === "region" ? line.source.spreadMeters : undefined;
      const stationaryPlace: boolean =
        linePlace === undefined ||
        linePlace.keys.length <= 1 ||
        linePlace.keys.every(
          ({ position }): boolean =>
            position.x === linePlace.keys[0]!.position.x &&
            position.y === linePlace.keys[0]!.position.y &&
            position.z === linePlace.keys[0]!.position.z,
        );
      let levelled: ReturnType<typeof levelProductionDialogueLine>;
      let releaseGains: (() => void) | undefined;
      try {
        const gainsAt: ReturnType<typeof preparePlacedGains> = preparePlacedGains(
          stage,
          linePlace,
          line.startFrame,
          sampleAtFrame,
          lineSpreadMeters,
          undefined,
          work && ((bytes): void => {
            releaseGains = work.reserve(bytes);
          }),
        );
        levelled = levelProductionDialogueLine(
          shaped,
          plan.sampleRate,
          targets.dialogueLufs,
          stage,
          gainsAt,
          stationaryPlace ? gainsAt(0) : undefined,
          work,
        );
      } finally {
        releaseGains?.();
      }
      if (levelled === null) {
        errors.push(productionSoundFinding(
          "range", `$input.plan.dialogue[${index}]`, line.id,
          "Speech above the −70 LUFS absolute gate.",
          `Dialogue line "${line.id}" measures below the −70 LUFS absolute gate as placed; it cannot be levelled to ${targets.dialogueLufs} LUFS.`,
          "Generate the line again with audible speech.",
        ));
        continue;
      }
      lines.push({ id: line.id, ...levelled });
      const gain: number = powBinary64(10, levelled.gainDb / 20);
      speak(pcm, stage, line.place, gain);
      const lineSendRef: number =
        line.place?.referenceMeters ?? line.source?.referenceMeters ?? 1;
      if (lineRoomSpans !== undefined) {
        for (const span of lineRoomSpans) {
          if (span.room === undefined) continue;
          const clipStartOffset: number = Math.max(
            0,
            sampleAtFrame(span.startFrame) - start,
          );
          const clipEndOffset: number = Math.min(
            shaped.length,
            sampleAtFrame(span.endFrame) - start,
          );
          if (clipEndOffset <= clipStartOffset) continue;
          const sent: boolean = rooms.send(
            span.room,
            `$input.plan.dialogue[${index}].room`,
            lineSendRef,
            (bus, share): void =>
              speak(
                bus,
                roomStage,
                line.place && { keys: line.place.keys },
                gain * share,
                clipStartOffset,
                clipEndOffset,
                Math.max(line.startFrame, span.startFrame),
              ),
          );
          if (sent) deferred = true;
        }
      } else {
        deferred = rooms.send(
          line.room,
          `$input.plan.dialogue[${index}].room`,
          lineSendRef,
          (bus, share): void =>
            speak(
              bus,
              roomStage,
              line.place && { keys: line.place.keys },
              gain * share,
            ),
        );
      }
      function speak(
        out: Float32Array<ArrayBufferLike>,
        heard: ISoundStage,
        place: IAutoMovieSoundPlace | undefined,
        level: number,
        firstAt: number = 0,
        lastAt: number = shaped.length,
        spanStartFrame?: number,
      ): void {
        let releasePlacement: (() => void) | undefined;
        try {
          const gainsAt: ReturnType<typeof preparePlacedGains> =
            preparePlacedGains(
              heard,
              place,
              line.startFrame,
              sampleAtFrame,
              lineSpreadMeters,
              spanStartFrame,
              work && ((bytes): void => {
                releasePlacement = work.reserve(bytes);
              }),
            );
          work?.debit("operations", (lastAt - firstAt) * heard.channels);
          work?.debit("traversed",
            (lastAt - firstAt) * (1 + 2 * heard.channels) * Float32Array.BYTES_PER_ELEMENT);
          for (let at: number = firstAt; at < lastAt; ++at) {
            const value: number = shaped[at]! * level;
            const gains: ArrayLike<number> = gainsAt(at);
            for (let channel: number = 0; channel < heard.channels; ++channel)
              out[(start +
                at) * heard.channels +
                channel]! +=
                value * gains[channel]!;
          }
        } finally {
          releasePlacement?.();
        }
      }
    } finally {
      // A queued room send reads the same faded line when its bus is mixed.
      if (release && deferred && scope) scope.releases.push(release);
      else release?.();
    }
  }
  rooms.mix(pcm, work);
  if (pcm.length === 0)
    errors.push(productionSoundFinding(
      "range", "$input.plan.totalFrames", plan.totalFrames, "A film of at least one frame",
      "The film has no frame, so nothing of it is heard.", "Give the film a length.",
    ));
  assertMixWithinFloat32(pcm);
  const value: IMixedProductionSound = {
    plan,
    clock,
    pcm,
    loudness: { ...targets, lines },
  };
  const advice = warnings.length === 0 ? {} : { warnings };
  return errors.length === 0
    ? { success: true, value, ...advice }
    : { success: false, value, errors, ...advice };
}
