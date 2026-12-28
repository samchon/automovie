import type {
  IAutoMovieFormationMotionState,
  IAutoMoviePopulationDesign,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPopulationFormation } from "./AutoMovieGeometryPopulationFormation";
import { AutoMovieGeometryPopulationRuntime } from "./AutoMovieGeometryPopulationRuntime";

describe("AutoMovieGeometryPopulationRuntime public API", (): void => {
  test("selectInstancePrototype selects weighted/explicit prototypes and reports empty tables", (): void => {
    const prototypes = [
      { id: "a", model: "box", weight: 1 },
      { id: "b", model: "cylinder", weight: 3 },
    ];
    const named = AutoMovieGeometryPopulationRuntime.selectInstancePrototype(
      { id: "p1", seed: 7, prototypes },
      0,
      "b",
    );
    assert.ok(named.success && named.value.id === "b");

    const weighted = AutoMovieGeometryPopulationRuntime.selectInstancePrototype(
      { id: "p1", seed: 7, prototypes },
      4,
    );
    assert.ok(weighted.success && (weighted.value.id === "a" || weighted.value.id === "b"));

    const empty = AutoMovieGeometryPopulationRuntime.selectInstancePrototype(
      { id: "p1", seed: 7, prototypes: [] },
      0,
    );
    assert.ok(!empty.success && empty.value === null);
  });

  test("populationInventory compiles multiple unrelated populations in code-unit order", (): void => {
    const designOf = (id: string, model: string): IAutoMoviePopulationDesign => ({
      id,
      model,
      count: 2,
      layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 2, z: 2 } },
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      seed: 3,
    });
    const result = AutoMovieGeometryPopulationRuntime.populationInventory({
      populations: [designOf("zeta", "crate"), designOf("alpha", "pillar")],
      projectionRadii: new Map([
        ["crate", 0.4],
        ["pillar", 0.3],
      ]),
    });
    assert.ok(result.success);
    assert.deepEqual(Object.keys(result.value), ["alpha", "zeta"]);
    assert.equal(result.value.alpha!.count, 2);
    assert.equal(result.value.zeta!.count, 2);
  });
});

