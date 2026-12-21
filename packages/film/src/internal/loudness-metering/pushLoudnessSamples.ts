import { TRUE_PEAK_HALF_PHASE } from "../sound-limiting/TRUE_PEAK_HALF_PHASE";
import { TRUE_PEAK_QUARTER_PHASE } from "../sound-limiting/TRUE_PEAK_QUARTER_PHASE";
import { TRUE_PEAK_TAP_COUNT } from "../sound-limiting/TRUE_PEAK_TAP_COUNT";
import { TRUE_PEAK_THREE_QUARTER_PHASE } from "../sound-limiting/TRUE_PEAK_THREE_QUARTER_PHASE";
import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { K_WEIGHTING_STAGE1_A } from "./K_WEIGHTING_STAGE1_A";
import { K_WEIGHTING_STAGE1_B } from "./K_WEIGHTING_STAGE1_B";
import { K_WEIGHTING_STAGE2_A } from "./K_WEIGHTING_STAGE2_A";
import { LOUDNESS_SUB_BLOCK } from "./LOUDNESS_SUB_BLOCK";
import { advanceTruePeakRing } from "./advanceTruePeakRing";
import { weighKFilter } from "./weighKFilter";

export function pushLoudnessSamples(
  state: ILoudnessMeterState,
  samples: ArrayLike<number>,
): void {
  const history: Float64Array | null = state.history;
  const count: number = samples.length;
  if (state.channels === 2 && state.channel === 0 && (count & 1) === 0) {
    const filter: Float64Array = state.filter;
    const b0: number = K_WEIGHTING_STAGE1_B[0];
    const b1: number = K_WEIGHTING_STAGE1_B[1];
    const b2: number = K_WEIGHTING_STAGE1_B[2];
    const a1: number = K_WEIGHTING_STAGE1_A[1];
    const a2: number = K_WEIGHTING_STAGE1_A[2];
    const a21: number = K_WEIGHTING_STAGE2_A[1];
    const a22: number = K_WEIGHTING_STAGE2_A[2];
    let l0: number = filter[0]!;
    let l1: number = filter[1]!;
    let l2: number = filter[2]!;
    let l3: number = filter[3]!;
    let l4: number = filter[4]!;
    let l5: number = filter[5]!;
    let l6: number = filter[6]!;
    let l7: number = filter[7]!;
    let r0: number = filter[8]!;
    let r1: number = filter[9]!;
    let r2: number = filter[10]!;
    let r3: number = filter[11]!;
    let r4: number = filter[12]!;
    let r5: number = filter[13]!;
    let r6: number = filter[14]!;
    let r7: number = filter[15]!;
    let subBlockEnergy: number = state.subBlockEnergy;
    let totalEnergy: number = state.totalEnergy;
    let subBlockFrames: number = state.subBlockFrames;
    const subBlocks: number[] = state.subBlocks;
    if (history === null) {
      for (let index: number = 0; index < count; index += 2) {
        const xl: number = samples[index]!;
        const yl1: number = b0 * xl + b1 * l0 + b2 * l1 - a1 * l2 - a2 * l3;
        l1 = l0;
        l0 = xl;
        l3 = l2;
        l2 = yl1;
        const yl2: number = yl1 - 2 * l4 + l5 - a21 * l6 - a22 * l7;
        l5 = l4;
        l4 = yl1;
        l7 = l6;
        l6 = yl2;
        const el: number = yl2 * yl2;
        subBlockEnergy += el;
        totalEnergy += el;

        const xr: number = samples[index + 1]!;
        const yr1: number = b0 * xr + b1 * r0 + b2 * r1 - a1 * r2 - a2 * r3;
        r1 = r0;
        r0 = xr;
        r3 = r2;
        r2 = yr1;
        const yr2: number = yr1 - 2 * r4 + r5 - a21 * r6 - a22 * r7;
        r5 = r4;
        r4 = yr1;
        r7 = r6;
        r6 = yr2;
        const er: number = yr2 * yr2;
        subBlockEnergy += er;
        totalEnergy += er;

        if (++subBlockFrames === LOUDNESS_SUB_BLOCK) {
          subBlocks.push(subBlockEnergy / LOUDNESS_SUB_BLOCK);
          subBlockEnergy = 0;
          subBlockFrames = 0;
        }
      }
    } else {
      const q: Float64Array = TRUE_PEAK_QUARTER_PHASE;
      const h: Float64Array = TRUE_PEAK_HALF_PHASE;
      const t: Float64Array = TRUE_PEAK_THREE_QUARTER_PHASE;
      const cursor: Int32Array = state.cursor;
      const rightBase: number = TRUE_PEAK_TAP_COUNT * 2;
      let cL: number = cursor[0]!;
      let cR: number = cursor[1]!;
      let peak: number = state.peak;
      for (let index: number = 0; index < count; index += 2) {
        const xl: number = samples[index]!;
        const yl1: number = b0 * xl + b1 * l0 + b2 * l1 - a1 * l2 - a2 * l3;
        l1 = l0;
        l0 = xl;
        l3 = l2;
        l2 = yl1;
        const yl2: number = yl1 - 2 * l4 + l5 - a21 * l6 - a22 * l7;
        l5 = l4;
        l4 = yl1;
        l7 = l6;
        l6 = yl2;
        const el: number = yl2 * yl2;
        subBlockEnergy += el;
        totalEnergy += el;

        history[cL] = xl;
        history[cL + TRUE_PEAK_TAP_COUNT] = xl;
        if (++cL === TRUE_PEAK_TAP_COUNT) cL = 0;
        let qL: number = 0;
        let hL: number = 0;
        let tL: number = 0;
        for (let tap: number = 0; tap < TRUE_PEAK_TAP_COUNT; ++tap) {
          const x: number = history[cL + tap]!;
          qL += x * q[tap]!;
          hL += x * h[tap]!;
          tL += x * t[tap]!;
        }
        const axL: number = Math.abs(xl);
        if (axL > peak) peak = axL;
        const aqL: number = Math.abs(qL);
        if (aqL > peak) peak = aqL;
        const ahL: number = Math.abs(hL);
        if (ahL > peak) peak = ahL;
        const atL: number = Math.abs(tL);
        if (atL > peak) peak = atL;

        const xr: number = samples[index + 1]!;
        const yr1: number = b0 * xr + b1 * r0 + b2 * r1 - a1 * r2 - a2 * r3;
        r1 = r0;
        r0 = xr;
        r3 = r2;
        r2 = yr1;
        const yr2: number = yr1 - 2 * r4 + r5 - a21 * r6 - a22 * r7;
        r5 = r4;
        r4 = yr1;
        r7 = r6;
        r6 = yr2;
        const er: number = yr2 * yr2;
        subBlockEnergy += er;
        totalEnergy += er;

        history[rightBase + cR] = xr;
        history[rightBase + cR + TRUE_PEAK_TAP_COUNT] = xr;
        if (++cR === TRUE_PEAK_TAP_COUNT) cR = 0;
        const rStart: number = rightBase + cR;
        let qR: number = 0;
        let hR: number = 0;
        let tR: number = 0;
        for (let tap: number = 0; tap < TRUE_PEAK_TAP_COUNT; ++tap) {
          const x: number = history[rStart + tap]!;
          qR += x * q[tap]!;
          hR += x * h[tap]!;
          tR += x * t[tap]!;
        }
        const axR: number = Math.abs(xr);
        if (axR > peak) peak = axR;
        const aqR: number = Math.abs(qR);
        if (aqR > peak) peak = aqR;
        const ahR: number = Math.abs(hR);
        if (ahR > peak) peak = ahR;
        const atR: number = Math.abs(tR);
        if (atR > peak) peak = atR;

        if (++subBlockFrames === LOUDNESS_SUB_BLOCK) {
          subBlocks.push(subBlockEnergy / LOUDNESS_SUB_BLOCK);
          subBlockEnergy = 0;
          subBlockFrames = 0;
        }
      }
      cursor[0] = cL;
      cursor[1] = cR;
      state.peak = peak;
    }
    filter[0] = l0;
    filter[1] = l1;
    filter[2] = l2;
    filter[3] = l3;
    filter[4] = l4;
    filter[5] = l5;
    filter[6] = l6;
    filter[7] = l7;
    filter[8] = r0;
    filter[9] = r1;
    filter[10] = r2;
    filter[11] = r3;
    filter[12] = r4;
    filter[13] = r5;
    filter[14] = r6;
    filter[15] = r7;
    state.subBlockEnergy = subBlockEnergy;
    state.totalEnergy = totalEnergy;
    state.subBlockFrames = subBlockFrames;
    state.frames += count >>> 1;
    return;
  }
  for (let index: number = 0; index < count; ++index) {
    const x: number = samples[index]!;
    const weighted: number = weighKFilter(state.filter, state.channel, x);
    state.subBlockEnergy += weighted * weighted;
    state.totalEnergy += weighted * weighted;
    if (history !== null)
      state.peak = Math.max(
        state.peak,
        Math.abs(x),
        advanceTruePeakRing(history, state.cursor, state.channel, x),
      );
    if (++state.channel < state.channels) continue;
    state.channel = 0;
    ++state.frames;
    if (++state.subBlockFrames === LOUDNESS_SUB_BLOCK) {
      state.subBlocks.push(state.subBlockEnergy / LOUDNESS_SUB_BLOCK);
      state.subBlockEnergy = 0;
      state.subBlockFrames = 0;
    }
  }
}
