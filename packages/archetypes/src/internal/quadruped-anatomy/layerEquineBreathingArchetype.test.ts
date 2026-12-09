import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { ofQuadrupedCarriage } from "../quadruped-placement/ofQuadrupedCarriage";
import { EQUINE_BREATHING_FLARE } from "./EQUINE_BREATHING_FLARE";
import { EQUINE_BREATHING_NOSTRILS } from "./EQUINE_BREATHING_NOSTRILS";
import { EQUINE_BREATHING_REST_DEPTH } from "./EQUINE_BREATHING_REST_DEPTH";
import { layerEquineBreathingArchetype } from "./layerEquineBreathingArchetype";
import { posedQuadrupedBarrel } from "./posedQuadrupedBarrel";
import { prepareClockEquineBreathing } from "./prepareClockEquineBreathing";
import { speciesQuadrupedArchetype } from "./speciesQuadrupedArchetype";

describe("layerEquineBreathingArchetype", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "bare", tempo: 0 }, 29);
  const ride = AutoMovieArchetypeRide.along(horse, {
    start: { x: 0, z: 0, heading: 0 },
    startSpeed: 0,
    cruise: 1,
    endSpeed: 0,
    acceleration: 1,
    deceleration: 1,
    legs: [{ kind: "straight", length: 4 }],
  });
  const breathing = layerEquineBreathingArchetype(horse, ride, { gait: "walk" });
  const carriers = ofQuadrupedCarriage(horse, speciesQuadrupedArchetype(horse));

  test("keeps the ride's plan, duration and instants", (): void => {
    assert.equal(breathing.plan, ride.plan);
    assert.equal(breathing.duration, ride.duration);
    assert.equal(breathing.instants, ride.instants);
  });

  test("breathes on the free resting clock at a walk", (): void => {
    const clock = prepareClockEquineBreathing([]);
    for (const t of [0, 0.7, 1.9, 2.5]) assert.deepEqual(breathing.breath(t), clock(t), `t = ${t}`);
  });

  test("swells the trunk's section and the trunk-carried parts outward by the full breath's depth", (): void => {
    // At t = 0 the breath is full: phase 0.
    const base = ride.at(0).archetype;
    const swollen = breathing.at(0).archetype;
    const trunk = swollen.parts.find((part: IAutoMovieModelPart): boolean => part.id === "trunk");
    const rest = base.parts.find((part: IAutoMovieModelPart): boolean => part.id === "trunk");
    assert.ok(trunk !== undefined && rest !== undefined && trunk.transform !== null && rest.transform !== null);
    // The trunk keeps its rest geometry and frame, scaled across its axis.
    assert.equal(trunk.geometry, rest.geometry);
    assert.deepEqual(trunk.transform.translation, rest.transform.translation);
    assert.deepEqual(trunk.transform.rotation, rest.transform.rotation);
    const section = AutoMovieArchetypeQuadruped.record(horse).barrel.trunk.section;
    const grown = posedQuadrupedBarrel(swollen, "trunk").section;
    assert.ok(Math.abs(grown.halfWidth - section.halfWidth - EQUINE_BREATHING_REST_DEPTH) <= 1e-12);
    assert.ok(Math.abs(grown.halfDepth - section.halfDepth - EQUINE_BREATHING_REST_DEPTH) <= 1e-12);
    assert.equal(trunk.transform.scale.y, 1);
    let moved: number = 0;
    for (const [place, part] of base.parts.entries()) {
      const after: IAutoMovieModelPart | undefined = swollen.parts[place];
      assert.ok(after !== undefined);
      if (part.transform === null || after.transform === null || part.id === "trunk") continue;
      const shift: number = AutoMovieEngineVector3.distance(after.transform.translation, part.transform.translation);
      if (carriers.parts[place] === "trunk") {
        assert.ok(shift <= EQUINE_BREATHING_REST_DEPTH + 1e-12, part.id);
        if (shift > 0) {
          assert.ok(Math.abs(shift - EQUINE_BREATHING_REST_DEPTH) <= 1e-12, part.id);
          ++moved;
        }
      } else assert.equal(shift, 0, part.id);
    }
    assert.ok(moved > 0);
  });

  test("keeps every rest geometry, cell, mass and record through a stride and a recovery", (): void => {
    // A hard effort: the nostrils flare and the barrel swells deep, then both fall back to rest.
    const hard = layerEquineBreathingArchetype(horse, ride, {
      gait: "walk",
      efforts: [{ from: 0, duration: ride.duration, rate: EQUINE_BREATHING_FLARE.rate, depth: 4 * EQUINE_BREATHING_REST_DEPTH }],
    });
    let flared: number = 0;
    for (let k = 0; k <= 40; k++) {
      const t: number = (ride.duration * k) / 40;
      const base = ride.at(t).archetype;
      const sample = hard.at(t).archetype;
      assert.equal(sample.convexCells, base.convexCells, `t = ${t}`);
      assert.equal(sample.record, base.record, `t = ${t}`);
      assert.equal(sample.masses, base.masses, `t = ${t}`);
      assert.deepEqual(sample.body, base.body, `t = ${t}`);
      for (const [place, part] of base.parts.entries()) {
        const after: IAutoMovieModelPart | undefined = sample.parts[place];
        assert.ok(after !== undefined);
        assert.equal(after.geometry, part.geometry, `${part.id} at t = ${t}`);
        if (EQUINE_BREATHING_NOSTRILS.includes(part.id) && after.transform !== null && after.transform.scale.x > 1) ++flared;
      }
    }
    assert.ok(flared > 0);
  });

  test("returns to the rest barrel at the empty half of the breath", (): void => {
    // Twelve breaths a minute: the breath is empty at 2.5 s.
    const base = ride.at(2.5).archetype;
    const empty = breathing.at(2.5).archetype;
    for (const [place, part] of base.parts.entries()) {
      const after: IAutoMovieModelPart | undefined = empty.parts[place];
      assert.ok(after !== undefined && (part.transform === null) === (after.transform === null));
      if (part.transform !== null && after.transform !== null)
        assert.ok(AutoMovieEngineVector3.distance(after.transform.translation, part.transform.translation) <= 1e-12, part.id);
    }
  });

  test("reads an affordance through the breathing sample", (): void => {
    const saddled = AutoMovieArchetypeHorse.create({ tack: "saddle", tempo: 0 }, 29);
    const saddledRide = AutoMovieArchetypeRide.along(saddled, {
      start: { x: 0, z: 0, heading: 0 },
      startSpeed: 0,
      cruise: 1,
      endSpeed: 0,
      acceleration: 1,
      deceleration: 1,
      legs: [{ kind: "straight", length: 4 }],
    });
    const saddledBreathing = layerEquineBreathingArchetype(saddled, saddledRide, { gait: "walk" });
    const sample = saddledBreathing.at(0.4);
    const expected = AutoMovieArchetypeFrame.compose(sample.placement, sample.archetype.affordance("seat").frame);
    assert.ok(AutoMovieEngineVector3.distance(saddledBreathing.frame("seat", 0.4).translation, expected.translation) <= 1e-12);
  });
});
