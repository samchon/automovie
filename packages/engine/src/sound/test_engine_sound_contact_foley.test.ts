import { AutoMovieEngineSound } from "@automovie/engine";
import type {
  AutoMovieAcousticMaterial,
  IAutoMovieCompiledShotSource,
  IAutoMovieDeriveProductionSoundPlan,
  IAutoMovieModel,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { productionSoundCompiled } from "../../../../test/src/support/engine/productionSoundCompiled";
import { productionSoundDigest } from "../../../../test/src/support/engine/productionSoundDigest";
import { productionSoundTimeline } from "../../../../test/src/support/engine/productionSoundTimeline";
import { shotContractFixture } from "../../../../test/src/support/engine/shotContractFixture";
import { contactFoleyFixture } from "../../../../test/src/support/engine/contactFoleyFixture";

/**
 * A contact's foley follows from what touched what, how large each body is and
 * how fast they met.
 *
 * Scenarios:
 *
 * 1. A 0.1 m glass cup moving down at 2 m/s onto a 1.2 m wooden table plans both
 *    participants with their classes and sizes and a 2 m/s impact speed.
 * 2. A still crate whose model declares no class plans as `soft` at its rest box
 *    times its node scale, with the 1 m/s unmeasured speed. A non-contact event
 *    plans no contact.
 * 3. Twice the impact speed mixes exactly twice every sample.
 * 4. A glass participant at half the size puts its strongest mode at twice the
 *    beam-law frequency.
 * 5. A metal participant rings on after a wooden one of the same size is gone.
 * 6. A contact stored without quantities renders as the soft 0.3 m, 1 m/s default,
 *    nonzero and identical across runs.
 * 7. When the shot records the cup landing on the table at 5 m/s, the planned
 *    impact takes that recorded velocity over the 2 m/s of the baked path; a
 *    record outside the contract window is ignored.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the participant data, recorded and estimated impact speeds, and rendered effects of size, material, speed and default contact data.
 * @evidence contracts/development/testing.md#behavioral-verification Plans real contact events from typed shot fixtures and renders contact plans through the public mixer. Reads the participants and compares the PCM amplitudes, modal frequencies and decay.
 * @evidence contracts/development/testing.md#independent-expectations The baked cup moves one metre in half a second and the recorded vector has magnitude 5 m/s. The free-free beam law gives the reference frequency and predicts the octave change when size halves. The default contact is compared with an explicit soft 0.3 m participant at 1 m/s.
 */
export function test_engine_sound_contact_foley(): void {
  const { eventOf, landing, node } = contactFoleyFixture;
  const base: IAutoMovieCompiledShotSource = productionSoundCompiled();
  const compiled: IAutoMovieCompiledShotSource = {
    ...base,
    eventSamples: [
      { id: "set-down", time: 0.5 },
      { id: "bump", time: 0.75 },
      { id: "arrive", time: 1 },
    ],
    scene: {
      ...base.scene,
      nodes: [
        node("cup", { x: 0, y: 1, z: -3 }, 1),
        node("table", { x: 0, y: 0, z: -3 }, 1),
        node("crate", { x: 1, y: 0, z: -3 }, 2),
      ],
    },
    models: [
      model("cup", { width: 0.06, height: 0.1, depth: 0.06 }, "glass"),
      model("table", { width: 1.2, height: 0.75, depth: 0.6 }, "wood"),
      model("crate", { width: 0.5, height: 0.4, depth: 0.3 }, undefined),
    ],
    shot: {
      ...base.shot,
      objectMotions: [
        {
          id: "cup-down",
          name: null,
          duration: 1,
          loop: "none",
          tracks: [
            {
              channel: { kind: "node", node: "cup", path: "translation" },
              times: [0, 0.5],
              values: [0, 1, -3, 0, 0, -3],
              interpolation: "linear",
            },
          ],
        },
      ],
    },
  };
  const contracts: IAutoMovieDeriveProductionSoundPlan.IProps["contracts"] =
    new Map([
      [
        "sound-shot",
        shotContractFixture("sound-shot", [
          {
            id: "set-down",
            kind: "contact",
            window: { from: 0.4, to: 0.6 },
            subjects: ["cup", "table"],
            predicates: [],
          },
          {
            id: "bump",
            kind: "contact",
            window: { from: 0.7, to: 0.8 },
            subjects: ["crate"],
            predicates: [],
          },
          {
            id: "arrive",
            kind: "arrival",
            window: { from: 0.9, to: 1.1 },
            subjects: ["table"],
            predicates: [],
          },
        ]),
      ],
    ]);
  const plan: IAutoMovieProductionSoundPlan =
    AutoMovieEngineSound.deriveProductionSoundPlan({
      timeline: productionSoundTimeline(),
      contracts,
      compiled: new Map([["sound-shot", compiled]]),
    });
  const setDown: IAutoMovieProductionSoundEvent.IContact | undefined = eventOf(
    plan,
    "set-down",
  ).contact;
  TestValidator.predicate(
    "the struck pair keeps its classes, sizes and approach speed",
    setDown !== undefined &&
      setDown.participants.length === 2 &&
      setDown.participants[0]!.subject === "cup" &&
      setDown.participants[0]!.material === "glass" &&
      nclose(setDown.participants[0]!.sizeMeters, 0.1, 1e-9) &&
      setDown.participants[1]!.subject === "table" &&
      setDown.participants[1]!.material === "wood" &&
      nclose(setDown.participants[1]!.sizeMeters, 1.2, 1e-9) &&
      nclose(setDown.impactSpeed, 2, 1e-6),
  );
  const bump: IAutoMovieProductionSoundEvent.IContact | undefined = eventOf(
    plan,
    "bump",
  ).contact;
  TestValidator.predicate(
    "an unclassed still body is soft at its scaled size and the unit speed",
    bump !== undefined &&
      bump.participants.length === 1 &&
      bump.participants[0]!.material === "soft" &&
      nclose(bump.participants[0]!.sizeMeters, 1, 1e-9) &&
      bump.impactSpeed === 1 &&
      eventOf(plan, "arrive").contact === undefined,
  );

  const slow: Float32Array = left(
    render([participant("glass", 0.1), participant("wood", 1.2)], 1),
  );
  const fast: Float32Array = left(
    render([participant("glass", 0.1), participant("wood", 1.2)], 2),
  );
  TestValidator.predicate(
    "amplitude is linear in impact speed",
    slow.some((value: number): boolean => value !== 0) &&
      slow.every((value: number, index: number): boolean =>
        nclose(fast[index]!, 2 * value, 1e-6),
      ),
  );

  const whole: Float32Array = left(render([participant("glass", 0.1)], 1));
  const half: Float32Array = left(render([participant("glass", 0.05)], 1));
  const low: number = glassFundamental(0.1);
  const high: number = glassFundamental(0.05);
  TestValidator.predicate(
    "half the size rings an octave higher",
    nclose(high, 2 * low, 1e-9) &&
      magnitude(whole, low) > magnitude(whole, high) &&
      magnitude(half, high) > magnitude(half, low),
  );

  const metal: Float32Array = left(render([participant("metal", 0.3)], 1));
  const wood: Float32Array = left(render([participant("wood", 0.3)], 1));
  TestValidator.predicate(
    "metal rings on after wood of the same size has died away",
    tailEnergy(metal) > 100 * tailEnergy(wood),
  );

  const legacy: Float32Array = left(render(undefined, 1));
  const replay: Float32Array = left(render(undefined, 1));
  const explicit: Float32Array = left(render([participant("soft", 0.3)], 1));
  TestValidator.predicate(
    "a contact stored without quantities plays the defined soft default",
    legacy.some((value: number): boolean => value !== 0) &&
      legacy.every(
        (value: number, index: number): boolean =>
          value === replay[index] && value === explicit[index],
      ),
  );

  const recorded: IAutoMovieProductionSoundPlan =
    AutoMovieEngineSound.deriveProductionSoundPlan({
      timeline: productionSoundTimeline(),
      contracts,
      compiled: new Map([
        [
          "sound-shot",
          {
            ...compiled,
            shot: {
              ...compiled.shot,
              events: [
                landing("early", 0.2, { x: 0, y: -9, z: 0 }),
                landing("landing", 0.5, { x: 0, y: -4, z: 3 }),
              ],
            },
          },
        ],
      ]),
    });
  TestValidator.predicate(
    "a recorded landing velocity outranks the baked path",
    nclose(eventOf(recorded, "set-down").contact!.impactSpeed, 5, 1e-12),
  );
}

/** Mix sample rate of every rendered plan. */
const SAMPLE_RATE: IAutoMovieProductionSoundPlan["sampleRate"] = 48_000;

function model(
  id: string,
  box: { width: number; height: number; depth: number },
  acoustic: AutoMovieAcousticMaterial | undefined,
): IAutoMovieModel {
  return {
    id: `${id}-model`,
    name: null,
    origin: "generated",
    parts: [
      {
        id: "body",
        name: null,
        geometry: { type: "primitive", shape: { type: "box", ...box } },
        material: "surface",
        attachedBone: null,
        transform: null,
      },
    ],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
    ...(acoustic === undefined ? {} : { acoustic }),
  };
}

function participant(
  material: AutoMovieAcousticMaterial,
  sizeMeters: number,
): IAutoMovieProductionSoundEvent.IContactParticipant {
  return { subject: material, material, sizeMeters };
}

/** One centred contact at film start with unit spatial gains. */
function render(
  participants:
    | IAutoMovieProductionSoundEvent.IContactParticipant[]
    | undefined,
  impactSpeed: number,
): Float32Array {
  return AutoMovieEngineSound.renderProductionSound({
    plan: {
      version: 1,
      inputFingerprint: productionSoundDigest,
      fps: 10,
      totalFrames: 30,
      sampleRate: SAMPLE_RATE,
      channels: 2,
      events: [
        {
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
          ...(participants === undefined
            ? {}
            : { contact: { participants, impactSpeed } }),
          seed: 1,
        },
      ],
      cues: [],
      dialogue: [],
    },
  }).pcm;
}

function left(pcm: Float32Array): Float32Array {
  return pcm.filter(
    (_value: number, index: number): boolean => index % 2 === 0,
  );
}

/**
 * First free-free beam mode of soda-lime glass, by the closed form (β₁² / 2π) ·
 * c · slenderness / (√12 · L), with β₁ = 4.730041, c = √(70 GPa / 2500 kg/m³)
 * and slenderness 0.05.
 */
function glassFundamental(sizeMeters: number): number {
  return (
    (4.730041 * 4.730041 * Math.sqrt(70e9 / 2500) * 0.05) /
    (2 * Math.PI * Math.sqrt(12) * sizeMeters)
  );
}

/** Discrete-time Fourier magnitude of the first 50 ms at `hz`. */
function magnitude(samples: Float32Array, hz: number): number {
  let real: number = 0;
  let imaginary: number = 0;
  for (let index: number = 0; index < SAMPLE_RATE * 0.05; ++index) {
    const phase: number = (2 * Math.PI * hz * index) / SAMPLE_RATE;
    real += samples[index]! * Math.cos(phase);
    imaginary -= samples[index]! * Math.sin(phase);
  }
  return Math.hypot(real, imaginary);
}

/** Energy from 0.25 s to 0.5 s after the impact. */
function tailEnergy(samples: Float32Array): number {
  let total: number = 0;
  for (
    let index: number = SAMPLE_RATE * 0.25;
    index < SAMPLE_RATE * 0.5;
    ++index
  )
    total += samples[index]! * samples[index]!;
  return total;
}
