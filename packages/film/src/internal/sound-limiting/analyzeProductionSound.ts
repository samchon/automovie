import type {
  IAutoMovieLoudnessMeter,
  IAutoMovieProductionSoundAnalysis,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { createLoudnessMeter } from "../loudness-metering/createLoudnessMeter";
import type { ISoundSampleClock } from "../sound-rendering/ISoundSampleClock";

/**
 * Linear full-scale sample-peak floor (`1e-5`, dimensionless amplitude =
 * `-100 dBFS`, below the 16-bit PCM quantization floor `-96.3 dBFS`) separating
 * silent frames and inaudible events from audible sound across normalized
 * `[-1, 1]` PCM.
 */
const SILENCE_PEAK_FLOOR: number = 1e-5;

/**
 * Maximum event peak offset in video frames (`1` frame, matching the `±1` frame
 * search radius `clock.at(1)` and well inside the ITU-R BT.1359 A/V sync
 * tolerance) for an audible event to pass alignment verification.
 */
const MAX_EVENT_ALIGNMENT_FRAMES: number = 1;

/**
 * Analyze the exact limited master and measure mixed peaks near expected
 * event times.
 *
 * Loudness and true peak come from the master loop or one BS.1770-5 meter pass.
 * The sample peak, the samples outside [−1, 1] and the longest run of frames
 * under {@link SILENCE_PEAK_FLOOR} (`-100 dBFS`) on every channel come from one
 * scan of the same samples.
 */
export function analyzeProductionSound(
  plan: IAutoMovieProductionSoundPlan,
  pcm: Float32Array,
  clock: ISoundSampleClock,
  measuredMaster?: Pick<
    IAutoMovieLoudnessMeter.IMeasurement,
    "integratedLufs" | "truePeakDbtp"
  >,
): IAutoMovieProductionSoundAnalysis {
  const { channels }: IAutoMovieProductionSoundPlan = plan;
  const sampleFrames: number = Math.floor(pcm.length / channels);
  function loudest(frame: number): number {
    let size: number = 0;
    for (let at: number = frame *
      channels; at < (frame +
      1) * channels; ++at)
      size = Math.max(size, Math.abs(pcm[at]!));
    return size;
  }
  let peak: number = 0;
  let clipping: number = 0;
  let longestSilence: number = 0;
  let silence: number = 0;
  for (let frame: number = 0; frame < sampleFrames; ++frame) {
    const maxSample: number = loudest(frame);
    if (maxSample > peak) peak = maxSample;
    if (maxSample > 1)
      for (let at: number = frame * channels; at < (frame + 1) * channels; ++at)
        if (Math.abs(pcm[at]!) > 1) ++clipping;
    if (maxSample < SILENCE_PEAK_FLOOR) {
      if (++silence > longestSilence) longestSilence = silence;
    } else silence = 0;
  }
  let measured: typeof measuredMaster = measuredMaster;
  if (measured === undefined) {
    const meter: IAutoMovieLoudnessMeter = createLoudnessMeter(
      plan.layout?.speakers ?? channels,
      plan.sampleRate,
    );
    meter.push(pcm);
    measured = meter.measure();
  }
  const radius: number = plan.events.length === 0
    ? 0
    : Math.max(1, clock.at(1));
  const { numerator, denominator } = clock.frameRate;
  return {
    version: 2,
    sampleRate: plan.sampleRate,
    sampleFrames,
    runtimeSeconds: sampleFrames / plan.sampleRate,
    integratedLoudness: measured.integratedLufs,
    truePeakDbtp: measured.truePeakDbtp,
    samplePeak: peak,
    clippingSamples: clipping,
    longestSilenceSeconds: longestSilence / plan.sampleRate,
    eventAlignment: plan.events.map(
      (
        event: IAutoMovieProductionSoundEvent,
      ): {
        id: string;
        expectedSeconds: number;
        peakSeconds: number;
        errorFrames: number;
        passed: boolean;
      } => {
        const expectedFrame: number =
          event.propagation?.boundary === "trimmed-at-segment"
            ? event.frame
            : (event.propagation?.arrivalFrame ?? event.frame);
        const expected: number = clock.at(expectedFrame);
        let peakSample: number = expected;
        let peakValue: number = -1;
        for (
          let sample: number = Math.max(0, expected - radius);
          sample <= Math.min(sampleFrames - 1, expected + radius);
          ++sample
        ) {
          const value: number = loudest(sample);
          if (value > peakValue) {
            peakValue = value;
            peakSample = sample;
          }
        }
        const errorFrames: number =
          (Math.abs(peakSample - expected) * numerator) /
          (plan.sampleRate * denominator);
        return {
          id: event.id,
          expectedSeconds: expected / plan.sampleRate,
          peakSeconds: peakSample / plan.sampleRate,
          errorFrames,
          passed:
            peakValue > SILENCE_PEAK_FLOOR &&
            errorFrames <= MAX_EVENT_ALIGNMENT_FRAMES,
        };
      },
    ),
  };
}
