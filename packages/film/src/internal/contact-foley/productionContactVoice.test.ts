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

/** The mix's Nyquist frequency at 48 kHz. */
const NYQUIST: number = 24_000;

function struck(
  material: IAutoMovieProductionSoundEvent.IContactParticipant["material"],
  sizeMeters: number,
  impactSpeed: number = 1,
): IAutoMovieProductionSoundEvent.IContact {
  return {
    participants: [{ subject: "struck", material, sizeMeters }],
    impactSpeed,
  };
}

/**
 * The lowest free-free mode of a beam of length L and thickness 0.05 L, from
 * the bar wave speed sqrt(E / rho) of soda-lime glass, 70 GPa at 2500 kg/m^3:
 * (beta_1^2 / 2 pi) c (0.05 L) / (sqrt(12) L^2), beta_1 = 4.730041.
 */
function glassFundamental(sizeMeters: number): number {
  return (
    (4.730041 * 4.730041 * Math.sqrt(70e9 / 2500) * 0.05) /
    (2 * Math.PI * Math.sqrt(12) * sizeMeters)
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
    // A 100 m wooden beam rings below 20 Hz in all four modes; a 1 mm glass
    // chip rings above 24 kHz in all four.
    for (const voice of [
      productionContactVoice(struck("wood", 100), NYQUIST),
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

  test("scales with impact speed, and a contact without quantities is the soft reference body at the reference speed", (): void => {
    assert.equal(productionContactVoice(struck("wood", 0.3, 2.5), NYQUIST).level, 2.5);
    assert.deepEqual(
      productionContactVoice(undefined, NYQUIST),
      productionContactVoice(struck("soft", 0.3), NYQUIST),
    );
    // Soft bodies thud at one size-independent mode.
    assert.deepEqual(
      productionContactVoice(struck("soft", 2), NYQUIST).modes,
      productionContactVoice(struck("soft", 0.02), NYQUIST).modes,
    );
  });
});
