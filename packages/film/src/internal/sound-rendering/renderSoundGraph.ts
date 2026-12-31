import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieSoundNode,
  IAutoMovieEventSoundGraph,
  IAutoMovieRandom,
  IAutoMovieWorkObserver,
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
  work?: IAutoMovieWorkObserver,
  filters?: colourNoise.IFilters,
  releases?: (() => void)[],
): Float64Array {
  const whole: number = Math.round(graph.seconds * sampleRate);
  const length: number = Math.min(whole, limit);
  const stream: IAutoMovieRandom = noiseStream(seed);
  let noises: number = 0;

  // Iterative post-order evaluation over the declared sound graph, preserving
  // exact left-to-right noise stream allocation without JS call-stack recursion.
  type IFrame =
    | { readonly kind: "visit"; readonly node: AutoMovieSoundNode }
    | {
        readonly kind: "filter";
        readonly node: Extract<AutoMovieSoundNode, { readonly type: "filter" }>;
      }
    | {
        readonly kind: "gain";
        readonly node: Extract<AutoMovieSoundNode, { readonly type: "gain" }>;
      }
    | {
        readonly kind: "sum";
        readonly inputs: readonly AutoMovieSoundNode[];
        next: number;
        total?: Float64Array;
      };

  const stack: IFrame[] = [{ kind: "visit", node: graph.node }];
  const values: Float64Array[] = [];
  function allocate(): Float64Array {
    if (work && releases)
      releases.push(work.reserve(length * Float64Array.BYTES_PER_ELEMENT));
    return new Float64Array(length);
  }

  while (stack.length > 0) {
    const frame: IFrame = stack[stack.length - 1]!;
    if (frame.kind === "visit") {
      stack.pop();
      work?.debit("dependencies");
      const node: AutoMovieSoundNode = frame.node;
      switch (node.type) {
        case "noise": {
          const start: number = whole * noises++;
          work?.debit("operations", length);
          work?.debit("traversed", length * Float64Array.BYTES_PER_ELEMENT);
          const white: Float64Array = allocate();
          for (let index: number = 0; index < length; ++index)
            white[index] = seededNoise(stream, start + index);
          values.push(
            node.power ? colourNoise(white, node.power, sampleRate, filters ??= new Map(), work) : white,
          );
          break;
        }
        case "oscillator": {
          work?.debit("operations", length);
          work?.debit("traversed", length * Float64Array.BYTES_PER_ELEMENT);
          const samples: Float64Array = allocate();
          const curve = node.hz;
          let segNext: number = 0;
          const readHz = (
            sampleIndex: number,
          ): {
            readonly hz: number;
            readonly seg: number;
            readonly slopePerSample: number;
          } => {
            if (typeof curve === "number")
              return { hz: curve, seg: 0, slopePerSample: 0 };
            const time: number = sampleIndex / sampleRate;
            while (segNext < curve.length && curve[segNext]!.at <= time)
              ++segNext;
            const before = curve[Math.max(0, segNext - 1)]!;
            const after = curve[segNext] ?? before;
            const span: number = after.at - before.at;
            if (span > 0) {
              return {
                hz:
                  before.value +
                  ((after.value - before.value) * (time - before.at)) / span,
                seg: segNext,
                slopePerSample:
                  (after.value - before.value) / (span * sampleRate),
              };
            }
            return { hz: before.value, seg: segNext, slopePerSample: 0 };
          };
          const harmonics: readonly number[] = node.harmonics ?? [1];
          const harmonicCount: number = harmonics.length;
          const nyquist: number = sampleRate / 2;
          const twoPi: number = 2 * Math.PI;
          const chirpAnchor: number = Math.max(
            16,
            Math.floor(128 / Math.max(1, harmonicCount)),
          );
          let turns: number = 0;
          const cur = readHz(0);
          let now: number = cur.hz;
          let curSeg: number = cur.seg;
          let curSlope: number = cur.slopePerSample;
          let c1: number = 1;
          let s1: number = 0;
          let stepTurns: number = -1;
          let stepCos: number = 1;
          let stepSin: number = 0;
          let hasStep: boolean = false;
          let chirpSeg: number = -1;
          let ddCos: number = 1;
          let ddSin: number = 0;
          let hasChirp: boolean = false;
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
            const nxt = readHz(index + 1);
            const next: number = nxt.hz;
            const deltaTurns: number = (now + next) / 2 / sampleRate;
            turns = AutoMovieGeometryMath.addPositiveModulo(turns, deltaTurns, 1);
            const sameSegment: boolean = nxt.seg === curSeg;
            if (
              sameSegment &&
              curSlope === 0 &&
              next === now &&
              hasStep &&
              deltaTurns === stepTurns &&
              sinceAnchor < OSCILLATOR_REANCHOR_INTERVAL
            ) {
              const nextC1: number = c1 * stepCos - s1 * stepSin;
              const nextS1: number = s1 * stepCos + c1 * stepSin;
              c1 = nextC1;
              s1 = nextS1;
              ++sinceAnchor;
            } else if (
              sameSegment &&
              curSlope !== 0 &&
              hasChirp &&
              chirpSeg === curSeg &&
              sinceAnchor < chirpAnchor
            ) {
              const nextStepCos: number = stepCos * ddCos - stepSin * ddSin;
              const nextStepSin: number = stepSin * ddCos + stepCos * ddSin;
              stepCos = nextStepCos;
              stepSin = nextStepSin;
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
              if (sameSegment && curSlope === 0 && next === now && deltaTurns !== 0) {
                if (!hasStep || deltaTurns !== stepTurns) {
                  const stepPhase: number = twoPi * deltaTurns;
                  stepTurns = deltaTurns;
                  stepCos = AutoMovieGeometryMath.cos(stepPhase);
                  stepSin = AutoMovieGeometryMath.sin(stepPhase);
                  hasStep = true;
                }
                hasChirp = false;
              } else if (sameSegment && curSlope !== 0) {
                const stepPhase: number = twoPi * deltaTurns;
                stepCos = AutoMovieGeometryMath.cos(stepPhase);
                stepSin = AutoMovieGeometryMath.sin(stepPhase);
                if (!hasChirp || chirpSeg !== curSeg) {
                  const ddPhase: number = twoPi * (curSlope / sampleRate);
                  chirpSeg = curSeg;
                  ddCos = AutoMovieGeometryMath.cos(ddPhase);
                  ddSin = AutoMovieGeometryMath.sin(ddPhase);
                }
                hasChirp = true;
                hasStep = false;
              } else {
                hasStep = false;
                hasChirp = false;
              }
            }
            now = next;
            curSeg = nxt.seg;
            curSlope = nxt.slopePerSample;
          }
          values.push(samples);
          break;
        }
        case "filter":
          stack.push({ kind: "filter", node }, { kind: "visit", node: node.input });
          break;
        case "gain":
          stack.push({ kind: "gain", node }, { kind: "visit", node: node.input });
          break;
        case "sum": {
          if (node.inputs.length === 0) {
            values.push(allocate());
          } else {
            stack.push(
              { kind: "sum", inputs: node.inputs, next: 1 },
              { kind: "visit", node: node.inputs[0]! },
            );
          }
          break;
        }
      }
      continue;
    }

    if (frame.kind === "filter") {
      stack.pop();
      const inputSamples: Float64Array = values.pop()!;
      values.push(
        filterSound(
          inputSamples,
          frame.node,
          soundCurve(frame.node.hz, sampleRate),
          sampleRate,
          work,
        ),
      );
      continue;
    }

    if (frame.kind === "gain") {
      stack.pop();
      const inputSamples: Float64Array = values.pop()!;
      const gain: (index: number) => number = soundCurve(
        frame.node.gain,
        sampleRate,
      );
      work?.debit("operations", length);
      work?.debit("traversed", 2 * inputSamples.byteLength);
      for (let index: number = 0; index < length; ++index)
        inputSamples[index] = inputSamples[index]! * gain(index);
      values.push(inputSamples);
      continue;
    }

    // Sum frame: fold the just-computed child into `total`, then either visit
    // the next child or finish the sum.
    const childSamples: Float64Array = values.pop()!;
    work?.debit("operations", length);
    if (!frame.total) {
      // Keep the original addition to positive zero, including for a negative zero.
      work?.debit("traversed", 2 * childSamples.byteLength);
      for (let index: number = 0; index < length; ++index)
        childSamples[index] = 0 + childSamples[index]!;
      frame.total = childSamples;
    } else {
      const total = frame.total;
      try {
        work?.debit("traversed", 3 * total.byteLength);
        for (let index: number = 0; index < length; ++index)
          total[index] = total[index]! + childSamples[index]!;
      } finally {
        // Depth-first evaluation leaves the last child on top of the stack.
        if (work && releases) releases.pop()!();
      }
    }
    if (frame.next < frame.inputs.length) {
      const nextNode: AutoMovieSoundNode = frame.inputs[frame.next++]!;
      stack.push({ kind: "visit", node: nextNode });
    } else {
      stack.pop();
      values.push(frame.total);
    }
  }
  return values.pop()!;
}

/**
 * Re-anchor interval in samples for constant-frequency oscillator phase
 * rotation so cumulative drift stays near `1e-13`.
 */
const OSCILLATOR_REANCHOR_INTERVAL: number = 1024;
