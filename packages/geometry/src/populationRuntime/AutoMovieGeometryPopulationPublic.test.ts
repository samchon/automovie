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

  test("bounds work, probe reuse, and edit/undo parity across all formation and runtime public operations", (): void => {
    // 1. populationInventory & selectInstancePrototype: code-unit order, partial survival, work & edit/undo parity.
    for (const count of [8, 16]) {
      const prototypes = Array.from({ length: count }, (_, i) => ({
        id: `p${i}`,
        model: `m${i}`,
        weight: i + 1,
      }));
      let protoReads: number = 0;
      const observedProtos = new Proxy(prototypes, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++protoReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const drawA = AutoMovieGeometryPopulationRuntime.selectInstancePrototype(
        { id: "crowd", seed: 11, prototypes: observedProtos },
        3,
      );
      assert.equal(drawA.success, true);
      assert.ok(protoReads <= 3 * count);
      const drawEdit = AutoMovieGeometryPopulationRuntime.selectInstancePrototype(
        { id: "crowd", seed: 12, prototypes },
        3,
      );
      const drawUndo = AutoMovieGeometryPopulationRuntime.selectInstancePrototype(
        { id: "crowd", seed: 11, prototypes },
        3,
      );
      assert.deepEqual(drawUndo, drawA);
      assert.equal(drawEdit.success, true);

      const invMake = (spacingX: number) =>
        AutoMovieGeometryPopulationRuntime.populationInventory({
          populations: [
            {
              id: "b-unit",
              model: "crate",
              count,
              layout: { kind: "grid", rows: 2, columns: count / 2, spacing: { x: spacingX, z: 2 } },
              anchor: { x: 0, y: 0, z: 0 },
              facingDeg: 0,
              seed: 5,
            },
            {
              id: "a-unit",
              model: "crate",
              count,
              layout: { kind: "grid", rows: 2, columns: count / 2, spacing: { x: spacingX, z: 2 } },
              anchor: { x: 10, y: 0, z: 0 },
              facingDeg: 0,
              seed: 5,
            },
          ],
          projectionRadii: new Map([["crate", 0.4]]),
        });
      const invA = invMake(2);
      const invEdit = invMake(3);
      const invUndo = invMake(2);
      assert.equal(invA.success, true);
      assert.deepEqual(Object.keys(invA.value), ["a-unit", "b-unit"]);
      assert.notDeepEqual(invEdit.value, invA.value);
      assert.deepEqual(invUndo.value, invA.value);
    }

    // 2. prepareFormationMotionSegments & IFormationCadenceReader.prepareFold: O(1) add per query after 1-time prefix fold.
    for (const cueCount of [16, 32]) {
      let cueReads: number = 0;
      const rawCues = Array.from({ length: cueCount }, (_, i) => ({
        id: `c${String(i).padStart(3, "0")}`,
        formation: "unit-a",
        start: i * 2,
        end: i * 2 + 1,
        from: {
          translation: { x: i * 4, y: 0, z: 0 },
          facingOffsetDeg: 0,
          spacingScale: { lateral: 1, depth: 1 },
        },
        to: {
          translation: { x: (i + 1) * 4, y: 0, z: 0 },
          facingOffsetDeg: 0,
          spacingScale: { lateral: 1, depth: 1 },
        },
        easing: "linear" as const,
      }));
      const observedCues = new Proxy(rawCues, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++cueReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const cadence = AutoMovieGeometryPopulationFormation.prepareFormationMotionSegments(
        observedCues,
        "unit-a",
      );
      const readsAfterPrep: number = cueReads;
      assert.ok(readsAfterPrep > 0);
      let foldAdds: number = 0;
      const totalDistance = cadence.prepareFold(0, (acc, seg) => {
        ++foldAdds;
        return acc + seg.distance;
      });
      const addsDuringBuild: number = foldAdds;
      assert.ok(addsDuringBuild > 0);
      for (const probeTime of [0.5, cueCount - 0.5, cueCount * 2 - 0.5]) {
        foldAdds = 0;
        const d: number = totalDistance(probeTime);
        assert.ok(foldAdds <= 1, `expected <= 1 fold add per query, got ${foldAdds}`);
        const expected: number = cadence(probeTime).reduce((acc, s) => acc + s.distance, 0);
        assert.ok(Math.abs(d - expected) <= 1e-10);
      }
      assert.equal(cueReads, readsAfterPrep);

      // Edit/undo parity on cadence and fold.
      const restored = AutoMovieGeometryPopulationFormation.prepareFormationMotionSegments(
        rawCues,
        "unit-a",
      );
      assert.deepEqual(restored(cueCount - 0.5), cadence(cueCount - 0.5));
    }

    // 3. prepareSampleFormationMotion, IFormationMotionReader.{sample, prepareSlots}, IFormationSlots.{rest, prepareMember}.
    for (const cueCount of [8, 16]) {
      let motionReads: number = 0;
      const layoutA = { kind: "grid" as const, rows: 2, columns: 4, spacing: { x: 2, z: 2 } };
      const layoutB = { kind: "grid" as const, rows: 4, columns: 2, spacing: { x: 3, z: 3 } };
      const rawMotions = Array.from({ length: cueCount }, (_, i) => ({
        id: `m${String(i).padStart(2, "0")}`,
        formation: "unit-a",
        start: i * 2,
        end: i * 2 + 1,
        from: {
          translation: { x: i * 2, y: 0, z: 0 },
          facingOffsetDeg: 0,
          spacingScale: { lateral: 1, depth: 1 },
        },
        to: {
          translation: { x: (i + 1) * 2, y: 0, z: 0 },
          facingOffsetDeg: 10 * (i + 1),
          spacingScale: { lateral: 1, depth: 1 },
        },
        ...(i === 0 ? { layout: layoutB } : {}),
        easing: "linear" as const,
      }));
      const observedMotions = new Proxy(rawMotions, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++motionReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const reader = AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion(
        observedMotions,
        "unit-a",
      );
      const afterPrep: number = motionReads;
      const sampleMid = reader.sample(0.5);
      assert.deepEqual(reader(0.5), sampleMid.motion);
      assert.notEqual(sampleMid.arrangement, null);
      assert.ok(Math.abs(sampleMid.arrangement!.progress - 0.5) <= 1e-12);
      assert.equal(motionReads, afterPrep);

      const placement = {
        id: "unit-a",
        seed: 1,
        count: 8,
        layout: layoutA,
        anchor: { x: 0, y: 0, z: 0 },
        facingDeg: 0,
      };
      const slotsReader = reader.prepareSlots(placement);
      const rest0 = slotsReader.rest(0);
      const restReform = slotsReader.rest(0, { layout: layoutB, progress: 0.5 });
      const member0 = slotsReader.prepareMember(0, rest0);
      assert.deepEqual(member0(null), rest0);
      assert.deepEqual(member0(sampleMid.arrangement), restReform);
      assert.deepEqual(
        AutoMovieGeometryPopulationFormation.formationSlotPosition(placement, 0),
        rest0,
      );

      // Edit/undo parity on reader & slots.
      const freshReader = AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion(
        rawMotions,
        "unit-a",
      );
      assert.deepEqual(freshReader.sample(0.5), sampleMid);
      assert.deepEqual(freshReader.prepareSlots(placement).rest(0), rest0);
    }

    // 4. compileFormationStageMarks, prepareSampleFormationSlotMotion(s), preparePlaceFormationSlot,
    //    prepareFormationSlotPosition/Rotation, prepareRotateFormationLocalOffset,
    //    prepareTransformFormation{Point,Points,Bounds}, prepareComposeFormationHeroTransform,
    //    formationGroundRelief, selectFormationLod: probe reuse & edit/undo parity.
    const basePlacement = {
      id: "unit-b",
      seed: 2,
      count: 8,
      layout: { kind: "grid" as const, rows: 2, columns: 4, spacing: { x: 2, z: 2 } },
      anchor: { x: 1, y: 0, z: -1 },
      facingDeg: 30,
      heroes: [],
    };
    const marks = [
      { id: "set-1", start: 0, end: 2, easing: "linear" as const, marks: [{ slot: 0, lateral: 3, depth: 4 }] },
    ];
    const compiledA = AutoMovieGeometryPopulationFormation.compileFormationStageMarks(basePlacement, marks);
    const compiledEdit = AutoMovieGeometryPopulationFormation.compileFormationStageMarks(
      basePlacement,
      [{ ...marks[0]!, marks: [{ slot: 0, lateral: 5, depth: 4 }] }],
    );
    const compiledUndo = AutoMovieGeometryPopulationFormation.compileFormationStageMarks(basePlacement, marks);
    assert.equal(compiledA.success, true);
    assert.notDeepEqual(compiledEdit.value, compiledA.value);
    assert.deepEqual(compiledUndo.value, compiledA.value);

    const slotSingle = AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotion(
      compiledA.value,
      "unit-b",
      0,
    );
    const slotBatch = AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotions(
      compiledA.value,
      "unit-b",
      [0, 1],
    );
    assert.deepEqual(slotBatch(0)(1), slotSingle(1));
    assert.deepEqual(slotBatch(1)(1).offset, { x: 0, y: 0, z: 0 });

    const placeSlot = AutoMovieGeometryPopulationFormation.preparePlaceFormationSlot(
      basePlacement.anchor,
      basePlacement.facingDeg,
    );
    const unitState: IAutoMovieFormationMotionState = {
      translation: { x: 2, y: 0, z: 1 },
      facingOffsetDeg: 45,
      spacingScale: { lateral: 1.5, depth: 1.5 },
    };
    const atMotion = placeSlot(unitState);
    const p0 = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(basePlacement)(0);
    const placedA = atMotion({ position: p0, facingDeg: 30, member: slotSingle(1) });
    const placedB = atMotion({ position: p0, facingDeg: 30, member: slotSingle(1) });
    assert.deepEqual(placedA, placedB);

    const lod = [
      { tier: "high" as const, minimumPixels: 100, deadband: 0.1 },
      { tier: "low" as const, minimumPixels: 0, deadband: 0 },
    ];
    assert.equal(
      AutoMovieGeometryPopulationFormation.selectFormationLod({ lod, projectedPixels: 95, previous: "high" }).lod.tier,
      "high",
    );
    assert.equal(
      AutoMovieGeometryPopulationFormation.selectFormationLod({ lod, projectedPixels: 80, previous: "high" }).lod.tier,
      "low",
    );
    assert.equal(
      AutoMovieGeometryPopulationFormation.selectFormationLod({ lod, projectedPixels: 105, previous: "low" }).lod.tier,
      "low",
    );
    assert.equal(
      AutoMovieGeometryPopulationFormation.selectFormationLod({ lod, projectedPixels: 115, previous: "low" }).lod.tier,
      "high",
    );
  });
});