describe("AutoMovieGeometryPopulationFormation public API", (): void => {
  test("selectFormationLod applies deadband hysteresis across unrelated LOD lists and rejects empty lists", (): void => {
    const lod = [
      { tier: "high" as const, minimumPixels: 100, deadband: 0.1 },
      { tier: "mid" as const, minimumPixels: 40, deadband: 0.1 },
      { tier: "low" as const, minimumPixels: 0, deadband: 0 },
    ];
    assert.equal(
      AutoMovieGeometryPopulationFormation.selectFormationLod({
        lod,
        projectedPixels: 120,
        previous: null,
      }).lod.tier,
      "high",
    );
    // Inside 10% deadband below 100 keeps previous "high" tier.
    assert.equal(
      AutoMovieGeometryPopulationFormation.selectFormationLod({
        lod,
        projectedPixels: 92,
        previous: "high",
      }).lod.tier,
      "high",
    );
    assert.equal(
      AutoMovieGeometryPopulationFormation.selectFormationLod({
        lod,
        projectedPixels: 10,
        previous: null,
      }).lod.tier,
      "low",
    );
    assert.throws(() =>
      AutoMovieGeometryPopulationFormation.selectFormationLod({
        lod: [],
        projectedPixels: 50,
        previous: null,
      }),
    );
  });

  test("rotate and transform helpers apply rigid formation motion across axes and boxes", (): void => {
    const rot90 = AutoMovieGeometryPopulationFormation.prepareRotateFormationLocalOffset(90);
    const turned = rot90({ x: 1, y: 2, z: 0 });
    assert.ok(Math.abs(turned.x) < 1e-12 && Math.abs(turned.y - 2) < 1e-12 && Math.abs(turned.z + 1) < 1e-12);

    const anchor = { x: 5, y: 0, z: -2 };
    const motion: IAutoMovieFormationMotionState = {
      translation: { x: 1, y: 3, z: -4 },
      facingOffsetDeg: 90,
      spacingScale: { lateral: 1, depth: 1 },
    };
    const pt = AutoMovieGeometryPopulationFormation.prepareTransformFormationPoint(
      { x: 7, y: 0, z: -2 },
      anchor,
      0,
    )(motion);
    assert.ok(Math.abs(pt.x - 6) < 1e-12 && Math.abs(pt.y - 3) < 1e-12 && Math.abs(pt.z + 8) < 1e-12);
    const batch = AutoMovieGeometryPopulationFormation.prepareTransformFormationPoints(
      anchor,
      0,
    )(motion)({ x: 7, y: 0, z: -2 });
    assert.ok(Math.abs(pt.x - batch.x) < 1e-12 && Math.abs(pt.y - batch.y) < 1e-12 && Math.abs(pt.z - batch.z) < 1e-12);

    const box = AutoMovieGeometryPopulationFormation.prepareTransformFormationBounds(
      { min: { x: 4, y: 0, z: -3 }, max: { x: 6, y: 2, z: -1 } },
      anchor,
      0,
    )(motion);
    assert.ok(Math.abs(box.min.x - 5) < 1e-12 && Math.abs(box.max.x - 7) < 1e-12);
    assert.ok(Math.abs(box.min.z + 7) < 1e-12 && Math.abs(box.max.z + 5) < 1e-12);
    assert.ok(box.min.x <= box.max.x && box.min.y <= box.max.y && box.min.z <= box.max.z);
    assert.ok(Math.abs(box.min.y - 3) < 1e-12 && Math.abs(box.max.y - 5) < 1e-12);
  });

  test("formationGroundRelief, slot position/rotation, hero composition, cadence segments, and slot motions hold across unrelated layouts", (): void => {
    const flatGround = {
      surface: {
        id: "slope",
        polygon: [
          { x: -10, z: -10 },
          { x: 10, z: -10 },
          { x: 10, z: 10 },
          { x: -10, z: 10 },
        ],
        height: { kind: "plane" as const, originHeight: 0, slopeX: 0.5, slopeZ: 0 },
        walkable: true,
      },
    };
    const formation = {
      id: "unit-a",
      seed: 1,
      count: 4,
      layout: { kind: "grid" as const, rows: 2, columns: 2, spacing: { x: 2, z: 2 } },
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      lean: 0.5,
      ground: [flatGround.surface],
    };

    // Relief relative to anchor over sloped surface and 0 with no ground.
    assert.ok(
      Math.abs(
        AutoMovieGeometryPopulationFormation.formationGroundRelief(formation, {
          x: 4,
          z: 0,
        }) - 2,
      ) < 1e-9,
    );
    assert.equal(
      AutoMovieGeometryPopulationFormation.formationGroundRelief(
        { anchor: { x: 0, y: 0, z: 0 } },
        { x: 4, z: 0 },
      ),
      0,
    );

    // Slot position and rotation over sloped ground vs out-of-range slot refusal.
    const posAt = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(formation);
    const p0 = posAt(0);
    const p1 = posAt(1);
    assert.notDeepEqual(p0, p1);
    assert.throws(() => posAt(99), RangeError);

    const rotAt = AutoMovieGeometryPopulationFormation.prepareFormationSlotRotation(formation);
    const q = rotAt({ x: 1, z: 0 });
    const qNorm: number = Math.hypot(q.x, q.y, q.z, q.w);
    assert.ok(Math.abs(qNorm - 1) < 1e-9);
    const qUpright = AutoMovieGeometryPopulationFormation.prepareFormationSlotRotation({
      facingDeg: 0,
      lean: 0,
    })({ x: 1, z: 0 });
    assert.ok(Math.abs(qUpright.w - 1) < 1e-9);

    // Hero transform composition preserves authored displacement and rotates yaw.
    const composeHero = AutoMovieGeometryPopulationFormation.prepareComposeFormationHeroTransform(
      {
        translation: { x: 1, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      { x: 0, y: 0, z: 0 },
      0,
    );
    const hero = composeHero(
      {
        translation: { x: 1.5, y: 0.2, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 2, y: 2, z: 2 },
      },
      {
        translation: { x: 3, y: 1, z: 0 },
        facingOffsetDeg: 90,
        spacingScale: { lateral: 1, depth: 1 },
      },
    );
    assert.deepEqual(hero.scale, { x: 2, y: 2, z: 2 });
    assert.ok(Math.abs(hero.translation.y - 1.2) < 1e-9);

    // Formation motion cadence segments (positive travel and empty for negative time).
    const cadence = AutoMovieGeometryPopulationFormation.prepareFormationMotionSegments(
      [
        {
          id: "move",
          formation: "unit-a",
          start: 0,
          end: 2,
          from: {
            translation: { x: 0, y: 0, z: 0 },
            facingOffsetDeg: 0,
            spacingScale: { lateral: 1, depth: 1 },
          },
          to: {
            translation: { x: 4, y: 0, z: 0 },
            facingOffsetDeg: 90,
            spacingScale: { lateral: 1, depth: 1 },
          },
          easing: "linear",
        },
      ],
      "unit-a",
    );
    const segs = cadence(2);
    assert.ok(segs.length >= 1 && Math.abs(segs[0]!.distance - 4) < 1e-9);
    assert.deepEqual(cadence(-1), []);

    // Slot motions reader returns displaced state for selected slot and identity for unselected slot.
    const slotReaders = AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotions(
      [
        {
          id: "cue-1",
          formation: "unit-a",
          slots: [1],
          start: 0,
          end: 2,
          from: { offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0, present: true },
          to: { offset: { x: 2, y: 0, z: 0 }, facingOffsetDeg: 30, present: true },
          easing: "linear",
        },
      ],
      "unit-a",
      [1],
    );
    const s1 = slotReaders(1)(1);
    assert.ok(Math.abs(s1.offset.x - 1) < 1e-9);
    const sUnselected = slotReaders(0)(1);
    assert.equal(sUnselected.offset.x, 0);
  });
});
