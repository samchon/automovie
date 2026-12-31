import type {
  IAutoMovieProductionDialogueLine,
  IAutoMovieProductionSoundPlan,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { roundProductionGridTick } from "../production-clock/roundProductionGridTick";
import type { ISoundSampleClock } from "../sound-rendering/ISoundSampleClock";

/**
 * Build a music-only sample gain curve for adopted dialogue on the film clock.
 */
export function productionScoreDuckingEnvelope(
  policy: IAutoMovieProductionSoundPlan["scoreDucking"],
  music: boolean,
  dialogue: readonly { line: IAutoMovieProductionDialogueLine; start: number; end: number }[],
  sampleFrames: number,
  clock: ISoundSampleClock,
  work?: IAutoMovieWorkObserver,
  reserve?: (bytes: number) => void,
): Float32Array | undefined {
  if (
    policy === undefined ||
    policy.gain === 1 ||
    dialogue.length === 0 ||
    music === false
  )
    return undefined;

  const { numerator, denominator } = clock;
  const attackFrames: bigint = BigInt(policy.attackFrames);
  const releaseFrames: bigint = BigInt(policy.releaseFrames);
  const difference: number = 1 - policy.gain;
  let envelope: Float32Array | undefined;
  for (const { line, start, end } of dialogue) {
    if (start >= end || start >= sampleFrames) continue;
    if (envelope === undefined) {
      reserve?.(sampleFrames * Float32Array.BYTES_PER_ELEMENT);
      work?.debit("traversed", sampleFrames * Float32Array.BYTES_PER_ELEMENT);
      envelope = new Float32Array(sampleFrames).fill(1);
    }
    // Virtual anchors can lie outside the film and the safe sample range.
    const attackStart: bigint = roundProductionGridTick(
      (BigInt(line.startFrame) - attackFrames) * numerator,
      denominator,
    );
    const releaseEnd: bigint = roundProductionGridTick(
      (BigInt(line.endFrame) + releaseFrames) * numerator,
      denominator,
    );
    const attack: number = Number(BigInt(start) - attackStart);
    const release: number = Number(releaseEnd - BigInt(end));
    const first: number = attackStart < 0n ? 0 : Number(attackStart);
    const stop: number =
      releaseEnd > BigInt(sampleFrames) ? sampleFrames : Number(releaseEnd);
    work?.debit("operations", stop - first);
    work?.debit("traversed", 2 * (stop - first) * Float32Array.BYTES_PER_ELEMENT);
    for (let sample: number = first; sample < stop; ++sample) {
      const gain: number =
        sample < start
          ? policy.gain + difference * ((start - sample) / attack)
          : sample >= end
            ? policy.gain + difference * ((sample - end) / release)
            : policy.gain;
      envelope[sample] = Math.min(envelope[sample]!, gain);
    }
  }
  return envelope;
}
