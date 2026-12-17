import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeCamel } from "../../animals/wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../animals/wildlife/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeDog } from "../../animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "../../animals/domestic/AutoMovieArchetypeDonkey";
import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeMule } from "../../animals/domestic/AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "../../animals/domestic/AutoMovieArchetypeOx";
import { AutoMovieArchetypePony } from "../../animals/equine/AutoMovieArchetypePony";
import { readQuadrupedJoints } from "../quadruped-anatomy/readQuadrupedJoints";
import { speciesQuadrupedArchetype } from "../quadruped-anatomy/speciesQuadrupedArchetype";
import { quadrupedAttachmentObservation } from "../test/archetypes/quadrupedAttachmentObservation";
import { prepareQuadrupedRidePose } from "./prepareQuadrupedRidePose";
import { ofQuadrupedCarriage } from "./ofQuadrupedCarriage";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

type EquidTack = Extract<AutoMovieArchetypeEquine.Tack, "saddle" | "harness" | "both" | "pack">;

describe("prepareQuadrupedRidePose", (): void => {
  const horse = requireArchetypeFixture(AutoMovieArchetypeHorse.create({ tack: "saddle" }, 41));
  const species = speciesQuadrupedArchetype(horse);
  const source = readQuadrupedJoints(horse);
  const prepared = requireArchetypeFixture(prepareQuadrupedRidePose(horse, ofQuadrupedCarriage(horse, species), source));
  const neutralGoals = {
    leftFore: { z: source.limbs.leftFore[4]!.z, lift: 0, fold: 0 },
    rightFore: { z: source.limbs.rightFore[4]!.z, lift: 0, fold: 0 },
    leftHind: { z: source.limbs.leftHind[4]!.z, lift: 0, fold: 0 },
    rightHind: { z: source.limbs.rightHind[4]!.z, lift: 0, fold: 0 },
  };

  test("keeps the branch across adjacent fore targets and closes a trailing hind", (): void => {
    const dog = requireArchetypeFixture(AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE }, 41));
    const rig = readQuadrupedJoints(dog);
    const solve = requireArchetypeFixture(prepareQuadrupedRidePose(
      dog, ofQuadrupedCarriage(dog, speciesQuadrupedArchetype(dog)), rig,
    ));
    const rest = {
      leftFore: { z: rig.limbs.leftFore[4]!.z, lift: 0, fold: 0 },
      rightFore: { z: rig.limbs.rightFore[4]!.z, lift: 0, fold: 0 },
      leftHind: { z: rig.limbs.leftHind[4]!.z, lift: 0, fold: 0 },
      rightHind: { z: rig.limbs.rightHind[4]!.z, lift: 0, fold: 0 },
    };
    for (const [z, lift, fold] of [[0.14633606280738867, 0, 0], [0.1575762377261195, 0.06, 25]] as const) {
      // The binary64 spacing throughout [1/8, 1/4) is 2^-55 metres.
      const read = (at: number) => readQuadrupedJoints(
        solve({ ...rest, leftFore: { z: at, lift, fold } }, 0, 0).sample(),
      ).limbs;
      const before = read(z);
      const after = read(z + 2 ** -55);
      for (const id of ["leftFore", "rightFore", "leftHind", "rightHind"] as const)
        for (const [index, point] of before[id].entries())
          assert.ok(AutoMovieCoreVector3.distance(point, after[id][index]!) < 1e-9, id);
    }
    const z: number = rest.leftHind.z - 0.25;
    const hind = solve({ ...rest, leftHind: { z, lift: 0, fold: 0 } }, 0, 0).sample();
    assert.ok(Math.abs(readQuadrupedJoints(hind).limbs.leftHind[4]!.z - z) < 1e-9);
  });

  test("a sagittal course cannot replace a spatial swing across pelvis turns", (): void => {
    const foot = source.limbs.leftHind[4]!;
    const planar = prepared(neutralGoals, 0, 0).key();
    for (const dx of [0.04, 0.14])
      for (const dz of [-0.5, 0, 0.5]) {
        const goals = {
          ...neutralGoals,
          leftHind: { x: foot.x + dx, z: foot.z + dz, lift: 0.08, fold: 25, load: 0 },
        };
        const direct = prepared(goals, 0, 0);
        const pose = direct.sample();
        for (const guide of [planar, direct.key()]) {
          const replay = prepared(goals, 0, 0, guide);
          assert.deepEqual(replay.frame("seat"), direct.frame("seat"));
          assert.deepEqual(replay.sample().parts, pose.parts);
        }
      }
  });

  test("emits a posed archetype matching the neutral seat frame and hindquarters motion", (): void => {
    const sample = prepared(neutralGoals, 0, 0);
    const posed = sample.sample();
    const fastSeat = sample.frame("seat");
    assert.ok(fastSeat !== undefined);
    assert.ok(
      AutoMovieCoreVector3.distance(
        fastSeat.translation,
        posed.affordance("seat").frame.translation,
      ) <= 1e-9,
    );
    const quarters = sample.quarters();
    assert.ok(AutoMovieCoreVector3.length(quarters.translation) <= 1e-6);
  });

  test("returns undefined from frame() for unknown contact ids and preserves the neutral model", (): void => {
    assert.equal(prepared(neutralGoals, 0, 0).frame("noSuchContact"), undefined);
    const liftedGoals = {
      ...neutralGoals,
      leftFore: { z: source.limbs.leftFore[4]!.z + 0.1, lift: 0.08, fold: 25 },
    };
    const lifted = prepared(liftedGoals, 5, 0).sample();
    assert.notEqual(lifted, horse);
    assert.equal(lifted.parts.length, horse.parts.length);
  });

  // Work-count guard on the lazily selected root: binding goals reads none of
  // them, the first frame or quarters read settles them once, and every later
  // frame and quarters read, in any order, reads no goal again. New goals
  // settle anew.
  test("settles a sample's goals once on first demand and never again across interleaved frame and quarters reads", (): void => {
    const LIMBS = ["leftFore", "rightFore", "leftHind", "rightHind"] as const;
    type Goals = typeof neutralGoals;
    function counted(goals: Goals): { view: Goals; reads: { count: number } } {
      const reads = { count: 0 };
      const view = {} as Goals;
      for (const limb of LIMBS)
        Object.defineProperty(view, limb, { enumerable: true, get: (): Goals[typeof limb] => {
          ++reads.count;
          return goals[limb];
        } });
      return { view, reads };
    }
    const lifted: Goals = {
      ...neutralGoals,
      leftFore: { z: source.limbs.leftFore[4]!.z + 0.1, lift: 0.08, fold: 25 },
    };
    for (const [goals, nod] of [[neutralGoals, 0], [lifted, 5], [neutralGoals, 0]] as const) {
      const { view, reads } = counted(goals);
      const bound = prepared(view, nod, 0);
      assert.equal(reads.count, 0);
      const seat = bound.frame("seat");
      const settled: number = reads.count;
      assert.ok(seat !== undefined && settled > 0);
      const quarters = bound.quarters();
      for (const id of ["seat", "noSuchContact", "seat"]) bound.frame(id);
      assert.equal(bound.quarters(), quarters);
      assert.deepEqual(bound.frame("seat"), seat);
      assert.equal(reads.count, settled);
      // The emitted model agrees with the fast seat frame of the same goals.
      const posed = bound.sample();
      assert.ok(AutoMovieCoreVector3.distance(seat.translation, posed.affordance("seat").frame.translation) <= 1e-9);
      const afterSample: number = reads.count;
      bound.frame("seat");
      bound.quarters();
      assert.equal(reads.count, afterSample);
    }
  });
});

