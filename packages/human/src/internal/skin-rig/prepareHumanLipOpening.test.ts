import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { HUMAN_LIP_OPENING } from "./HUMAN_LIP_OPENING";
import type { IHumanJawRig } from "./IHumanJawRig";
import { prepareHumanLipOpening } from "./prepareHumanLipOpening";

describe("prepareHumanLipOpening", (): void => {
  test("closure-prepare guard: skips all prepare-time input reads across motion binding and vertex application, isolates caller mutations, and follows the cubic lip opening", (): void => {
    const baseMouth: IAutoMovieHumanOralAnatomy =
      createHumanSkinTubeFace().mouth;
    let mouthReads: number = 0;
    const trackedMouth: IAutoMovieHumanOralAnatomy = new Proxy(baseMouth, {
      get(
        target: IAutoMovieHumanOralAnatomy,
        prop: string | symbol,
      ): unknown {
        if (
          prop === "width" ||
          prop === "front" ||
          prop === "menton" ||
          prop === "subnasale" ||
          prop === "upper" ||
          prop === "lower" ||
          prop === "jaw"
        )
          ++mouthReads;
        return Reflect.get(target, prop, target);
      },
    });

    const frontM: number = baseMouth.front / 1000;
    const stomionM: number = baseMouth.stomion / 1000;
    const lowerM: number = baseMouth.lower / 1000;
    const halfWidthM: number = 0.024;
    // 7 vertices:
    // v0: left commissure (sides = 1, z = -halfWidthM)
    // v1: right commissure (sides = 1, z = +halfWidthM)
    // v2: central upper lip rim (sides = 1, z = 0)
    // v3: central lower lip rim (sides = -1, z = 0)
    // v4: half-width lateral lower lip (sides = -1, z = +0.5 * halfWidthM)
    // v5: excluded lining vertex (lining = 1)
    // v6: vermilion border at y = stomion - lower
    const rawPositions: number[] = [
      frontM, stomionM, -halfWidthM,
      frontM, stomionM, halfWidthM,
      frontM, stomionM, 0,
      frontM, stomionM, 0,
      frontM, stomionM, 0.5 * halfWidthM,
      frontM, stomionM, 0,
      frontM, stomionM - lowerM, 0,
    ];
    const rawSides: Int8Array = new Int8Array([1, 1, 1, -1, -1, 0, 0]);
    const rawLining: Uint8Array = new Uint8Array([0, 0, 0, 0, 0, 1, 0]);
    const origPivotX: number = baseMouth.jaw[0] / 1000;
    const origPivotY: number = baseMouth.jaw[1] / 1000;
    const rawPivot: number[] = [origPivotX, origPivotY, 0];

    function wrapTypedArray<T extends Int8Array | Uint8Array>(
      raw: T,
      onRead: () => void,
    ): T {
      return new Proxy(raw, {
        get(target: T, prop: string | symbol): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) onRead();
          const value: unknown = Reflect.get(target, prop, target);
          return typeof value === "function"
            ? (value as (...args: unknown[]) => unknown).bind(target)
            : value;
        },
      });
    }

    let posReads: number = 0;
    const trackedPositions: ArrayLike<number> = new Proxy(rawPositions, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++posReads;
        return Reflect.get(target, prop, target);
      },
    });
    let sideReads: number = 0;
    const trackedSides: Int8Array = wrapTypedArray(rawSides, (): void => {
      ++sideReads;
    });
    let liningReads: number = 0;
    const trackedLining: Uint8Array = wrapTypedArray(rawLining, (): void => {
      ++liningReads;
    });
    let pivotReads: number = 0;
    const trackedPivot: readonly number[] = new Proxy(rawPivot, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++pivotReads;
        return Reflect.get(target, prop, target);
      },
    });
    let contactCalls: number = 0;
    const lipContact = (_z: number): number => {
      ++contactCalls;
      return baseMouth.stomion;
    };
    const included: number[] = [];

    const bindOpening: ReturnType<typeof prepareHumanLipOpening> =
      prepareHumanLipOpening(
        trackedMouth,
        trackedSides,
        lipContact,
        trackedPositions,
        trackedLining,
        (v: number): void => {
          included.push(v);
        },
        trackedPivot,
      );

    assert.deepEqual(included, [0, 1, 2, 3, 4, 6]);
    const mouthAfter: number = mouthReads;
    const posAfter: number = posReads;
    const sideAfter: number = sideReads;
    const liningAfter: number = liningReads;
    const pivotAfter: number = pivotReads;
    const contactAfter: number = contactCalls;
    assert.ok(mouthAfter > 0 && posAfter > 0 && sideAfter > 0);
    assert.ok(liningAfter > 0 && pivotAfter >= 2 && contactAfter === 6);

    // Snapshot isolation: mutating caller buffers after preparation must not affect closures.
    rawPositions.fill(99);
    rawSides.fill(0);
    rawLining.fill(1);
    rawPivot.fill(99);

    const retreat: number = -0.008;
    const fall: number = -0.020;
    const motion: IHumanJawRig.IMotion = {
      channel: "jawOpen",
      flexion: 20,
      abduction: 0,
      twist: 0,
      rotation: [0, 0, 0, 1],
      // The condyles slide forward and down.
      residual: [0.018, -0.008, 0],
      incisorShift: [retreat, fall, 0],
    };
    const carried: Float64Array = new Float64Array(rawPositions.length);
    const applyOpening: ReturnType<typeof bindOpening> = bindOpening(
      motion,
      carried,
    );

    const soft: Float64Array = new Float64Array(rawPositions.length);
    const restOrigin: readonly number[] = [frontM, stomionM, 0];
    const restSublabial: readonly number[] = [frontM, stomionM - lowerM, 0];
    // Test shuffled order including excluded lining vertex v5 and rigid-pivot vertex v6.
    applyOpening(6, restSublabial, restSublabial, soft);
    applyOpening(5, restOrigin, restOrigin, soft);
    applyOpening(4, [frontM, stomionM, 0.5 * halfWidthM], [frontM, stomionM, 0.5 * halfWidthM], soft);
    applyOpening(2, restOrigin, restOrigin, soft);
    applyOpening(3, restOrigin, restOrigin, soft);

    // Excluded lining vertex v5 stays untouched.
    assert.equal(soft[3 * 5], 0);
    assert.equal(soft[3 * 5 + 1], 0);
    assert.equal(soft[3 * 5 + 2], 0);

    // The border v6 and the edge v3 turn with the mandible about the original pivot, which
    // the mutated `rawPivot` no longer holds, and sink past it by their shares of the travel.
    const rad: number = (20 * Math.PI) / 180;
    const rx6: number = frontM - origPivotX;
    const ry6: number = stomionM - lowerM - origPivotY;
    const expRigidX6: number = rx6 * (Math.cos(rad) - 1) + ry6 * Math.sin(rad) + 0.018;
    const expRigidY6: number = -rx6 * Math.sin(rad) + ry6 * (Math.cos(rad) - 1) - 0.008;
    const chord: number = Math.hypot(retreat, fall);
    const { edge, border } = HUMAN_LIP_OPENING;
    assert.ok(Math.abs(soft[3 * 6]! - expRigidX6 - border[0] * chord) <= 1e-12);
    assert.ok(Math.abs(soft[3 * 6 + 1]! - expRigidY6 - border[1] * chord) <= 1e-12);
    assert.ok(Math.abs(soft[3 * 6 + 2]! - 0) <= 1e-12);

    // Exact analytic checks at central upper (v2), central lower (v3), and lateral lower (v4).
    const ry3: number = stomionM - origPivotY;
    const lowerX: number = rx6 * (Math.cos(rad) - 1) + ry3 * Math.sin(rad) + 0.018 + edge[0] * chord;
    const lowerY: number = -rx6 * Math.sin(rad) + ry3 * (Math.cos(rad) - 1) - 0.008 + edge[1] * chord;
    const cornerX: number = HUMAN_LIP_OPENING.corner[0] * lowerX;
    const cornerY: number = HUMAN_LIP_OPENING.corner[1] * lowerY;
    const cornerZ: number = HUMAN_LIP_OPENING.corner[2] * Math.hypot(lowerX, lowerY);
    // A cubic Hermite from 0 to 1 passes halfway at 1/2 less an eighth of its end slope.
    const lateralCorner: number = 1 / 2 - HUMAN_LIP_OPENING.slope / 8;

    assert.ok(Math.abs(soft[3 * 2]! - 0) <= 1e-12);
    assert.ok(Math.abs(soft[3 * 2 + 1]! - 0) <= 1e-12);
    assert.ok(Math.abs(soft[3 * 2 + 2]! - 0) <= 1e-12);

    assert.ok(Math.abs(soft[3 * 3]! - lowerX) <= 1e-12);
    assert.ok(Math.abs(soft[3 * 3 + 1]! - lowerY) <= 1e-12);
    assert.ok(Math.abs(soft[3 * 3 + 2]! - 0) <= 1e-12);

    assert.ok(
      Math.abs(soft[3 * 4]! - (lowerX + lateralCorner * (cornerX - lowerX))) <=
        1e-12,
    );
    assert.ok(
      Math.abs(
        soft[3 * 4 + 1]! - (lowerY + lateralCorner * (cornerY - lowerY)),
      ) <= 1e-12,
    );
    assert.ok(Math.abs(soft[3 * 4 + 2]! - cornerZ * 0.5) <= 1e-12);

    // Zero additional reads of any prepare-time input after preparation.
    assert.equal(mouthReads, mouthAfter);
    assert.equal(posReads, posAfter);
    assert.equal(sideReads, sideAfter);
    assert.equal(liningReads, liningAfter);
    assert.equal(pivotReads, pivotAfter);
    assert.equal(contactCalls, contactAfter);
  });

  test("a vertex off the rims moves with the lip it belongs to, not with the side of the contact line", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const [x, y]: [number, number] = [mouth.front / 1000, mouth.stomion / 1000];
    // Two corners, both centres and a vertex of the lower lip half a millimetre over the contact line.
    const positions: number[] = [x, y, -0.024, x, y, 0.024, x, y, 0, x, y, 0, x, y + 0.0005, 0];
    const sides: Int8Array = Int8Array.of(1, 1, 1, -1, 0);
    const motion: IHumanJawRig.IMotion = {
      channel: "viseme_aa", flexion: 0, abduction: 0, twist: 0,
      rotation: [0, 0, 0, 1], residual: [0, 0, 0], incisorShift: [-0.004, -0.01, 0],
    } as IHumanJawRig.IMotion;
    const carried: Float64Array = new Float64Array(positions.length);
    carried.set([-0.004, -0.01, 0], 9);
    const moved = (near?: Int8Array): number => {
      const soft: Float64Array = new Float64Array(positions.length);
      const rest: number[] = positions.slice(12);
      prepareHumanLipOpening(
        mouth, sides, (): number => mouth.stomion, positions, new Uint8Array(5), (): void => {}, undefined, near,
      )(motion, carried)(4, rest, rest, soft);
      return soft[13]!;
    };
    assert.ok(Math.abs(moved(Int8Array.of(1, 1, 1, -1, -1)) + 0.01) <= 1e-12);
    assert.ok(Math.abs(moved()) <= 1e-12);
  });
});
