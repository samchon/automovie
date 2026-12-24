import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import {
  IAutoMovieProductionAcousticResponse,
  IAutoMovieProductionDialogueLine,
  IAutoMovieProductionSoundCue,
  type AutoMovieEventSoundSource,
  type IAutoMovieConstraintError,
  type IAutoMovieProductionSoundEvent,
  type IAutoMovieRenderProductionSound,
  type IAutoMovieRenderedProductionSound,
  type IAutoMovieResult,
  type IAutoMovieSoundPlace,
} from "@automovie/interface";

import type { IRoomEchoes } from "../early-reflections/IRoomEchoes";
import { mixEventEchoes } from "../early-reflections/mixEventEchoes";
import { applyInteriorAcousticResponse } from "../interior-acoustics/applyInteriorAcousticResponse";
import { prepareLateTail } from "../interior-acoustics/prepareLateTail";
import { mixProductionRoomTone } from "../room-tone/mixProductionRoomTone";
import { analyzeProductionSound } from "../sound-limiting/analyzeProductionSound";
import { resolveProductionLoudness } from "../sound-limiting/resolveProductionLoudness";
import { levelProductionDialogueLine } from "../sound-mixing/levelProductionDialogueLine";
import { productionScoreDuckingEnvelope } from "../sound-mixing/productionScoreDuckingEnvelope";
import type { ISoundRooms } from "../sound-rooms/ISoundRooms";
import { prepareSoundRooms } from "../sound-rooms/prepareSoundRooms";
import { roomOfEvent } from "../sound-rooms/roomOfEvent";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
import { preparePlacedGains } from "../spatial-sound/preparePlacedGains";
import { prepareSoundStage } from "../spatial-sound/prepareSoundStage";
import type { IRenderProductionSoundCueSampleRanges } from "./IRenderProductionSoundCueSampleRanges";
import { accumulateMixSample } from "./accumulateMixSample";
import { assertMixWithinFloat32 } from "./assertMixWithinFloat32";
import { assertProductionPcm } from "./assertProductionPcm";
import { cueSampleRanges } from "./cueSampleRanges";
import { edgeEnvelope } from "./edgeEnvelope";
import { mixCue } from "./mixCue";
import { mixEvent } from "./mixEvent";
import { prepareSoundSampleClock } from "./prepareSoundSampleClock";
import { productionSoundFinding } from "./productionSoundFinding";
import { standInCue } from "./standInCue";

/** Fade in seconds at an edge of a line that declares none there. */
const SPEECH_EDGE_SECONDS: number = 0.005;

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

