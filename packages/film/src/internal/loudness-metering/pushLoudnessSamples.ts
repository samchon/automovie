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

const TRUE_PEAK_L1_BOUND: number = ((): number => {
  let qSum: number = 0;
  let hSum: number = 0;
  let tSum: number = 0;
  for (let tap: number = 0; tap < TRUE_PEAK_TAP_COUNT; ++tap) {
    qSum += Math.abs(TRUE_PEAK_QUARTER_PHASE[tap]!);
    hSum += Math.abs(TRUE_PEAK_HALF_PHASE[tap]!);
    tSum += Math.abs(TRUE_PEAK_THREE_QUARTER_PHASE[tap]!);
  }
  return Math.max(qSum, hSum, tSum) * (1 + 1e-12);
})();

export function pushLoudnessSamples(
  state: ILoudnessMeterState,
  samples: ArrayLike<number>,
): void {
  const history: Float64Array | null = state.history;
  const count: number = samples.length;
  if (count === 0) return;

  if (state.channels === 2) {
    let start: number = 0;
    if (state.channel === 1) {
      const x: number = samples[0]!;
      const weighted: number = weighKFilter(state.filter, 1, x);
      state.subBlockEnergy += weighted * weighted;
      state.totalEnergy += weighted * weighted;
      if (history !== null)
        state.peak = Math.max(
          state.peak,
          Math.abs(x),
          advanceTruePeakRing(history, state.cursor, 1, x),
        );
      state.channel = 0;
      ++state.frames;
      if (++state.subBlockFrames === LOUDNESS_SUB_BLOCK) {
        state.subBlocks.push(state.subBlockEnergy / LOUDNESS_SUB_BLOCK);
        state.subBlockEnergy = 0;
        state.subBlockFrames = 0;
      }
      start = 1;
    }

    const pairCount: number = (count - start) >>> 1;
    const end: number = start + pairCount * 2;
    if (pairCount > 0) {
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

      for (let index: number = start; index < end; index += 2) {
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
      state.frames += pairCount;

      if (history !== null) {
        const q: Float64Array = TRUE_PEAK_QUARTER_PHASE;
        const h: Float64Array = TRUE_PEAK_HALF_PHASE;
        const t: Float64Array = TRUE_PEAK_THREE_QUARTER_PHASE;
        const cursor: Int32Array = state.cursor;
        const rightBase: number = TRUE_PEAK_TAP_COUNT * 2;
        let cL: number = cursor[0]!;
        let cR: number = cursor[1]!;
        let peak: number = state.peak;
        // Phase 0 is the sample itself, so the chunk's sample maximum gives an
        // immediate lower bound on `peak` before running any polyphase FIR.
        for (let index: number = start; index < end; ++index) {
          const mag: number = Math.abs(samples[index]!);
          if (mag > peak) peak = mag;
        }
        const prefixFrames: number = Math.min(
          pairCount,
          TRUE_PEAK_TAP_COUNT - 1,
        );
        const prefixEnd: number = start + prefixFrames * 2;
        for (let index: number = start; index < prefixEnd; index += 2) {
          const xl: number = samples[index]!;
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
          const aqL: number = Math.abs(qL);
          if (aqL > peak) peak = aqL;
          const ahL: number = Math.abs(hL);
          if (ahL > peak) peak = ahL;
          const atL: number = Math.abs(tL);
          if (atL > peak) peak = atL;

          const xr: number = samples[index + 1]!;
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
          const aqR: number = Math.abs(qR);
          if (aqR > peak) peak = aqR;
          const ahR: number = Math.abs(hR);
          if (ahR > peak) peak = ahR;
          const atR: number = Math.abs(tR);
          if (atR > peak) peak = atR;
        }

        if (pairCount >= TRUE_PEAK_TAP_COUNT) {
          const blockSize: number = 32;
          const windowBack: number = (TRUE_PEAK_TAP_COUNT - 1) * 2;
          for (
            let blockFrame: number = TRUE_PEAK_TAP_COUNT - 1;
            blockFrame < pairCount;
            blockFrame += blockSize
          ) {
            const blockEndFrame: number = Math.min(
              pairCount,
              blockFrame + blockSize,
            );
            const scanStart: number = start + blockFrame * 2 - windowBack;
            const scanEnd: number = start + blockEndFrame * 2;
            let blockMax: number = 0;
            for (let i: number = scanStart; i < scanEnd; ++i) {
              const mag: number = Math.abs(samples[i]!);
              if (mag > blockMax) blockMax = mag;
            }
            if (blockMax * TRUE_PEAK_L1_BOUND <= peak) continue;
            for (let f: number = blockFrame; f < blockEndFrame; ++f) {
              let idx: number = start + f * 2 - windowBack;
              let qL: number = 0;
              let hL: number = 0;
              let tL: number = 0;
              let qR: number = 0;
              let hR: number = 0;
              let tR: number = 0;
              for (let tap: number = 0; tap < TRUE_PEAK_TAP_COUNT; ++tap) {
                const xl: number = samples[idx]!;
                const xr: number = samples[idx + 1]!;
                idx += 2;
                const qt: number = q[tap]!;
                const ht: number = h[tap]!;
                const tt: number = t[tap]!;
                qL += xl * qt;
                hL += xl * ht;
                tL += xl * tt;
                qR += xr * qt;
                hR += xr * ht;
                tR += xr * tt;
              }
              const aqL: number = Math.abs(qL);
              if (aqL > peak) peak = aqL;
              const ahL: number = Math.abs(hL);
              if (ahL > peak) peak = ahL;
              const atL: number = Math.abs(tL);
              if (atL > peak) peak = atL;
              const aqR: number = Math.abs(qR);
              if (aqR > peak) peak = aqR;
              const ahR: number = Math.abs(hR);
              if (ahR > peak) peak = ahR;
              const atR: number = Math.abs(tR);
              if (atR > peak) peak = atR;
            }
          }

          // Restore exact ring buffer contents and cursors for the final 24 frames.
          const tailFrames: number = pairCount - prefixFrames;
          cL = (cL + tailFrames) % TRUE_PEAK_TAP_COUNT;
          cR = (cR + tailFrames) % TRUE_PEAK_TAP_COUNT;
          const tailStart: number = end - TRUE_PEAK_TAP_COUNT * 2;
          for (let k: number = 0; k < TRUE_PEAK_TAP_COUNT; ++k) {
            const slotL: number = (cL + k) % TRUE_PEAK_TAP_COUNT;
            const slotR: number = (cR + k) % TRUE_PEAK_TAP_COUNT;
            const xl: number = samples[tailStart + k * 2]!;
            const xr: number = samples[tailStart + k * 2 + 1]!;
            history[slotL] = xl;
            history[slotL + TRUE_PEAK_TAP_COUNT] = xl;
            history[rightBase + slotR] = xr;
            history[rightBase + slotR + TRUE_PEAK_TAP_COUNT] = xr;
          }
        }
        cursor[0] = cL;
        cursor[1] = cR;
        state.peak = peak;
      }
    }

    if (end < count) {
      const x: number = samples[end]!;
      const weighted: number = weighKFilter(state.filter, 0, x);
      state.subBlockEnergy += weighted * weighted;
      state.totalEnergy += weighted * weighted;
      if (history !== null)
        state.peak = Math.max(
          state.peak,
          Math.abs(x),
          advanceTruePeakRing(history, state.cursor, 0, x),
        );
      state.channel = 1;
    }
    return;
  }

  if (state.channels === 1) {
    const filter: Float64Array = state.filter;
    const b0: number = K_WEIGHTING_STAGE1_B[0];
    const b1: number = K_WEIGHTING_STAGE1_B[1];
    const b2: number = K_WEIGHTING_STAGE1_B[2];
    const a1: number = K_WEIGHTING_STAGE1_A[1];
    const a2: number = K_WEIGHTING_STAGE1_A[2];
    const a21: number = K_WEIGHTING_STAGE2_A[1];
    const a22: number = K_WEIGHTING_STAGE2_A[2];
    let s0: number = filter[0]!;
    let s1: number = filter[1]!;
    let s2: number = filter[2]!;
    let s3: number = filter[3]!;
    let s4: number = filter[4]!;
    let s5: number = filter[5]!;
    let s6: number = filter[6]!;
    let s7: number = filter[7]!;
    let subBlockEnergy: number = state.subBlockEnergy;
    let totalEnergy: number = state.totalEnergy;
    let subBlockFrames: number = state.subBlockFrames;
    const subBlocks: number[] = state.subBlocks;
    for (let index: number = 0; index < count; ++index) {
      const x: number = samples[index]!;
      const y1: number = b0 * x + b1 * s0 + b2 * s1 - a1 * s2 - a2 * s3;
      s1 = s0;
      s0 = x;
      s3 = s2;
      s2 = y1;
      const y2: number = y1 - 2 * s4 + s5 - a21 * s6 - a22 * s7;
      s5 = s4;
      s4 = y1;
      s7 = s6;
      s6 = y2;
      const e: number = y2 * y2;
      subBlockEnergy += e;
      totalEnergy += e;
      if (++subBlockFrames === LOUDNESS_SUB_BLOCK) {
        subBlocks.push(subBlockEnergy / LOUDNESS_SUB_BLOCK);
        subBlockEnergy = 0;
        subBlockFrames = 0;
      }
    }
    filter[0] = s0;
    filter[1] = s1;
    filter[2] = s2;
    filter[3] = s3;
    filter[4] = s4;
    filter[5] = s5;
    filter[6] = s6;
    filter[7] = s7;
    state.subBlockEnergy = subBlockEnergy;
    state.totalEnergy = totalEnergy;
    state.subBlockFrames = subBlockFrames;
    state.frames += count;

    if (history !== null) {
      const q: Float64Array = TRUE_PEAK_QUARTER_PHASE;
      const h: Float64Array = TRUE_PEAK_HALF_PHASE;
      const t: Float64Array = TRUE_PEAK_THREE_QUARTER_PHASE;
      const cursor: Int32Array = state.cursor;
      let c0: number = cursor[0]!;
      let peak: number = state.peak;
      for (let i: number = 0; i < count; ++i) {
        const mag: number = Math.abs(samples[i]!);
        if (mag > peak) peak = mag;
      }
      const prefixFrames: number = Math.min(count, TRUE_PEAK_TAP_COUNT - 1);
      for (let i: number = 0; i < prefixFrames; ++i) {
        const x: number = samples[i]!;
        history[c0] = x;
        history[c0 + TRUE_PEAK_TAP_COUNT] = x;
        if (++c0 === TRUE_PEAK_TAP_COUNT) c0 = 0;
        let q0: number = 0;
        let h0: number = 0;
        let t0: number = 0;
        for (let tap: number = 0; tap < TRUE_PEAK_TAP_COUNT; ++tap) {
          const v: number = history[c0 + tap]!;
          q0 += v * q[tap]!;
          h0 += v * h[tap]!;
          t0 += v * t[tap]!;
        }
        const aq0: number = Math.abs(q0);
        if (aq0 > peak) peak = aq0;
        const ah0: number = Math.abs(h0);
        if (ah0 > peak) peak = ah0;
        const at0: number = Math.abs(t0);
        if (at0 > peak) peak = at0;
      }
      if (count >= TRUE_PEAK_TAP_COUNT) {
        const blockSize: number = 32;
        const windowBack: number = TRUE_PEAK_TAP_COUNT - 1;
        for (
          let blockFrame: number = TRUE_PEAK_TAP_COUNT - 1;
          blockFrame < count;
          blockFrame += blockSize
        ) {
          const blockEndFrame: number = Math.min(count, blockFrame + blockSize);
          let blockMax: number = 0;
          for (let i: number = blockFrame - windowBack; i < blockEndFrame; ++i) {
            const mag: number = Math.abs(samples[i]!);
            if (mag > blockMax) blockMax = mag;
          }
          if (blockMax * TRUE_PEAK_L1_BOUND <= peak) continue;
          for (let f: number = blockFrame; f < blockEndFrame; ++f) {
            const base: number = f - windowBack;
            let q0: number = 0;
            let h0: number = 0;
            let t0: number = 0;
            for (let tap: number = 0; tap < TRUE_PEAK_TAP_COUNT; ++tap) {
              const v: number = samples[base + tap]!;
              q0 += v * q[tap]!;
              h0 += v * h[tap]!;
              t0 += v * t[tap]!;
            }
            const aq0: number = Math.abs(q0);
            if (aq0 > peak) peak = aq0;
            const ah0: number = Math.abs(h0);
            if (ah0 > peak) peak = ah0;
            const at0: number = Math.abs(t0);
            if (at0 > peak) peak = at0;
          }
        }
        c0 = (c0 + (count - prefixFrames)) % TRUE_PEAK_TAP_COUNT;
        const tailStart: number = count - TRUE_PEAK_TAP_COUNT;
        for (let k: number = 0; k < TRUE_PEAK_TAP_COUNT; ++k) {
          const slot: number = (c0 + k) % TRUE_PEAK_TAP_COUNT;
          const x: number = samples[tailStart + k]!;
          history[slot] = x;
          history[slot + TRUE_PEAK_TAP_COUNT] = x;
        }
      }
      cursor[0] = c0;
      state.peak = peak;
    }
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
