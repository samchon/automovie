import { nclose } from "@automovie/config";
import type { IAutoMovieEventSound, IAutoMovieProductionSoundEvent } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { highFrequencyPole } from "../sound-propagation/highFrequencyPole";
import { mixEvent } from "./mixEvent";
import { renderEventSignal } from "./renderEventSignal";

const RATE = 48_000 as const;

/**
 * The left channel of one centred contact struck at sample 0. The last
 * energy window ends at half a second. Only the checks of every sample
 * need the full three seconds.
 */
function contact(
  participants: IAutoMovieProductionSoundEvent.IContactParticipant[],
  impactSpeed: number,
  strike?: IAutoMovieEventSound.IStrike,
  seconds: number = 0.5,
): Float32Array {
  const pcm: Float32Array = new Float32Array(seconds * RATE * 2);
  mixEvent(pcm, RATE, {
    id: "0:shot:hit",
    shot: "shot",
    event: "hit",
    kind: "contact",
    frame: 0,
    timeSeconds: 0,
    emitter: { x: 0, y: 0, z: -1 },
    listener: { x: 0, y: 0, z: 0 },
    distanceMeters: 1,
    memberCount: 1,
    spreadRadiusMeters: 0,
    densityGain: 1,
    pan: 0,
    attenuation: 1,
    contact: { participants, impactSpeed, ...(strike && { strike }) },
    seed: 1,
  }, (frame: number): number => {
    assert.equal(frame, 0);
    return 0;
  });
  return pcm.filter((_: number, index: number): boolean => index % 2 === 0);
}

function participant(
  material: IAutoMovieProductionSoundEvent.IContactParticipant["material"],
  length: number,
): IAutoMovieProductionSoundEvent.IContactParticipant {
  return { subject: "struck", material, edges: [length, 0.05 * length, 0.05 * length] };
}

/**
 * The lowest free-free beam mode of a glass bar of length L, thickness 0.05 L,
 * from soda-lime glass's 70 GPa and 2500 kg/m^3.
 */
function glassFundamental(length: number): number {
  return (
    (4.730041 * 4.730041 * Math.sqrt(70e9 / 2500) * 0.05) /
    (2 * Math.PI * Math.sqrt(12) * length)
  );
}

/** The magnitude of the first 50 ms at one frequency, by direct DFT. */
function magnitude(samples: Float32Array, hz: number): number {
  let real: number = 0;
  let imaginary: number = 0;
  for (let index: number = 0; index < RATE * 0.05; ++index) {
    const phase: number = (2 * Math.PI * hz * index) / RATE;
    real += samples[index]! * Math.cos(phase);
    imaginary -= samples[index]! * Math.sin(phase);
  }
  return Math.hypot(real, imaginary);
}

/** The energy between 0.25 s and 0.5 s after the strike. */
function tailEnergy(samples: Float32Array): number {
  let total: number = 0;
  for (let index: number = RATE * 0.25; index < RATE * 0.5; ++index)
    total += samples[index]! * samples[index]!;
  return total;
}

test("a contact rings linearly in its impact speed", (): void => {
  const slow: Float32Array = contact([participant("glass", 0.1), participant("wood", 1.2)], 1, undefined, 3);
  const fast: Float32Array = contact([participant("glass", 0.1), participant("wood", 1.2)], 2, undefined, 3);
  assert.ok(slow.some((value: number): boolean => value !== 0) &&
      slow.every((value: number, index: number): boolean =>
        nclose(fast[index]!, 2 * value, 1e-6),
      ), "amplitude is linear in impact speed");
});

test("a glass bar rings an octave higher at half the size", (): void => {
  const whole: Float32Array = contact([participant("glass", 0.1)], 1);
  const half: Float32Array = contact([participant("glass", 0.05)], 1);
  const low: number = glassFundamental(0.1);
  const high: number = glassFundamental(0.05);
  assert.ok(nclose(high, 2 * low, 1e-9) &&
      magnitude(whole, low) > magnitude(whole, high) &&
      magnitude(half, high) > magnitude(half, low), "half the size rings an octave higher");
});

