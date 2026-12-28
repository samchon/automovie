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
import type { ILimitTruePeakProps } from "./ILimitTruePeakProps";
import type { ITruePeaks } from "./ITruePeaks";
import { TRUE_PEAK_LIMITER } from "./TRUE_PEAK_LIMITER";
import { analyzeProductionSound } from "./analyzeProductionSound";
import { completeTruePeakMeasurement } from "./completeTruePeakMeasurement";
import { limitTruePeak } from "./limitTruePeak";
import { prepareTruePeaks } from "./prepareTruePeaks";
import { settleMasterGain } from "./settleMasterGain";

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
 * `settleMasterGain` corrects the gain by what the limiter took until the master lies within
 * the tolerance of the plan, which one correction usually does. The peaks of the mix are
 * measured once for all gains. A master that the ceiling or silence keeps from its target is
 * given with a finding.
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
  let pcm: Float32Array = mixLufs === null
    ? mix.slice()
    : new Float32Array(mix.length);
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
    const ceiling: number = powBinary64(10, loudness.ceilingDbtp / 20);
    const peaks: ITruePeaks = prepareTruePeaks(mix, channels);
    let scratch: ILimitTruePeakProps["scratch"];
    /** At most the samples of the closest master and of the one in work. */
    const buffers: Float32Array[] = [pcm];
    function scale(factor: number, samples: Float32Array): void {
      for (let index: number = 0; index < mix.length; ++index)
        samples[index] = mix[index]! * factor;
    }
    const chosen: IMaster = settleMasterGain<IMaster>({
      first: target - mixLufs,
      // What lies 70 LU under the loudest sample is silence to the absolute gate,
      // so no gain above the one that lifts it to the ceiling adds a sound.
      highest: loudness.ceilingDbtp -
        (20 * AutoMovieGeometryMath.log(peaks.samplePeak)) / Math.LN10 +
        70,
      toleranceLu: loudness.intent.toleranceLu,
      master: (gain, closest): IMaster => {
        const factor: number = powBinary64(10, gain / 20);
        if (factor * peaks.largest * LIMITER_BYPASS_MARGIN <= ceiling) {
          // Nothing but the gain changes, so the energies of the mix tell its loudness.
          const lufs: number | null = integratedLoudnessOf(heard, factor);
          return {
            miss: target - (lufs ?? -Infinity),
            gain, factor, lufs, limiterGain: 0, peak: factor * peaks.largest, samples: null,
          };
        }
        scratch ??= {
          required: new Float32Array(frames),
          held: new Float32Array(frames + lookAhead),
        };
        // The closest master keeps its samples, so it need not be made again.
        let samples: Float32Array | undefined = buffers.find((buffer): boolean =>
          buffer !== closest?.samples);
        if (samples === undefined) {
          samples = new Float32Array(mix.length);
          buffers.push(samples);
        }
        scale(factor, samples);
        const limited: ReturnType<typeof limitTruePeak> = limitTruePeak({
          pcm: samples,
          channels,
          sampleRate,
          ceilingDbtp: loudness.ceilingDbtp,
          lookAheadSeconds,
          releaseSeconds,
          mix: { peaks, gain: factor },
          scratch,
        });
        const lufs: number | null = measureIntegratedLoudness(
          samples,
          sampleRate,
          speakers,
        );
        return {
          miss: target - (lufs ?? -Infinity),
          gain, factor, lufs, limiterGain: limited.gainDb, peak: limited.peak, samples,
        };
      },
    });
    if (chosen.samples) pcm = chosen.samples;
    else scale(chosen.factor, pcm);
    gainDb = chosen.gain;
    limiterGainDb = chosen.limiterGain;
    measured = {
      integratedLufs: chosen.lufs,
      truePeakDbtp: peakDecibels(
        completeTruePeakMeasurement(pcm, chosen.peak, channels),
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

/** A master at one gain. */
interface IMaster {
  /** What its loudness lacks to the target, in LU. */
  readonly miss: number;

  /** Its gain before the limiter, in dB. */
  readonly gain: number;

  /** That gain as a factor. */
  readonly factor: number;

  /** Its integrated loudness, or null below the gate. */
  readonly lufs: number | null;

  /** The smallest gain that the limiter applied, in dB. */
  readonly limiterGain: number;

  /** Its true peak, a linear amplitude. */
  readonly peak: number;

  /** Its samples, or null where only the factor separates them from the mix. */
  readonly samples: Float32Array | null;
}
