import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMasterProductionSound,
  IAutoMovieProductionSoundAnalysis,
  IAutoMovieRenderedProductionSound,
  IAutoMovieResult,
} from "@automovie/interface";

import { measureIntegratedLoudness } from "../loudness-metering/measureIntegratedLoudness";
import { peakDecibels } from "../loudness-metering/peakDecibels";
import { prepareSoundSampleClock } from "../sound-rendering/prepareSoundSampleClock";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { settleSoundPlan } from "../sound-rendering/settleSoundPlan";
import { TRUE_PEAK_LIMITER } from "./TRUE_PEAK_LIMITER";
import { analyzeProductionSound } from "./analyzeProductionSound";
import { completeTruePeakMeasurement } from "./completeTruePeakMeasurement";
import { limitTruePeak } from "./limitTruePeak";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Bring a mix to its integrated loudness under its true-peak ceiling.
 *
 * The mix is measured, scaled by the gain that it lacks, limited and measured
 * again. What the limiter took is added to the gain until the master lies within
 * the tolerance of the plan, which one correction usually does. A master that
 * the ceiling or silence keeps from its target is given with a finding.
 */
export function masterProductionSound(
  props: IAutoMovieMasterProductionSound.IProps,
): IAutoMovieResult<IAutoMovieRenderedProductionSound, IAutoMovieConstraintError> {
  const { loudness }: IAutoMovieRenderedProductionSound = props.rendered;
  const mix: Float32Array = props.rendered.pcm;
  // The mix has told what of the plan it left out.
  const plan: typeof props.plan = settleSoundPlan(props.plan, []);
  const { channels, layout, sampleRate }: typeof props.plan = plan;
  const speakers: Parameters<typeof measureIntegratedLoudness>[2] = layout?.speakers ??
    channels;
  const mixLufs: number | null = measureIntegratedLoudness(
    mix,
    sampleRate,
    speakers,
  );
  const pcm: Float32Array = mix.slice();
  let gainDb: number = 0;
  let limiterGainDb: number = 0;
  let measured: Parameters<typeof analyzeProductionSound>[3];
  if (mixLufs !== null) {
    const target: number = loudness.intent.integratedLufs;
    let peak: number = 0;
    for (const sample of mix) peak = Math.max(peak, Math.abs(sample));
    function master(gain: number): number {
      gainDb = gain;
      const factor: number = powBinary64(10, gain / 20);
      for (let index: number = 0; index < mix.length; ++index)
        pcm[index] = mix[index]! * factor;
      const limited: ReturnType<typeof limitTruePeak> = limitTruePeak({
        pcm,
        channels,
        sampleRate,
        ceilingDbtp: loudness.ceilingDbtp,
        lookAheadSeconds:
          loudness.intent.limiter?.attackSeconds ?? TRUE_PEAK_LIMITER.lookAheadSeconds,
        releaseSeconds:
          loudness.intent.limiter?.releaseSeconds ?? TRUE_PEAK_LIMITER.releaseSeconds,
      });
      limiterGainDb = limited.gainDb;
      const integratedLufs: number | null = measureIntegratedLoudness(
        pcm,
        sampleRate,
        speakers,
      );
      measured = {
        integratedLufs,
        truePeakDbtp: peakDecibels(
          completeTruePeakMeasurement(pcm, limited.peak, channels),
        ),
      };
      return target - (integratedLufs ?? -Infinity);
    }
    // What lies 70 LU under the loudest sample is silence to the absolute gate,
    // so no gain above the one that lifts it to the ceiling adds a sound.
    const highest: number =
      loudness.ceilingDbtp -
      (20 * AutoMovieGeometryMath.log(peak)) / Math.LN10 +
      70;
    // Quiet blocks that begin to count can throw the loudness past the target.
    // Each such turn halves the largest step, so the corrections end.
    let step: number = target - mixLufs;
    let largest: number = Infinity;
    let miss: number = master(Math.min(step, highest));
    while (Math.abs(miss) > loudness.intent.toleranceLu) {
      if (miss * step < 0) largest = Math.abs(step) / 2;
      step = Math.max(-largest, Math.min(largest, miss));
      const next: number = Math.min(gainDb + step, highest);
      if (Math.abs(next - gainDb) < FINEST_STEP_DB) break;
      miss = master(next);
    }
  }

  const analysis: IAutoMovieProductionSoundAnalysis = analyzeProductionSound(
    plan,
    pcm,
    prepareSoundSampleClock(plan),
    measured,
  );
  const value: IAutoMovieRenderedProductionSound = {
    pcm,
    analysis,
    loudness: { ...loudness, master: { mixLufs, gainDb, limiterGainDb } },
  };
  if (
    mixLufs === null ||
    (analysis.integratedLoudness !== null &&
      Math.abs(analysis.integratedLoudness - loudness.intent.integratedLufs) <=
        loudness.intent.toleranceLu)
  )
    return { success: true, value };
  return {
    success: false,
    value,
    errors: [
      productionSoundFinding(
        "range",
        "$input.rendered.loudness.intent.integratedLufs",
        analysis.integratedLoudness,
        `${loudness.intent.integratedLufs} LUFS within ${loudness.intent.toleranceLu} LU under ${loudness.ceilingDbtp} dBTP.`,
        `The master measures ${analysis.integratedLoudness?.toFixed(2) ?? "below the absolute gate"} LUFS after a ${gainDb.toFixed(2)} dB gain and true-peak limiting to ${loudness.ceilingDbtp} dBTP.`,
        "Give the mix more sustained sound, lower the target or raise the true-peak ceiling.",
      ),
    ],
  };
}

/** A gain step that no loudness meter can tell, in dB. */
const FINEST_STEP_DB: number = 0.001;