test("a metal bar rings longer than a wooden one", (): void => {
  const metal: Float32Array = contact([participant("metal", 0.3)], 1);
  const wood: Float32Array = contact([participant("wood", 0.3)], 1);
  assert.ok(tailEnergy(metal) > 100 * tailEnergy(wood), "metal rings on after wood of the same size has died away");
});

test("a longer contact rings a mode by the spectrum of its pulse", (): void => {
  // The transform of (1 - cos(2 pi t / T)) / T is one at 0 Hz, a half at 1 / T
  // and zero at 2 / T, so a contact of 1 ms rings half of a mode of 1 kHz and a
  // contact of 2 ms none of it.
  const bell: IAutoMovieProductionSoundEvent.IContactParticipant = participant(
    { type: "modes", contactSeconds: 0.0005, modes: [{ hz: 1000, decaySeconds: 10, gain: 1 }] }, 1);
  const sharp: number = tailEnergy(contact([bell], 1));
  const half: number = tailEnergy(contact([bell], 1, { impulse: 1, seconds: 0.001 }));
  const none: number = tailEnergy(contact([bell], 1, { impulse: 1, seconds: 0.002 }));
  assert.ok(nclose(Math.sqrt(half / sharp), 0.5, 2e-3));
  assert.ok(Math.sqrt(none / sharp) < 2e-3);
  // The sound grows with the impulse, whatever the impact speed.
  const hard: number = tailEnergy(contact([bell], 5, { impulse: 3, seconds: 0.001 }));
  assert.ok(nclose(Math.sqrt(hard / half), 3, 1e-5));
});

test("a contact of which no body is known is silent, however hard it is", (): void => {
  assert.ok(contact([], 5, undefined, 3).every((value: number): boolean => value === 0));
  assert.equal(renderEventSignal({ ...event, kind: "contact" }, RATE, 100).length, 0);
});

test("an event plays its own recording and its own graph from its place", (): void => {
  const recording: Float32Array = Float32Array.from({ length: 100 }, (_: unknown, index: number): number => Math.sin(index));
  function heard(source: NonNullable<IAutoMovieEventSound["source"]>): Float32Array {
    const pcm: Float32Array = new Float32Array(400);
    const sounding: IAutoMovieProductionSoundEvent = { ...event, sound: { source } };
    mixEvent(pcm, RATE, sounding, (): number => 10, undefined, renderEventSignal(sounding, RATE, 190, recording));
    return pcm;
  }
  // The source is on the right, at a quarter of its level, for four members.
  const played: Float32Array = heard({ type: "recording", asset: "bell.wav", gain: 0.5 });
  const drawn: Float32Array = heard({ type: "graph", seconds: 50 / RATE, node: { type: "oscillator", hz: 1000 } });
  for (let index: number = 0; index < 200; ++index) {
    const at: number = index - 10;
    assert.ok(nclose(played[index * 2 + 1]!, at >= 0 && at < 100 ? 0.5 * 0.5 * Math.sin(at) : 0, 1e-6));
    assert.ok(nclose(drawn[index * 2 + 1]!, at >= 0 && at < 50 ? 0.5 * Math.sin((2 * Math.PI * 1000 * at) / RATE) : 0, 1e-6));
    assert.ok(nclose(played[index * 2]!, 0, 1e-6));
  }
});

const event: IAutoMovieProductionSoundEvent = {
  id: "a",
  shot: "entry",
  event: "arrival",
  kind: "arrival",
  frame: 0,
  timeSeconds: 0,
  emitter: { x: 1, y: 0, z: 0 },
  listener: { x: 0, y: 0, z: 0 },
  distanceMeters: 1,
  memberCount: 4,
  spreadRadiusMeters: 0,
  densityGain: 2,
  pan: 1,
  attenuation: 0.25,
  seed: 7,
};

test("adds a panned impulse to the existing mix at the last stereo tick, and nothing for an event that states no sound", (): void => {
  const pcm: Float32Array = Float32Array.of(1, -1, 0.25, 0.125);
  mixEvent(pcm, 48_000, event, (): number => 1);
  assert.deepEqual([...pcm], [1, -1, 0.25, 0.125]);
  // Four uncorrelated sources double the half-scale impulse before the
  // quarter-gain distance loss.
  mixEvent(pcm, 48_000, event, (): number => 1, undefined, Float64Array.of(0.5));
  assert.deepEqual([...pcm], [1, -1, 0.25, 0.375]);
});

