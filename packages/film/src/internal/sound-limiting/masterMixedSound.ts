import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieProductionSoundAnalysis,
  IAutoMovieProductionSoundPlan,
  IAutoMovieRenderedProductionSound,
  IAutoMovieResult,
  IAutoMovieWorkObserver,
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
 * Bring a mixed PCM buffer and its loudness metadata to its integrated target
 * under its true-peak ceiling without requiring a prior analysis pass on the mix.
 */
export function masterMixedSound(
  rawPlan: IAutoMovieProductionSoundPlan,
  mix: Float32Array,
  loudness: IAutoMovieRenderedProductionSound["loudness"],
  work?: IAutoMovieWorkObserver,
): IAutoMovieResult<IAutoMovieRenderedProductionSound, IAutoMovieConstraintError> {
  if (!work) return master(rawPlan, mix, loudness);
  const releases: (() => void)[] = [];
  try {
    return master(rawPlan, mix, loudness, work, (bytes) => {
      releases.push(work.reserve(bytes));
    });
  } finally {
    for (let i = releases.length - 1; i >= 0; --i) releases[i]!();
  }
}

function master(
  rawPlan: IAutoMovieProductionSoundPlan,
  mix: Float32Array,
  loudness: IAutoMovieRenderedProductionSound["loudness"],
  work?: IAutoMovieWorkObserver,
  reserve?: (bytes: number) => void,
): IAutoMovieResult<IAutoMovieRenderedProductionSound, IAutoMovieConstraintError> {
  // The mix has told what of the plan it left out.
  const plan: IAutoMovieProductionSoundPlan = settleSoundPlan(rawPlan, []);
  const { channels, layout, sampleRate }: IAutoMovieProductionSoundPlan = plan;
  const speakers: Parameters<typeof measureIntegratedLoudness>[2] = layout?.speakers ??
    channels;
  const heard: ILoudnessMeterState = createLoudnessMeterState(
    speakers,
    sampleRate,
    false,
    reserve,
  );
  work?.debit("operations", mix.length);
  work?.debit("traversed", mix.byteLength);
  pushLoudnessSamples(heard, mix);
  const mixLufs: number | null = integratedLoudnessOf(heard);
  if (mixLufs === null) work?.debit("traversed", 2 * mix.byteLength);
  let pcm: Float32Array = mixLufs === null
    ? mix.slice()
    : new Float32Array(mix.length);
  let gainDb: number = 0;
  let limiterGainDb: number = 0;
  const peaks: ITruePeaks = prepareTruePeaks(mix, channels, work, reserve);
  let peak: number = peaks.largest;
  let integratedLufs: number | null = mixLufs;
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
    let scratch: ILimitTruePeakProps["scratch"];
    /** At most the samples of the closest master and of the one in work. */
    const buffers: Float32Array[] = [pcm];
    function scale(factor: number, samples: Float32Array): void {
      work?.debit("operations", mix.length);
      work?.debit("traversed", 2 * mix.byteLength);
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
        work?.debit("attempts");
        const factor: number = powBinary64(10, gain / 20);
        if (factor * peaks.largest * LIMITER_BYPASS_MARGIN <= ceiling) {
          // Nothing but the gain changes, so the energies of the mix tell its loudness.
          const lufs: number | null = integratedLoudnessOf(heard, factor);
          return {
            miss: target - (lufs ?? -Infinity),
            gain, factor, lufs, limiterGain: 0, peak: factor * peaks.largest, samples: null,
          };
        }
        if (!scratch) {
          reserve?.((frames + 1 + lookAhead) * Float32Array.BYTES_PER_ELEMENT);
          reserve?.((lookAhead + 2) * Int32Array.BYTES_PER_ELEMENT);
          scratch = {
            required: new Float32Array(frames),
            held: new Float32Array(1 + lookAhead),
            deque: new Int32Array(lookAhead + 2),
          };
        }
        // The closest master keeps its samples, so it need not be made again.
        let samples: Float32Array | undefined = buffers.find((buffer): boolean =>
          buffer !== closest?.samples);
        if (samples === undefined) {
          // Exactly one of the two equally sized buffers leaves as the master.
          reserve?.(mix.byteLength);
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
        }, work);
        const lufs: number | null = measureIntegratedLoudness(
          samples,
          sampleRate,
          speakers,
          work,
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
    integratedLufs = chosen.lufs;
    peak = chosen.peak;
  }

  const analysis: IAutoMovieProductionSoundAnalysis = analyzeProductionSound(
    plan,
    pcm,
    prepareSoundSampleClock(plan),
    {
      integratedLufs,
      truePeakDbtp: peakDecibels(
        completeTruePeakMeasurement(pcm, peak, channels, work),
      ),
    },
    work,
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
