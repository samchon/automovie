import {
  IAutoMovieProductionAcousticResponse,
  IAutoMovieProductionDialogueLine,
  IAutoMovieProductionSoundCue,
  type IAutoMovieRenderProductionSound,
  type IAutoMovieRenderedProductionSound,
} from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { applyInteriorAcousticResponse } from "../interior-acoustics/applyInteriorAcousticResponse";
import { mixProductionRoomTone } from "../room-tone/mixProductionRoomTone";
import { analyzeProductionSound } from "../sound-limiting/analyzeProductionSound";
import { resolveProductionLoudness } from "../sound-limiting/resolveProductionLoudness";
import { levelProductionDialogueLine } from "../sound-mixing/levelProductionDialogueLine";
import { productionScoreDuckingEnvelope } from "../sound-mixing/productionScoreDuckingEnvelope";
import type { IRenderProductionSoundCueSampleRanges } from "./IRenderProductionSoundCueSampleRanges";
import type { IRenderProductionSoundLevelled } from "./IRenderProductionSoundLevelled";
import { accumulateMixSample } from "./accumulateMixSample";
import { assertMixWithinFloat32 } from "./assertMixWithinFloat32";
import { assertProductionPcm } from "./assertProductionPcm";
import { cueSampleRanges } from "./cueSampleRanges";
import { edgeEnvelope } from "./edgeEnvelope";
import { frameToSample } from "./frameToSample";
import { mixCue } from "./mixCue";
import { mixEvent } from "./mixEvent";

export function renderProductionSound(
  props: IAutoMovieRenderProductionSound.IProps,
): IAutoMovieRenderedProductionSound {
  // Every cue is placed on the sample clock before any sample is mixed, so a
  // cue that contradicts its own source is refused before the work it would
  // have wasted, and each placement is computed once for the mix that follows.
  const ranges: IRenderProductionSoundCueSampleRanges[] = props.plan.cues.map(
    (cue: IAutoMovieProductionSoundCue): IRenderProductionSoundCueSampleRanges =>
      cueSampleRanges(props.plan, cue),
  );
  for (const asset of new Set(
    props.plan.cues.map(
      (cue: IAutoMovieProductionSoundCue): string => cue.asset,
    ),
  )) {
    const source: Float32Array<ArrayBufferLike> | undefined =
      props.assets?.get(asset);
    if (source !== undefined)
      assertProductionPcm(source, `audio asset "${asset}"`);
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
  const sampleFrames: number = frameToSample(
    props.plan,
    props.plan.totalFrames,
  );
  function sampleAtFrame(frame: number): number {
    return frameToSample(props.plan, frame);
  }
  const scoreEnvelope: Float32Array | undefined =
    productionScoreDuckingEnvelope(
      props.plan,
      props.dialogue,
      sampleFrames,
      sampleAtFrame,
    );
  const pcm: Float32Array<ArrayBuffer> = new Float32Array(sampleFrames * 2);
  for (const event of props.plan.events) {
    const room: IAutoMovieProductionAcousticResponse | undefined =
      event.acousticResponse;
    if (room === undefined) mixEvent(pcm, props.plan, event);
    else {
      const dry: Float32Array<ArrayBuffer> = new Float32Array(pcm.length);
      mixEvent(dry, props.plan, event);
      const responded: Float32Array<ArrayBufferLike> =
        applyInteriorAcousticResponse({
          samples: dry,
          channels: props.plan.channels,
          sampleRate: props.plan.sampleRate,
          response: room,
        });
      for (let index: number = 0; index < pcm.length; ++index)
        pcm[index] += responded[index]!;
    }
  }
  props.plan.cues.forEach(
    (cue: IAutoMovieProductionSoundCue, index: number): void =>
      mixCue(
        pcm,
        props.plan,
        cue,
        ranges[index]!,
        props.assets?.get(cue.asset),
        cue.bus === "music" ? scoreEnvelope : undefined,
      ),
  );
  mixProductionRoomTone(pcm, props.plan);
  const lines: IAutoMovieRenderedProductionSound.ILoudness["lines"] = [];
  for (const line of props.plan.dialogue) {
    const source: Float32Array<ArrayBufferLike> | undefined =
      props.dialogue?.get(line.id);
    if (source === undefined) continue;
    // The line plays at unit rate from its start tick: its speech span was
    // derived from this very sample count, so a line longer than its span is
    // a plan that disagrees with its own bytes, and fitting it to the span
    // would change its tempo and pitch.
    const start: number = frameToSample(props.plan, line.startFrame);
    const end: number = frameToSample(props.plan, line.endFrame);
    if (source.length > end - start || end > sampleFrames)
      throw new Error(
        `Production sound dialogue line "${line.id}" has ${source.length} samples, but its speech span from frame ${line.startFrame} to ${line.endFrame} holds ${Math.max(0, end - start)} samples inside the ${sampleFrames}-sample film.`,
      );

    // Each line is levelled as it is placed, so a line's level follows its
    // measured loudness rather than whatever level its generator wrote.
    const length: number = source.length;
    function fade(index: number): number {
      return edgeEnvelope(index, length, 240);
    }
    const levelled: IRenderProductionSoundLevelled =
      levelProductionDialogueLine({
        id: line.id,
        samples: source,
        fade,
        targetLufs: targets.dialogueLufs,
      });
    lines.push({ id: line.id, ...levelled });
    const gain: number = powBinary64(10, levelled.gainDb / 20);
    for (let index: number = 0; index < source.length; ++index) {
      const value: number = source[index]! * fade(index) * gain;
      accumulateMixSample(pcm, (start + index) * 2, value);
      accumulateMixSample(pcm, (start + index) * 2 + 1, value);
    }
  }
  assertProductionPcm(pcm, "generated production mix");
  assertMixWithinFloat32(pcm);
  return {
    pcm,
    analysis: analyzeProductionSound(props.plan, pcm, sampleAtFrame),
    loudness: { ...targets, lines },
  };
}
