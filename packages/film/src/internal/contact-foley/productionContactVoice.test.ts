import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAcousticModes,
  IAutoMovieAcousticSubstance,
  IAutoMovieProductionSoundEvent,
} from "@automovie/interface";

import type { IProductionContactVoice } from "./IProductionContactVoice";
import { productionContactVoice } from "./productionContactVoice";
import { strikePulse } from "./strikePulse";
import { noiseStream } from "../sound-rendering/noiseStream";
import { prepareContactSampler } from "../sound-rendering/prepareContactSampler";
import { renderEventSignal } from "../sound-rendering/renderEventSignal";

/** The mix's Nyquist frequency at 48 kHz. */
const NYQUIST: number = 24_000;

/** A struck body with its three edges, or a bar of that length and a twentieth of it thick. */
function struck(
  material: IAutoMovieProductionSoundEvent.IContactParticipant["material"],
  size: number | IAutoMovieProductionSoundEvent.IContactParticipant["edges"],
  impactSpeed: number = 1,
): IAutoMovieProductionSoundEvent.IContact {
  const edges: IAutoMovieProductionSoundEvent.IContactParticipant["edges"] =
    typeof size === "number" ? [size, 0.05 * size, 0.05 * size] : size;
  return {
    participants: [{ subject: "struck", material, edges }],
    impactSpeed,
  };
}

/**
 * The lowest free-free mode of a beam of length L and thickness 0.05 L, from
 * the bar wave speed sqrt(E / rho) of soda-lime glass, 70 GPa at 2500 kg/m^3:
 * (beta_1^2 / 2 pi) c (0.05 L) / (sqrt(12) L^2), beta_1 = 4.730041.
 */
function glassFundamental(length: number): number {
  return (
    (4.730041 * 4.730041 * Math.sqrt(70e9 / 2500) * 0.05) /
    (2 * Math.PI * Math.sqrt(12) * length)
  );
}

