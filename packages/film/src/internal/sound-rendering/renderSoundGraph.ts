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
        let turns: number = 0;
        let now: number = hz(0);
        for (let index: number = 0; index < length; ++index) {
          let value: number = 0;
          for (
            let order: number = 1;
            order <= harmonics.length && order * now < sampleRate / 2;
            ++order
          )
            value +=
              harmonics[order - 1]! *
              AutoMovieGeometryMath.sin(2 * Math.PI * order * turns);
          samples[index] = value;
          const next: number = hz(index + 1);
          turns = (turns + (now + next) / 2 / sampleRate) % 1;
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
