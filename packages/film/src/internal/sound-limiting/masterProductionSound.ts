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

import type { ILoudnessMeterState } from "../loudness-metering/ILoudnessMeterState";
import { createLoudnessMeterState } from "../loudness-metering/createLoudnessMeterState";
import { integratedLoudnessOf } from "../loudness-metering/integratedLoudnessOf";
import { measureIntegratedLoudness } from "../loudness-metering/measureIntegratedLoudness";
import { peakDecibels } from "../loudness-metering/peakDecibels";
import { pushLoudnessSamples } from "../loudness-metering/pushLoudnessSamples";
import { prepareSoundSampleClock } from "../sound-rendering/prepareSoundSampleClock";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { settleSoundPlan } from "../sound-rendering/settleSoundPlan";
import { TRUE_PEAK_LIMITER } from "./TRUE_PEAK_LIMITER";
import { analyzeProductionSound } from "./analyzeProductionSound";
import { completeTruePeakMeasurement } from "./completeTruePeakMeasurement";
import { limitTruePeak } from "./limitTruePeak";
import { measureTruePeakFrames } from "./measureTruePeakFrames";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Dimensionless multiplicative headroom factor (`1 + 1e-5`, `+0.000087 dB`)
 * absorbing float64-to-float32 quantization error when checking whether a
 * linearly scaled mix peak stays strictly under `ceiling` so the look-ahead
 * true-peak limiter can be bypassed without overshooting `ceilingDbtp`.
 */
const LIMITER_BYPASS_MARGIN: number = 1 + 1e-5;

/**
 * Bring a mix to its integrated loudness under its true-peak ceiling.
 *
 * The mix is measured, scaled by the gain that it lacks, limited and measured
 * again. A gain that needs no limiter scales the energies of the one measurement of
 * the mix, so its samples are written once at the end and weighted no second time.
 * What the limiter took is added to the gain until the master lies within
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
  const heard: ILoudnessMeterState = createLoudnessMeterState(
    speakers,
    sampleRate,
    false,
  );
  pushLoudnessSamples(heard, mix);
  const mixLufs: number | null = integratedLoudnessOf(heard);
  const pcm: Float32Array = mix.slice();
  let gainDb: number = 0;
  let limiterGainDb: number = 0;
  let measured: Parameters<typeof analyzeProductionSound>[3];
  if (mixLufs !== null) {
    const target: number = loudness.intent.integratedLufs;
    const lookAheadSeconds: number =
      loudness.intent.limiter?.attackSeconds ??
        TRUE_PEAK_LIMITER.lookAheadSeconds;
    const releaseSeconds: number =
      loudness.intent.limiter?.releaseSeconds ??
        TRUE_PEAK_LIMITER.releaseSeconds;
    const frames: number = mix.length / channels;
    const lookAhead: number = Math.round(lookAheadSeconds * sampleRate);
    const scratch: { required: Float32Array; held: Float32Array } = {
      required: new Float32Array(frames),
      held: new Float32Array(frames + lookAhead),
    };
    const ceiling: number = powBinary64(10, loudness.ceilingDbtp / 20);
    let peak: number = 0;
    for (let index: number = 0; index < mix.length; ++index) {
      const mag: number = Math.abs(mix[index]!);
      if (mag > peak) peak = mag;
    }
    // Measure the mix true peak once; any linear gain keeping scaled peak well
    // under the ceiling bypasses the limiter completely.
    const mixTruePeak: number = measureTruePeakFrames(
      mix,
      scratch.required,
      Number.POSITIVE_INFINITY,
      channels,
    );
    let finalLufs: number | null = null;
    let finalPeak: number = 0;
    /** The gain that the samples still have to take. The limiter alone writes them itself. */
    let owed: number | null = null as number | null;
    function scale(factor: number): void {
      for (let index: number = 0; index < mix.length; ++index)
        pcm[index] = mix[index]! * factor;
    }
    function master(gain: number): number {
      gainDb = gain;
      const factor: number = powBinary64(10, gain / 20);
      if (factor * mixTruePeak * LIMITER_BYPASS_MARGIN <= ceiling) {
        limiterGainDb = 0;
        finalPeak = factor * mixTruePeak;
        // Nothing but the gain changes, so the energies of the mix tell its loudness.
        finalLufs = integratedLoudnessOf(heard, factor);
        owed = factor;
      } else {
        scale(factor);
        owed = null;
        const limited: ReturnType<typeof limitTruePeak> = limitTruePeak({
          pcm,
          channels,
          sampleRate,
          ceilingDbtp: loudness.ceilingDbtp,
          lookAheadSeconds,
          releaseSeconds,
          scratch,
        });
        limiterGainDb = limited.gainDb;
        finalPeak = limited.peak;
        finalLufs = measureIntegratedLoudness(pcm, sampleRate, speakers);
      }
      return target - (finalLufs ?? -Infinity);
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
    let bestGainDb: number = gainDb;
    let bestAbsMiss: number = Math.abs(miss);
    let iterations: number = 1;
    while (
      Math.abs(miss) > loudness.intent.toleranceLu &&
      iterations < MAX_MASTER_ITERATIONS
    ) {
      if (miss * step < 0) largest = Math.abs(step) / 2;
      step = Math.max(-largest, Math.min(largest, miss));
      const next: number = Math.min(gainDb + step, highest);
      if (Math.abs(next - gainDb) < FINEST_STEP_DB) break;
      miss = master(next);
      const absMiss: number = Math.abs(miss);
      if (absMiss < bestAbsMiss) {
        bestAbsMiss = absMiss;
        bestGainDb = gainDb;
      }
      ++iterations;
    }
    // If the iteration cap ended on a worse iterate, restore the best master found.
    if (Math.abs(miss) > bestAbsMiss) master(bestGainDb);
    if (owed !== null) scale(owed);
    measured = {
      integratedLufs: finalLufs,
      truePeakDbtp: peakDecibels(
        completeTruePeakMeasurement(pcm, finalPeak, channels),
      ),
    };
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
  if (mixLufs === null)
    return {
      success: true,
      value,
      warnings: [{
        ...productionSoundFinding(
          "range",
          "$input.rendered.loudness.intent.integratedLufs",
          null,
          `${loudness.intent.integratedLufs} LUFS within ${loudness.intent.toleranceLu} LU.`,
          "No sound cleared the absolute loudness gate. The master retains the mix at its original gain.",
          "Keep the silence if intended, or add sustained sound above the gate.",
        ),
        severity: "warning",
      }],
    };
  if (
    analysis.integratedLoudness !== null &&
    Math.abs(analysis.integratedLoudness - loudness.intent.integratedLufs) <=
      loudness.intent.toleranceLu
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

/** Maximum gain-correction passes before returning the closest master. */
const MAX_MASTER_ITERATIONS: number = 32;

/** A gain step that no loudness meter can tell, in dB. */
const FINEST_STEP_DB: number = 0.001;