describe("prepareQuadrupedRidePose across bodies", (): void => {
  const lead = { width: 0.02, thickness: 0.003, leadLength: 0.6, leadRadius: 0.004 };
  const equids = {
    horse: (tack: EquidTack) => requireArchetypeFixture(AutoMovieArchetypeHorse.create({ withersHeight: 1.615, tack, tempo: 0, stirrupDrop: 0.575 }, 43)),
    donkey: (tack: EquidTack) => requireArchetypeFixture(AutoMovieArchetypeDonkey.create({ withersHeight: 1.1262, tack, tempo: 0, stirrupDrop: 0.575 }, 43)),
    pony: (tack: EquidTack) => requireArchetypeFixture(AutoMovieArchetypePony.create({ breed: "connemara", tack, tempo: 0, stirrupDrop: 0.575 }, 43)),
    mule: (tack: EquidTack) => requireArchetypeFixture(AutoMovieArchetypeMule.create({ sex: "female", tack, tempo: 0, stirrupDrop: 0.575 }, 43)),
  } as const;

  for (const [name, create] of Object.entries(equids))
    for (const tack of ["saddle", "harness", "both", "pack"] as const)
      test(`keeps a ${name} under ${tack} attached, grounded at its goals and its reins in hand`, (): void => {
        const animal = create(tack);
        quadrupedAttachmentObservation(animal, speciesQuadrupedArchetype(animal), animal.dimensions.withersHeight!, 2, ["leftRein", "rightRein", "lead"]);
      });

  for (const cohort of ["pet", "show", "sled"] as const)
    test(`keeps a ${cohort} dog on its collar lead attached and grounded at its goals`, (): void => {
      const dog = requireArchetypeFixture(AutoMovieArchetypeDog.create({ mass: 22, cohort, tempo: 0, collar: lead }, 43));
      quadrupedAttachmentObservation(dog, speciesQuadrupedArchetype(dog), dog.dimensions.withersHeight!);
    });

  test("rests a capsule terminal on its whole rounded solid", (): void => {
    // Swapping each cylinder pastern for a capsule of the same bar extends it by one radius at each end.
    const dog = requireArchetypeFixture(AutoMovieArchetypeDog.create({ mass: 22, cohort: "pet", tempo: 0, collar: lead }, 43));
    const parts = dog.parts.map((part) => {
      if (!part.id.endsWith("Pastern")) return part;
      assert.ok(part.geometry.type === "primitive" && part.geometry.shape.type === "cylinder", part.id);
      return { ...part, geometry: { ...part.geometry, shape: { ...part.geometry.shape, type: "capsule" as const } } };
    });
    const rounded = dog.reposed(parts, dog.affordances.map((contact) => contact.frame));
    quadrupedAttachmentObservation(rounded, speciesQuadrupedArchetype(rounded), rounded.dimensions.withersHeight!);
  });

  for (const [name, create] of [
    ["ox", () => requireArchetypeFixture(AutoMovieArchetypeOx.create({ mass: 300, tempo: 0, lead }, 73))],
    ["camel", () => requireArchetypeFixture(AutoMovieArchetypeCamel.create({ mass: 450, tempo: 0, lead }, 73))],
    ["deer", () => requireArchetypeFixture(AutoMovieArchetypeDeer.create({ mass: 70, tempo: 0, lead }, 73))],
  ] as const)
    test(`keeps a led ${name} attached and grounded at its goals`, (): void => {
      const animal = create();
      quadrupedAttachmentObservation(animal, speciesQuadrupedArchetype(animal), animal.dimensions.withersHeight!);
    });
});
