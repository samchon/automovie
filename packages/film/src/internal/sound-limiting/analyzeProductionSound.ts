import type {
  IAutoMovieLoudnessMeter,
  IAutoMovieProductionSoundAnalysis,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { measureLoudnessState } from "../loudness-metering/measureLoudnessState";
import { pushLoudnessSamples } from "../loudness-metering/pushLoudnessSamples";
import { withLoudnessMeter } from "../loudness-metering/withLoudnessMeter";
import type { ISoundSampleClock } from "../sound-rendering/ISoundSampleClock";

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
  work?: IAutoMovieWorkObserver,
): IAutoMovieProductionSoundAnalysis {
  const { channels }: IAutoMovieProductionSoundPlan = plan;
  const sampleFrames: number = Math.floor(pcm.length / channels);
  const radius: number = plan.events.length === 0
    ? 0
    : Math.max(1, clock.at(1));
  const lastFrame: number = sampleFrames - 1;
  const eventStates: {
    readonly id: string;
    readonly expected: number;
    readonly start: number;
    readonly end: number;
    peakSample: number;
    peakValue: number;
  }[] = plan.events.map((event: IAutoMovieProductionSoundEvent) => {
    const expectedFrame: number =
      event.propagation?.boundary === "trimmed-at-segment"
        ? event.frame
        : (event.propagation?.arrivalFrame ?? event.frame);
    const expected: number = clock.at(expectedFrame);
    return {
      id: event.id,
      expected,
      start: Math.max(0, expected - radius),
      end: Math.min(lastFrame, expected + radius),
      peakSample: expected,
      peakValue: -1,
    };
  });
  const orderedEvents: typeof eventStates = eventStates
    .filter((entry): boolean => entry.start <= entry.end)
    .sort((a, b): number => a.start - b.start);
  const activeEvents: typeof eventStates = [];
  let nextEvent: number = 0;

  let peak: number = 0;
  let clipping: number = 0;
  let longestSilence: number = 0;
  let silence: number = 0;
  work?.debit("operations", sampleFrames * channels);
  work?.debit("traversed", sampleFrames * channels * pcm.BYTES_PER_ELEMENT);
  for (
    let frame: number = 0, base: number = 0;
    frame < sampleFrames;
    ++frame, base += channels
  ) {
    let maxSample: number = 0;
    for (let c: number = 0; c < channels; ++c) {
      const magnitude: number = Math.abs(pcm[base + c]!);
      if (magnitude > maxSample) maxSample = magnitude;
      if (magnitude > 1) ++clipping;
    }
    if (maxSample > peak) peak = maxSample;
    if (maxSample < SILENCE_PEAK_FLOOR) {
      if (++silence > longestSilence) longestSilence = silence;
    } else silence = 0;

    while (
      nextEvent < orderedEvents.length &&
      orderedEvents[nextEvent]!.start <= frame
    ) {
      activeEvents.push(orderedEvents[nextEvent]!);
      ++nextEvent;
    }
    for (let i: number = activeEvents.length - 1; i >= 0; --i) {
      const entry = activeEvents[i]!;
      if (maxSample > entry.peakValue) {
        entry.peakValue = maxSample;
        entry.peakSample = frame;
      }
      if (frame >= entry.end) {
        const tail = activeEvents.pop()!;
        if (i < activeEvents.length) activeEvents[i] = tail;
      }
    }
  }
  let measured: typeof measuredMaster = measuredMaster;
  if (measured === undefined) {
    measured = withLoudnessMeter(
      plan.layout?.speakers ?? channels,
      plan.sampleRate,
      true,
      work,
      (state) => {
        work?.debit("operations", pcm.length);
        work?.debit("traversed", pcm.byteLength);
        pushLoudnessSamples(state, pcm);
        return measureLoudnessState(state, true);
      },
    );
  }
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
    eventAlignment: eventStates.map(
      (entry): {
        id: string;
        expectedSeconds: number;
        peakSeconds: number;
        errorFrames: number;
        passed: boolean;
      } => {
        const errorFrames: number =
          (Math.abs(entry.peakSample - entry.expected) * numerator) /
          (plan.sampleRate * denominator);
        return {
          id: entry.id,
          expectedSeconds: entry.expected / plan.sampleRate,
          peakSeconds: entry.peakSample / plan.sampleRate,
          errorFrames,
          passed:
            entry.peakValue > SILENCE_PEAK_FLOOR &&
            errorFrames <= MAX_EVENT_ALIGNMENT_FRAMES,
        };
      },
    ),
  };
}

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