test("uses the propagated arrival and gains and skips trimmed events before reading the clock", (): void => {
  const propagation: IAutoMovieProductionSoundEvent.IPropagation = {
    profile: "outdoors",
    arrivalFrame: 1,
    arrivalTimeSeconds: 1 / 48_000,
    distanceGain: 0.125,
    highFrequencyGain: 0.5,
    boundary: "carried-across-cut",
  };
  const signal: Float64Array = Float64Array.from({ length: 200 }, (_: unknown, index: number): number => 0.5 * Math.cos(index));
  const pcm: Float32Array = new Float32Array(4);
  mixEvent(pcm, 48_000, { ...event, pan: -1, propagation }, (frame: number): number => frame, undefined, signal);
  // The onset passes the filter by one minus its pole. Propagation replaces
  // the dry gain.
  const onset: number = Math.fround(0.125 * (1 - highFrequencyPole(0.5, 48_000)));
  assert.ok(Math.abs(pcm[2]! - onset) < 1e-7);
  assert.deepEqual([pcm[0], pcm[1], pcm[3]], [0, 0, 0]);
  // Bands that all lose half keep every sample of the dry sound at half its level.
  const [banded, dry]: [Float32Array, Float32Array] = [new Float32Array(400), new Float32Array(400)];
  const even: IAutoMovieProductionSoundEvent.IPropagation = { ...propagation, highFrequencyGain: null };
  mixEvent(dry, 48_000, { ...event, propagation: even }, (frame: number): number => frame, undefined, signal);
  mixEvent(banded, 48_000, { ...event, propagation: { ...even, bandGains: [{ hz: 500, gain: 0.5 }, { hz: 8000, gain: 0.5 }] } }, (frame: number): number => frame,
    undefined, signal);
  assert.ok(dry.some((value): boolean => value !== 0));
  assert.ok(banded.every((value, i): boolean => Math.abs(value - dry[i]! / 2) < 1e-7));
  const heard: number[] = [...pcm];
  mixEvent(pcm, 48_000, {
    ...event,
    propagation: { ...propagation, boundary: "trimmed-at-segment" },
  }, (): never => assert.fail("a trimmed source has no onset"));
  assert.deepEqual([...pcm], heard);
});

test("skips source synthesis and absorption for provably silent events while keeping audible events identical (#8315)", (): void => {
  let absorbCalls: number = 0;
  const countedAbsorb = (samples: Float64Array): Float64Array => {
    ++absorbCalls;
    return samples;
  };
  const pcm: Float32Array = new Float32Array(20);
  const contactEvent: IAutoMovieProductionSoundEvent = {
    ...event,
    kind: "contact",
    contact: { participants: [participant("glass", 0.1)], impactSpeed: 2 },
  };
  // 1) Past buffer end (room === 0): 0 absorb calls.
  mixEvent(pcm, RATE, contactEvent, () => 100, undefined, undefined, countedAbsorb);
  // 2) Zero attenuation / distanceGain: 0 absorb calls.
  mixEvent(pcm, RATE, { ...contactEvent, attenuation: 0 }, () => 0, undefined, undefined, countedAbsorb);
  // 3) Zero densityGain: 0 absorb calls.
  mixEvent(pcm, RATE, { ...contactEvent, densityGain: 0 }, () => 0, undefined, undefined, countedAbsorb);
  // 4) Zero stage channel gains: 0 absorb calls.
  const silentStage = {
    channels: 2,
    speakers: [],
    everywhere: Float64Array.of(0, 0),
    place: (_dir: unknown, out: Float64Array): void => {
      out[0] = 0;
      out[1] = 0;
    },
  };
  mixEvent(pcm, RATE, contactEvent, () => 0, silentStage, undefined, countedAbsorb);
  assert.equal(absorbCalls, 0);
  assert.ok(pcm.every((v) => v === 0));

  // Control: audible event executes absorb once and writes non-zero PCM.
  mixEvent(pcm, RATE, contactEvent, () => 0, undefined, Float64Array.of(0.5, 0.25), countedAbsorb);
  assert.equal(absorbCalls, 1);
  assert.ok(pcm.some((v) => v !== 0));
});
