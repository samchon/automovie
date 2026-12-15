import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieModelPart, IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieRenderSceneLayout, AutoMovieRenderThreeKind } from "@automovie/render";
import * as THREE from "three";

import { AutoMovieArchetypeEquineBreathing } from "../../animals/equine/AutoMovieArchetypeEquineBreathing";
import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { ofQuadrupedCarriage } from "../quadruped-placement/ofQuadrupedCarriage";
import { EQUINE_BREATHING_FLARE } from "./EQUINE_BREATHING_FLARE";
import { EQUINE_BREATHING_NOSTRILS } from "./EQUINE_BREATHING_NOSTRILS";
import { EQUINE_BREATHING_REST_DEPTH } from "./EQUINE_BREATHING_REST_DEPTH";
import { EQUINE_BREATHING_RIBCAGE } from "./EQUINE_BREATHING_RIBCAGE";
import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";
import { layerEquineBreathingArchetype } from "./layerEquineBreathingArchetype";
import { posedQuadrupedBarrel } from "./posedQuadrupedBarrel";
import { prepareClockEquineBreathing } from "./prepareClockEquineBreathing";
import { speciesQuadrupedArchetype } from "./speciesQuadrupedArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

describe("layerEquineBreathingArchetype", (): void => {
  const horse = requireArchetypeFixture(AutoMovieArchetypeHorse.create({ tack: "bare", tempo: 0 }, 29));
  const ride = readArchetypeOperation(AutoMovieArchetypeRide.along(horse, {
    start: { x: 0, z: 0, heading: 0 },
    startSpeed: 0,
    cruise: 1,
    endSpeed: 0,
    acceleration: 1,
    deceleration: 1,
    legs: [{ kind: "straight", length: 4 }],
  }));
  const breathing = requireArchetypeFixture(layerEquineBreathingArchetype(horse, ride, { gait: "walk" }));

  test("keeps the ride's plan, duration and instants", (): void => {
    assert.equal(breathing.plan, ride.plan);
    assert.equal(breathing.duration, ride.duration);
    assert.equal(breathing.instants, ride.instants);
  });

  test("breathes on the free resting clock at a walk", (): void => {
    const clock = prepareClockEquineBreathing([]);
    for (const t of [0, 0.7, 1.9, 2.5]) assert.deepEqual(breathing.breath(t), clock(t), `t = ${t}`);
  });

  test("holds the physical barrel and withers through ribcage expansion", (): void => {
    const base = ride.at(0).archetype;
    const swollen = breathing.at(0).archetype;
    const fixed: Set<string> = new Set([
      "trunk",
      "hindquarters",
      "withers",
      ...EQUINE_BREATHING_NOSTRILS,
    ]);
    assert.deepEqual(
      swollen.shapes().filter((shape: IAutoMoviePhysicalShape): boolean => fixed.has(shape.id)),
      base.shapes().filter((shape: IAutoMoviePhysicalShape): boolean => fixed.has(shape.id)),
    );
    assert.deepEqual(posedQuadrupedBarrel(swollen, "trunk"), posedQuadrupedBarrel(base, "trunk"));
  });

  const fitted = requireArchetypeFixture(AutoMovieArchetypeHorse.create({ tack: "saddle", tempo: 0 }, 29));
  const fittedRide = readArchetypeOperation(AutoMovieArchetypeRide.along(fitted, ride.plan));
  const layered = requireArchetypeFixture(AutoMovieArchetypeEquineBreathing.layer(fitted, fittedRide, { gait: "walk" }));
  const base = fittedRide.at(0).archetype;
  const swollen = layered.at(0).archetype;

  test("moves the outermost fully weighted coat vertex by the 4 mm rest swing", (): void => {
    const breath = layered.breath(0);
    assert.equal(breath.phase, 0);
    assert.equal(breath.depth, 0.004);
    const coat = base.parts.find((part) => part.id === "skin");
    assert.ok(coat?.geometry.type === "mesh");
    const { positions, partSkin } = coat.geometry.mesh;
    assert.ok(partSkin !== undefined);
    const joint = partSkin.joints.indexOf("ribcage-breathing");
    assert.ok(joint >= 0);
    let outer = -1;
    for (let vertex = 0; vertex < positions.length / 3; ++vertex)
      if (partSkin.boneIndices[4 * vertex] === joint && partSkin.weights[4 * vertex] === 1 &&
          (outer === -1 || positions[3 * vertex]! > positions[3 * outer]!))
        outer = vertex;
    assert.ok(outer !== -1);
    const original = AutoMovieRenderSceneLayout.buildModel(base).parts.get("skin")!;
    const expanded = AutoMovieRenderSceneLayout.buildModel(swollen).parts.get("skin")!;
    assert.ok(AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(original));
    assert.ok(AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(expanded));
    const growth = expanded.getVertexPosition(outer, new THREE.Vector3()).x
      - original.getVertexPosition(outer, new THREE.Vector3()).x;
    // The displayed rest buffers use float32 positions.
    assert.ok(Math.abs(growth - 0.004) < 1e-6);
  });

  test("swells the ribcage joint and moves the rigid fittings with it", (): void => {
    const carriers = ofQuadrupedCarriage(fitted, speciesQuadrupedArchetype(fitted));
    const ribcage: IAutoMovieModelPart | undefined =
      swollen.parts.find((part: IAutoMovieModelPart): boolean => part.id === EQUINE_BREATHING_RIBCAGE);
    const rest: IAutoMovieModelPart | undefined =
      base.parts.find((part: IAutoMovieModelPart): boolean => part.id === EQUINE_BREATHING_RIBCAGE);
    assert.ok(ribcage !== undefined && rest !== undefined && ribcage.transform !== null && rest.transform !== null);
    assert.equal(ribcage.geometry, rest.geometry);
    assert.deepEqual(ribcage.transform.translation, rest.transform.translation);
    assert.deepEqual(ribcage.transform.rotation, rest.transform.rotation);
    const section = AutoMovieArchetypeQuadruped.record(horse).barrel.trunk.section;
    const grown: IQuadrupedBarrelSection = {
      halfWidth: section.halfWidth * ribcage.transform.scale.x,
      halfDepth: section.halfDepth * ribcage.transform.scale.z,
    };
    assert.ok(Math.abs(grown.halfWidth - section.halfWidth - EQUINE_BREATHING_REST_DEPTH) <= 1e-12);
    assert.ok(Math.abs(grown.halfDepth - section.halfDepth - EQUINE_BREATHING_REST_DEPTH) <= 1e-12);
    assert.equal(ribcage.transform.scale.y, 1);
    // Both ribcage frames share translation and rotation, so carrying a point
    // from the rest frame to the swollen one scales it on the ribcage's axes.
    const { translation, rotation } = rest.transform;
    const growth: IAutoMovieVector3 = {
      x: ribcage.transform.scale.x / rest.transform.scale.x,
      y: ribcage.transform.scale.y / rest.transform.scale.y,
      z: ribcage.transform.scale.z / rest.transform.scale.z,
    };
    const fit = (point: IAutoMovieVector3): IAutoMovieVector3 => {
      const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.inverse(rotation),
        AutoMovieCoreVector3.subtract(point, translation),
      );
      return AutoMovieCoreVector3.add(
        translation,
        AutoMovieCoreQuaternion.rotateVector(rotation, { x: local.x * growth.x, y: local.y * growth.y, z: local.z * growth.z }),
      );
    };
    const spans: ReadonlySet<string> = new Set(
      base.spans.map((span: AutoMovieArchetypeSpan.ISpan): string => span.id),
    );
    let moved: number = 0;
    for (const [place, part] of base.parts.entries()) {
      const after: IAutoMovieModelPart | undefined = swollen.parts[place];
      assert.ok(after !== undefined);
      if (part.transform === null || after.transform === null || part.id === EQUINE_BREATHING_RIBCAGE) continue;
      if (spans.has(part.id)) {
        const state: AutoMovieArchetypeSpan.IState = requireArchetypeFixture(swollen.span(part.id));
        assert.ok(after.geometry.type === "primitive" && after.geometry.shape.type === "cylinder", part.id);
        assert.ok(Math.abs(after.geometry.shape.height - state.length) <= 1e-12, part.id);
        assert.ok(AutoMovieCoreVector3.distance(
          after.transform.translation,
          AutoMovieCoreVector3.scale(AutoMovieCoreVector3.add(state.from, state.to), 0.5),
        ) <= 1e-12, part.id);
        continue;
      }
      const shift: number = AutoMovieCoreVector3.distance(after.transform.translation, part.transform.translation);
      if (carriers.parts[place] === "trunk" && part.id !== "withers") {
        assert.ok(AutoMovieCoreVector3.distance(
          after.transform.translation, fit(part.transform.translation),
        ) <= 1e-12, part.id);
        assert.deepEqual(after.transform.rotation, part.transform.rotation);
        assert.deepEqual(after.transform.scale, part.transform.scale);
        if (shift > 0) ++moved;
      } else assert.equal(shift, 0, part.id);
    }
    assert.ok(moved > 0);
  });

  test("keeps every rest geometry, cell, mass and record through a stride and a recovery", (): void => {
    // A hard effort: the nostrils flare and the barrel swells deep, then both fall back to rest.
    const hard = requireArchetypeFixture(layerEquineBreathingArchetype(horse, ride, {
      gait: "walk",
      efforts: [{ from: 0, duration: ride.duration, rate: EQUINE_BREATHING_FLARE.rate, depth: 4 * EQUINE_BREATHING_REST_DEPTH }],
    }));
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
        assert.ok(AutoMovieCoreVector3.distance(after.transform.translation, part.transform.translation) <= 1e-12, part.id);
    }
  });

  test("reads an affordance through the breathing sample", (): void => {
    const saddled = requireArchetypeFixture(AutoMovieArchetypeHorse.create({ tack: "saddle", tempo: 0 }, 29));
    const saddledRide = readArchetypeOperation(AutoMovieArchetypeRide.along(saddled, {
      start: { x: 0, z: 0, heading: 0 },
      startSpeed: 0,
      cruise: 1,
      endSpeed: 0,
      acceleration: 1,
      deceleration: 1,
      legs: [{ kind: "straight", length: 4 }],
    }));
    const saddledBreathing = requireArchetypeFixture(layerEquineBreathingArchetype(saddled, saddledRide, { gait: "walk" }));
    const sample = saddledBreathing.at(0.4);
    const expected = AutoMovieArchetypeFrame.compose(sample.placement, sample.archetype.affordance("seat").frame);
    assert.ok(AutoMovieCoreVector3.distance(saddledBreathing.frame("seat", 0.4).translation, expected.translation) <= 1e-12);
  });
});
