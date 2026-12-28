import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieSoundNode,
  IAutoMovieEventSoundGraph,
  IAutoMovieRandom,
} from "@automovie/interface";

import { colourNoise } from "./colourNoise";
import { filterSound } from "./filterSound";
import { noiseStream } from "./noiseStream";
import { seededNoise } from "./seededNoise";
import { soundCurve } from "./soundCurve";

/**
 * Synthesize a sound graph, at most `limit` samples of it.
 *
 * An oscillator adds up its phase by the mean frequency of each two samples, so a
 * moving frequency makes no jump. Every noise node reads its own part of one
 * stream, in the order in which the graph lists them.
 */
export function renderSoundGraph(
  graph: IAutoMovieEventSoundGraph,
  sampleRate: number,
  seed: number,
  limit: number,
): Float64Array {
  const whole: number = Math.round(graph.seconds * sampleRate);
  const length: number = Math.min(whole, limit);
  const stream: IAutoMovieRandom = noiseStream(seed);
  let noises: number = 0;
  function render(node: AutoMovieSoundNode): Float64Array {
    switch (node.type) {
      case "noise": {
        const start: number = whole * noises++;
        const white: Float64Array = new Float64Array(length);
        for (let index: number = 0; index < length; ++index)
          white[index] = seededNoise(stream, start + index);
        return node.power ? colourNoise(white, node.power, sampleRate) : white;
      }
      case "oscillator": {
        const samples: Float64Array = new Float64Array(length);
        const hz: (index: number) => number = soundCurve(node.hz, sampleRate);
        const harmonics: readonly number[] = node.harmonics ?? [1];
        const harmonicCount: number = harmonics.length;
        const nyquist: number = sampleRate / 2;
        const twoPi: number = 2 * Math.PI;
        let turns: number = 0;
        let now: number = hz(0);
        let c1: number = 1;
        let s1: number = 0;
        let stepTurns: number = -1;
        let stepCos: number = 1;
        let stepSin: number = 0;
        let hasStep: boolean = false;
        let sinceAnchor: number = 0;
        for (let index: number = 0; index < length; ++index) {
          let value: number = 0;
          if (harmonicCount > 0 && now < nyquist) {
            value = harmonics[0]! * s1;
            if (harmonicCount > 1 && 2 * now < nyquist) {
              const twoC1: number = 2 * c1;
              let sPrev: number = 0;
              let sCurr: number = s1;
              for (
                let order: number = 2;
                order <= harmonicCount && order * now < nyquist;
                ++order
              ) {
                const sNext: number = twoC1 * sCurr - sPrev;
                value += harmonics[order - 1]! * sNext;
                sPrev = sCurr;
                sCurr = sNext;
              }
            }
          }
          samples[index] = value;
          const next: number = hz(index + 1);
          const deltaTurns: number = (now + next) / 2 / sampleRate;
          turns = (turns + deltaTurns) % 1;
          if (
            sinceAnchor < OSCILLATOR_REANCHOR_INTERVAL &&
            hasStep &&
            deltaTurns === stepTurns
          ) {
            const nextC1: number = c1 * stepCos - s1 * stepSin;
            const nextS1: number = s1 * stepCos + c1 * stepSin;
            c1 = nextC1;
            s1 = nextS1;
            ++sinceAnchor;
          } else {
            const phase: number = twoPi * turns;
            c1 = AutoMovieGeometryMath.cos(phase);
            s1 = AutoMovieGeometryMath.sin(phase);
            sinceAnchor = 0;
            if (next === now && deltaTurns !== 0) {
              if (!hasStep || deltaTurns !== stepTurns) {
                const stepPhase: number = twoPi * deltaTurns;
                stepTurns = deltaTurns;
                stepCos = AutoMovieGeometryMath.cos(stepPhase);
                stepSin = AutoMovieGeometryMath.sin(stepPhase);
                hasStep = true;
              }
            } else {
              hasStep = false;
            }
          }
          now = next;
        }
        return samples;
      }
      case "filter":
        return filterSound(
          render(node.input),
          node,
          soundCurve(node.hz, sampleRate),
          sampleRate,
        );
      case "gain": {
        const gain: (index: number) => number = soundCurve(
          node.gain,
          sampleRate,
        );
        return render(node.input).map(
          (value: number, index: number): number => value * gain(index),
        );
      }
      case "sum": {
        const total: Float64Array = new Float64Array(length);
        for (const input of node.inputs)
          for (const [index, value] of render(input).entries())
            total[index] =
            total[index]! + value;
        return total;
      }
    }
  }
  return render(graph.node);
}

/**
 * Re-anchor interval in samples for constant-frequency oscillator phase
 * rotation so cumulative drift stays near `1e-13`.
 */
const OSCILLATOR_REANCHOR_INTERVAL: number = 1024;