describe("productionContactVoice", (): void => {
  test("rings a struck glass body at its beam fundamental, an octave higher at half the size", (): void => {
    const whole: IProductionContactVoice = productionContactVoice(struck("glass", 0.1), NYQUIST);
    const half: IProductionContactVoice = productionContactVoice(struck("glass", 0.05), NYQUIST);
    // The published modulus and density give the wave speed to four figures.
    assert.ok(nclose(whole.modes[0]!.hz / glassFundamental(0.1), 1, 1e-4));
    assert.ok(nclose(half.modes[0]!.hz, 2 * whole.modes[0]!.hz, 1e-9));
    // The modes rise with the beam roots and every one stays audible.
    assert.ok(whole.modes.every((mode, index): boolean =>
      mode.hz >= 20 && mode.hz < NYQUIST && (index === 0 || mode.hz > whole.modes[index - 1]!.hz)));
  });

  test("lasts until its slowest component has fallen by 60 dB, so metal rings on after wood", (): void => {
    for (const voice of [
      productionContactVoice(struck("metal", 0.3), NYQUIST),
      productionContactVoice(struck("wood", 0.3), NYQUIST),
    ]) {
      const slowest: number = Math.max(
        voice.burstSeconds,
        ...voice.modes.map((mode): number => mode.decaySeconds),
      );
      assert.ok(nclose(Math.exp(-voice.seconds / slowest), 1e-3, 1e-12));
    }
    // Steel's loss factor is a tenth of wood's at a comparable wave speed, so
    // its same-size body rings several times as long.
    assert.ok(productionContactVoice(struck("metal", 0.3), NYQUIST).seconds >
      5 * productionContactVoice(struck("wood", 0.3), NYQUIST).seconds);
  });

  test("drops modes below the audible band and at or above Nyquist, leaving the contact burst", (): void => {
    // A wooden slab of 100 m by 100 m rings below 20 Hz in all four modes; a 1 mm
    // glass chip rings above 24 kHz in all four.
    for (const voice of [
      productionContactVoice(struck("wood", [100, 100, 5]), NYQUIST),
      productionContactVoice(struck("glass", 0.001), NYQUIST),
    ]) {
      assert.deepEqual(voice.modes, []);
      assert.ok(nclose(voice.seconds, Math.log(1000) * voice.burstSeconds, 1e-15));
    }
  });

  test("rings a substance by its constants and a body by its own modes", (): void => {
    const glass: IAutoMovieAcousticSubstance = {
      type: "substance", youngsModulus: 70e9, density: 2500, lossFactor: 0.002, contactSeconds: 0.0002,
    };
    const voice: IProductionContactVoice = productionContactVoice(struck(glass, 0.1), NYQUIST);
    assert.ok(nclose(voice.modes[0]!.hz / glassFundamental(0.1), 1, 1e-12));
    assert.ok(nclose(voice.modes[0]!.decaySeconds * Math.PI * voice.modes[0]!.hz * 0.002, 1, 1e-12));
    // Twice as stout a bar rings an octave higher.
    const stout: IProductionContactVoice = productionContactVoice(struck({ ...glass, slenderness: 0.1 }, 0.1), NYQUIST);
    assert.ok(nclose(stout.modes[0]!.hz, 2 * voice.modes[0]!.hz, 1e-9));

    const bell: IAutoMovieAcousticModes = {
      type: "modes", contactSeconds: 0.0005,
      modes: [{ hz: 440, decaySeconds: 2, gain: 0.7 }, { hz: 30_000, decaySeconds: 1, gain: 0.3 }],
    };
    for (const size of [0.1, 3])
      assert.deepEqual(productionContactVoice(struck(bell, size), NYQUIST).modes, [bell.modes[0]]);
  });

  test("takes the level and the time of a declared strike from it", (): void => {
    const voice: IProductionContactVoice = productionContactVoice(
      { ...struck("wood", 0.3, 9), strike: { impulse: 4, seconds: 0.02 } }, NYQUIST);
    assert.equal(voice.level, 4);
    assert.equal(voice.burstSeconds, 0.02);
  });

  test("rings a bar, a pane and a block of one length by their widths and their thicknesses", (): void => {
    const [bar, pane, block] = ([[0.3, 0.02, 0.01], [0.3, 0.2, 0.01], [0.3, 0.2, 0.05]] as const).map(
      (edges): IProductionContactVoice => productionContactVoice(struck("glass", edges), NYQUIST));
    // The pane bends along its length as the bar does, and along its width 2.25 times higher.
    assert.ok(nclose(pane!.modes[0]!.hz, bar!.modes[0]!.hz, 1e-9));
    assert.ok(pane!.modes.some(({ hz }): boolean => nclose(hz / pane!.modes[0]!.hz, 2.25, 1e-12)));
    assert.ok(!bar!.modes.some(({ hz }): boolean => nclose(hz / bar!.modes[0]!.hz, 2.25, 1e-12)));
    assert.ok(nclose(block!.modes[0]!.hz, 5 * pane!.modes[0]!.hz, 1e-9));
    // Twice as large in every way, a pane rings an octave lower.
    const large: IProductionContactVoice = productionContactVoice(struck("glass", [0.6, 0.4, 0.02]), NYQUIST);
    assert.ok(nclose(2 * large.modes[0]!.hz, pane!.modes[0]!.hz, 1e-9));
  });

  test("scales with impact speed, and gives only the touch of ground, which does not ring", (): void => {
    assert.equal(productionContactVoice(struck("wood", 0.3, 2.5), NYQUIST).level, 2.5);
    const ground: IProductionContactVoice = productionContactVoice(struck("stone", null), NYQUIST);
    assert.deepEqual([ground.modes, ground.burstSeconds], [[], 0.0003]);
    // Soft bodies thud at one size-independent mode.
    assert.deepEqual(
      productionContactVoice(struck("soft", 2), NYQUIST).modes,
      productionContactVoice(struck("soft", 0.02), NYQUIST).modes,
    );
  });

  test("strikePulse rotation recurrence matches exact cosine pulse within 1e-13 and honours prefix limits", (): void => {
    const rate: number = 48_000;
    for (const count of [1, 2, 17, 1024, 2401]) {
      const pulse: Float64Array = strikePulse(
        { impulse: 1, seconds: count / rate },
        rate,
      );
      assert.equal(pulse.length, count);
      let sum: number = 0;
      let maxErr: number = 0;
      for (let i: number = 0; i < count; ++i) {
        const expected: number =
          count === 1
            ? 1
            : (1 - Math.cos((2 * Math.PI * (i + 0.5)) / count)) / count;
        maxErr = Math.max(maxErr, Math.abs(pulse[i]! - expected));
        sum += pulse[i]!;
        assert.ok(Object.is(pulse[i], pulse[count - 1 - i]), `symmetry at ${i}`);
      }
      assert.ok(maxErr < 1e-13, `count=${count} maxErr=${maxErr}`);
      assert.ok(Math.abs(sum - 1) < 1e-13, `count=${count} sum=${sum}`);

      // Prefix lengths 0, 1, and half+3 match the full pulse bit-for-bit.
      for (const prefixLen of [0, 1, Math.min(count, Math.ceil(count / 2) + 3)]) {
        const prefix: Float64Array = strikePulse(
          { impulse: 1, seconds: count / rate },
          rate,
          prefixLen,
        );
        assert.equal(prefix.length, prefixLen);
        for (let i: number = 0; i < prefixLen; ++i)
          assert.ok(Object.is(prefix[i], pulse[i]), `prefix ${prefixLen}[${i}]`);
      }
    }

    // renderEventSignal with limit = 0 or limit < P matches full render prefix exactly.
    const event: IAutoMovieProductionSoundEvent = {
      id: "0:shot:hit",
      shot: "shot",
      event: "hit",
      kind: "contact",
      frame: 0,
      timeSeconds: 0,
      emitter: { x: 0, y: 0, z: 0 },
      listener: { x: 0, y: 0, z: 0 },
      distanceMeters: 1,
      memberCount: 1,
      spreadRadiusMeters: 0,
      densityGain: 1,
      pan: 0,
      attenuation: 1,
      seed: 7,
      contact: {
        ...struck("wood", 0.3, 2),
        strike: { impulse: 1, seconds: 0.05 },
      },
    };
    const full: Float64Array = renderEventSignal(event, rate, 4096);
    // limit = 0 bypasses voice/pulse synthesis completely (0 participant reads).
    let participantReads: number = 0;
    const trackedParticipants = new Proxy(event.contact!.participants, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++participantReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    assert.equal(
      renderEventSignal(
        { ...event, contact: { ...event.contact!, participants: trackedParticipants } },
        rate,
        0,
      ).length,
      0,
    );
    assert.equal(participantReads, 0);
    for (const limit of [1, 16, 512]) {
      const partial: Float64Array = renderEventSignal(event, rate, limit);
      assert.equal(partial.length, limit);
      for (let i: number = 0; i < limit; ++i)
        assert.ok(Object.is(partial[i], full[i]), `limit=${limit}[${i}]`);
    }

    // Near-tied mode retirement indices and drive spanning the 1024 anchor at multiple rates
    // match full rendering bit-for-bit, and interleaved independent samplers stay isolated.
    for (const sr of [24_000, 48_000, 96_000]) {
      const spanStrike = { impulse: 1, seconds: 1100 / sr };
      const tiedEvent: IAutoMovieProductionSoundEvent = {
        ...event,
        contact: {
          ...struck(
            {
              type: "modes",
              contactSeconds: 0.001,
              modes: [
                { hz: 440, decaySeconds: 0.01, gain: 0.5 },
                { hz: 880, decaySeconds: 0.01 + 1e-16, gain: 0.5 },
              ],
            },
            0.2,
            1,
          ),
          strike: spanStrike,
        },
      };
      const fullSpan: Float64Array = renderEventSignal(tiedEvent, sr, 4096);
      for (const limit of [1, 1023, 1025, 1200]) {
        const prefix: Float64Array = renderEventSignal(tiedEvent, sr, limit);
        assert.equal(prefix.length, limit);
        for (let i: number = 0; i < limit; ++i)
          assert.ok(Object.is(prefix[i], fullSpan[i]), `sr=${sr} limit=${limit}[${i}]`);
      }
      // Interleaved independent prepareContactSampler readers across 1023..1025 and retirement tail.
      const voice = productionContactVoice(tiedEvent.contact!, sr / 2);
      const pulse = strikePulse(spanStrike, sr);
      const soloA = prepareContactSampler(voice, sr, noiseStream(7), pulse);
      const soloB = prepareContactSampler(voice, sr, noiseStream(19), pulse);
      const interA = prepareContactSampler(voice, sr, noiseStream(7), pulse);
      const interB = prepareContactSampler(voice, sr, noiseStream(19), pulse);
      const seqA: number[] = [];
      const seqB: number[] = [];
      for (let i: number = 0; i < 2048; ++i) {
        seqA.push(soloA(i));
        seqB.push(soloB(i));
      }
      for (let i: number = 0; i < 2048; ++i) {
        assert.ok(Object.is(interA(i), seqA[i]), `interA[${i}] sr=${sr}`);
        assert.ok(Object.is(interB(i), seqB[i]), `interB[${i}] sr=${sr}`);
      }
    }
  });
});