export function renderProductionSound(
  props: IAutoMovieRenderProductionSound.IProps,
): IAutoMovieResult<IAutoMovieRenderedProductionSound, IAutoMovieConstraintError> {
  const clock = prepareSoundSampleClock(props.plan);
  const sampleAtFrame: typeof clock.at = clock.at;
  const stage: ISoundStage = prepareSoundStage(props.plan.layout);
  const { channels, everywhere }: ISoundStage = stage;
  if (props.plan.channels !== channels)
    throw new Error(`A mix for ${channels} loudspeakers cannot have ${props.plan.channels} channels.`);
  // Every cue is placed on the sample clock before any sample is mixed, so a
  // cue that contradicts its own source is refused before the work it would
  // have wasted, and each placement is computed once for the mix that follows.
  const errors: IAutoMovieConstraintError[] = [];
  const warnings: IAutoMovieConstraintError[] = [];
  const cues: {
    cue: IAutoMovieProductionSoundCue;
    range: IRenderProductionSoundCueSampleRanges;
    source: Float32Array<ArrayBufferLike>;
  }[] = [];
  for (const [index, cue] of props.plan.cues.entries()) {
    const placed: ReturnType<typeof cueSampleRanges> = cueSampleRanges(
      props.plan,
      cue,
      index,
      sampleAtFrame,
    );
    const source: Float32Array<ArrayBufferLike> | undefined =
      props.assets?.get(cue.asset);
    if (!placed.success) errors.push(...placed.errors);
    if (source === undefined) {
      warnings.push({
        ...productionSoundFinding(
          "coverage", `$input.plan.cues[${index}].asset`, cue.asset,
          "An adopted recording for every cue.",
          `Production sound cue "${cue.id}" names the audio asset "${cue.asset}", which was not supplied, so a stand-in of its bus is heard.`,
          "Adopt the recording or remove the cue.",
        ),
        severity: "warning",
      });
      if (placed.success) {
        const heard: Float32Array = standInCue(
          cue,
          placed.value,
          props.plan.sampleRate,
        );
        cues.push({
          cue,
          range: { ...placed.value, source: { start: 0, end: heard.length } },
          source: heard,
        });
      }
    } else if (placed.success) cues.push({ cue, range: placed.value, source });
    warnings.push(...(placed.warnings ?? []));
  }
  for (const { cue, source } of cues)
    assertProductionPcm(source, `audio asset "${cue.asset}"`);
  function recordingOf(
    event: IAutoMovieProductionSoundEvent,
  ): Float32Array<ArrayBufferLike> | undefined {
    const source: AutoMovieEventSoundSource | undefined = event.sound?.source;
    return source?.type === "recording"
      ? props.assets?.get(source.asset)
      : undefined;
  }
  for (const [index, event] of props.plan.events.entries()) {
    const source: AutoMovieEventSoundSource | undefined = event.sound?.source;
    if (source?.type !== "recording") continue;
    const recording: Float32Array<ArrayBufferLike> | undefined = recordingOf(
      event,
    );
    if (recording) {
      assertProductionPcm(recording, `audio asset "${source.asset}"`);
      continue;
    }
    warnings.push({
      ...productionSoundFinding(
        "coverage", `$input.plan.events[${index}].sound.source.asset`, source.asset,
        "An adopted recording for every event that names one.",
        `Sound event "${event.id}" names the audio asset "${source.asset}", which was not supplied, so the sound of a "${event.kind}" is heard.`,
        "Adopt the recording, or declare a graph for the event.",
      ),
      severity: "warning",
    });
  }
  for (const line of new Set(
    props.plan.dialogue.map(
      (line: IAutoMovieProductionDialogueLine): string => line.id,
    ),
  )) {
    const source: Float32Array<ArrayBufferLike> | undefined =
      props.dialogue?.get(line);
    if (source !== undefined)
      assertProductionPcm(source, `dialogue line "${line}"`);
  }
  const targets: Pick<
    IAutoMovieRenderedProductionSound.ILoudness,
    "intent" | "source" | "dialogueLufs" | "ceilingDbtp"
  > = resolveProductionLoudness(props.loudness);
  const sampleFrames: number = sampleAtFrame(props.plan.totalFrames);
  const dialogue: {
    index: number;
    line: IAutoMovieProductionDialogueLine;
    source: Float32Array<ArrayBufferLike>;
    start: number;
    end: number;
  }[] = [];
  for (const [index, line] of props.plan.dialogue.entries()) {
    const source: Float32Array<ArrayBufferLike> | undefined = props.dialogue?.get(
      line.id,
    );
    if (source === undefined) {
      warnings.push({
        ...productionSoundFinding(
          "coverage", `$input.plan.dialogue[${index}]`, line.id,
          "A recording for every line of speech.",
          `Production sound dialogue line "${line.id}" has no recording and stays silent.`,
          "Generate or adopt the line's speech.",
        ),
        severity: "warning",
      });
      continue;
    }
    const validSpan: boolean =
      Number.isSafeInteger(line.startFrame) && Number.isSafeInteger(line.endFrame) &&
      line.startFrame >= 0 && line.endFrame <= props.plan.totalFrames &&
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
      props.plan.scoreDucking,
      cues.some(({ cue }) => cue.bus === "music" && cue.gain > 0),
      dialogue,
      sampleFrames,
      clock,
    );
  const pcm: Float32Array<ArrayBuffer> = new Float32Array(
    sampleFrames * channels,
  );
  let dryScratch: Float32Array<ArrayBuffer> | undefined;
  // A room sounds from the full-range loudspeakers alone.
  const full: number[] = [...everywhere.keys()].filter(
    (channel): boolean => everywhere[channel]! > 0,
  );
  const roomStage: ISoundStage = full.length === channels
    ? stage
    : prepareSoundStage({
        speakers: full.map((channel) => props.plan.layout!.speakers[channel]!),
      });
  const rooms: ISoundRooms = prepareSoundRooms(props.plan, full, errors);
  // Distance and air change the direct sound alone. A source fills its room as
  // it does at its reference distance.
  const law = props.plan.propagationProfile?.distanceGain;
  const reference: number = law?.kind === "inverse-distance-v1"
    ? law.referenceMeters
    : 1;
  const tails: Map<string, ReturnType<typeof prepareLateTail>> = new Map();
  function tail(
    ...room: Parameters<typeof prepareLateTail>
  ): ReturnType<typeof prepareLateTail> {
    const key: string = room.join();
    const prepared: ReturnType<typeof prepareLateTail> = tails.get(key) ??
      prepareLateTail(...room);
    tails.set(key, prepared);
    return prepared;
  }
  for (const [index, event] of props.plan.events.entries()) {
    const room: IAutoMovieProductionAcousticResponse | undefined =
      event.acousticResponse;
    if (room === undefined) {
      mixEvent(
        pcm,
        props.plan.sampleRate,
        event,
        sampleAtFrame,
        stage,
        recordingOf(event),
      );
      const home: string | null = roomOfEvent(event, props.plan.rooms ?? []);
      const echoes: IRoomEchoes | null = rooms.echoes(
        home,
        event.emitter,
        event.listener,
      );
      if (echoes)
        mixEventEchoes(pcm, props.plan.sampleRate, event, echoes,
          (event.propagation && law) ?? { kind: "inverse-distance-v1", referenceMeters: 1 },
          sampleAtFrame, stage, recordingOf(event));
      rooms.send(home, `$input.plan.events[${index}].sound.room`,
        event.sound?.referenceMeters ?? reference,
        (bus, gain): void => mixEvent(bus, props.plan.sampleRate, {
          ...event, attenuation: gain,
          ...(event.propagation && { propagation: {
            profile: event.propagation.profile, arrivalFrame: event.propagation.arrivalFrame,
            arrivalTimeSeconds: event.propagation.arrivalTimeSeconds, boundary: event.propagation.boundary,
            distanceGain: gain, highFrequencyGain: null,
          } }),
        }, sampleAtFrame, roomStage, recordingOf(event)), echoes?.order);
    } else {
      if (dryScratch === undefined)
        dryScratch = new Float32Array(sampleFrames * full.length);
      else dryScratch.fill(0);
      mixEvent(
        dryScratch,
        props.plan.sampleRate,
        event,
        sampleAtFrame,
        roomStage,
        recordingOf(event),
      );
      const responded: ReturnType<typeof applyInteriorAcousticResponse> =
        applyInteriorAcousticResponse(
          {
            samples: dryScratch,
            channels: full.length,
            sampleRate: props.plan.sampleRate,
            response: room,
          },
          tail,
        );
      if (!responded.success || responded.warnings?.length) {
        const filmTime: number = sampleAtFrame(event.frame) /
          props.plan.sampleRate;
        const locate = (
          finding: IAutoMovieConstraintError,
        ): IAutoMovieConstraintError => ({
          ...finding,
          location: {
            ...finding.location,
            subject: finding.location?.subject ?? event.id,
            filmTime: finding.location?.filmTime ?? filmTime,
          },
        });
        if (!responded.success) errors.push(...responded.errors.map(locate));
        warnings.push(...(responded.warnings ?? []).map(locate));
      }
      const wet: Float32Array<ArrayBufferLike> = responded.value;
      for (let index: number = 0; index < dryScratch.length; ++index) {
        const sample: number = wet[index]!;
        const at: number = Math.floor(index / full.length) * channels +
          full[index %
          full.length]!;
        if (sample !== 0) pcm[at] = pcm[at]! + sample;
      }
    }
  }
  for (const { cue, range, source } of cues) {
    const envelope: Float32Array | undefined = cue.bus === "music"
      ? scoreEnvelope
      : undefined;
    mixCue(pcm, cue, range, source, envelope, sampleAtFrame, stage);
    rooms.send(
      cue.room,
      `$input.plan.cues[${props.plan.cues.indexOf(cue)}].room`,
      cue.place?.referenceMeters ?? 1,
      (bus, gain): void =>
        mixCue(
          bus,
          {
            ...cue,
            gain: cue.gain * gain,
            ...(cue.place && { place: { keys: cue.place.keys } }),
          },
          range,
          source,
          envelope,
          sampleAtFrame,
          roomStage,
        ),
    );
  }
  warnings.push(...mixProductionRoomTone(pcm, props.plan, stage));
  const lines: IAutoMovieRenderedProductionSound.ILoudness["lines"] = [];
  for (const { index, line, source, start } of dialogue) {
    // The line is measured and mixed from the same faded samples in the same
    // place, so its level follows what is heard rather than whatever level its
    // generator wrote. How far away it is counts only after that.
    const rise: number = (line.fadeInSeconds ??
      SPEECH_EDGE_SECONDS) *
      props.plan.sampleRate;
    const fall: number = (line.fadeOutSeconds ??
      SPEECH_EDGE_SECONDS) *
      props.plan.sampleRate;
    const shaped: Float32Array = source.map((
      value: number,
      at: number,
    ): number =>
      value * edgeEnvelope(at, source.length, rise, fall));
    const levelled: ReturnType<typeof levelProductionDialogueLine> =
      levelProductionDialogueLine(
        shaped,
        props.plan.sampleRate,
        targets.dialogueLufs,
        stage,
        preparePlacedGains(
          stage,
          line.place && { keys: line.place.keys },
          line.startFrame,
          sampleAtFrame,
        ),
      );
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
    rooms.send(
      line.room,
      `$input.plan.dialogue[${index}].room`,
      line.place?.referenceMeters ?? 1,
      (bus, share): void =>
        speak(
          bus,
          roomStage,
          line.place && { keys: line.place.keys },
          gain * share,
        ),
    );
    function speak(
      out: Float32Array<ArrayBufferLike>, heard: ISoundStage, place: IAutoMovieSoundPlace | undefined, level: number,
    ): void {
      const gainsAt: ReturnType<typeof preparePlacedGains> =
        preparePlacedGains(heard, place, line.startFrame, sampleAtFrame);
      for (let at: number = 0; at < shaped.length; ++at) {
        const value: number = shaped[at]! * level;
        const gains: ArrayLike<number> = gainsAt(at);
        for (let channel: number = 0; channel < heard.channels; ++channel)
          accumulateMixSample(out, (start + at) * heard.channels + channel, value * gains[channel]!);
      }
    }
  }
  rooms.mix(pcm);
  assertProductionPcm(pcm, "generated production mix");
  assertMixWithinFloat32(pcm);
  const value: IAutoMovieRenderedProductionSound = {
    pcm,
    analysis: analyzeProductionSound(props.plan, pcm, clock),
    loudness: { ...targets, lines },
  };
  const advice = warnings.length === 0 ? {} : { warnings };
  return errors.length === 0
    ? { success: true, value, ...advice }
    : { success: false, value, errors, ...advice };
}
