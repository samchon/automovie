import assert from "node:assert/strict";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHeadIdentity } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanMouth } from "./IHumanMouth";
import { closeHumanLips } from "./closeHumanLips";
import { drawHumanHead } from "./drawHumanHead";
import { sealHumanLips } from "./sealHumanLips";

/** A mouth 50 mm wide on a straight line 1.5 m up and 0.14 m ahead. */
const MOUTH: Pick<IHumanMouth, "half" | "middle" | "contact" | "slit"> = {
  half: 25,
  middle: (): number => 1500,
  contact: (): readonly [number, number] => [1500, 140],
  slit: { cut: 0.9, open: { from: 0.4, to: 0.7 }, front: () => 146, behind: () => 9 },
};

/** Height over the line, in millimetres, of a point that stood `off` over it, `behind` it and `side` of the midline. */
function sealed(off: number, behind: number = 0, side: number = 0): number {
  const positions: Float64Array = Float64Array.from([(140 - behind) / 1000, (1500 + off) / 1000, side / 1000]);
  sealHumanLips(MOUTH as IHumanMouth, positions);
  return 1000 * positions[1]! - 1500;
}

describe("sealHumanLips", () => {
  test("brings both walls of the slit onto one line, each on its own side of it", () => {
    for (const side of [-15, 0, 15]) for (const behind of [-5, 0, 1.8, 3.6]) {
      const [upper, lower]: [number, number] = [sealed(0.9, behind, side), sealed(-0.9, behind, side)];
      assert.ok(upper > 0 && upper < 0.01, `upper ${upper}`);
      assert.ok(Math.abs(upper + lower) < 1e-9);
    }
  });

  test("keeps points that stood within the slit on their own sides", () => {
    for (const off of [0.1, 0.3, 0.6]) {
      assert.ok(sealed(off) > 0, `${off}`);
      assert.ok(Math.abs(sealed(off) + sealed(-off)) < 1e-9);
    }
  });

  test("keeps the order of the skin over the line and all skin far from it", () => {
    let last: number = -Infinity;
    for (let off: number = 0.9; off < 5; off += 0.1) {
      const now: number = sealed(off);
      assert.ok(now > last, `${off}`);
      last = now;
    }
    for (const off of [-3, 3, 8]) assert.ok(Math.abs(sealed(off) - off) < 1e-9);
  });

  test("leaves the lips parted before the teeth and the cheek beside the mouth", () => {
    assert.ok(Math.abs(sealed(1.4, 7) - 1.4) < 1e-9);
    assert.ok(Math.abs(sealed(0.9, 0, 25.1) - 0.9) < 1e-9);
  });

  test("gates contact depth queries on vertical spread and rim proximity with bit-for-bit parity", () => {
    let frontCalls: number = 0;
    const headBase: Pick<IHumanHead, "front" | "stomion" | "landmarks"> = {
      front: (left, height) => {
        frontCalls++;
        return 140 - 0.02 * left * left - 0.01 * (height - 1500);
      },
      stomion: 1500,
      landmarks: {
        labraleSuperius: [0, 1508, 140],
        labraleInferius: [0, 1490, 140],
        vertex: [0, 1690, 60],
        menton: [0, 1470, 115],
      } as unknown as IHumanHead["landmarks"],
    };
    const mouth: IHumanMouth = closeHumanLips(headBase, {
      face: { mouth: { width: 50, upperVermilionHeight: 8, lowerVermilionHeight: 10 } },
    } as IAutoMovieHumanHeadIdentity);
    // Setup computes rim heights directly without querying the face depth.
    assert.equal(frontCalls, 0);
    for (const side of [0, 0.25, 0.5, 0.75, 1]) {
      assert.ok(Object.is(mouth.middle(side), mouth.contact(side)[0]));
    }

    // 1. sealHumanLips: only vertices inside both lateral and vertical gates query contact().
    let sealContacts: number = 0;
    const countedMouth: IHumanMouth = {
      ...mouth,
      contact: (side) => {
        sealContacts++;
        return mouth.contact(side);
      },
    };
    const samples: readonly AutoMovieVector3Tuple[] = [
      [0.14, 1.5005, 0.0],
      [0.14, 1.4995, 0.005],
      [0.135, 1.501, -0.012],
      [0.14, 1.60, 0.0],
      [0.14, 1.40, 0.01],
      [0.14, 1.20, -0.005],
      [0.14, 1.5005, 0.04],
      [0.10, 1.5005, 0.003],
    ];
    const actual: Float64Array = Float64Array.from(samples.flat());
    const expected: Float64Array = Float64Array.from(samples.flat());
    sealHumanLips(countedMouth, actual);
    // Only the 4 vertices within |side| < 1 and |off| < spread should reach contact().
    assert.equal(sealContacts, 4);
    // Bit-for-bit parity against calling contact() unconditionally via an eager wrapper.
    const eagerMouth: IHumanMouth = { ...mouth, middle: (side) => mouth.contact(side)[0] };
    sealHumanLips(eagerMouth, expected);
    for (let i: number = 0; i < actual.length; ++i) {
      assert.ok(Object.is(actual[i], expected[i]), `seal mismatch at ${i}: ${actual[i]} vs ${expected[i]}`);
    }

    // 2. drawHumanHead: sinkUnderLips skips contact() for rows far from the mouth rim.
    let headContacts: number = 0;
    const headCountedMouth: IHumanMouth = {
      ...mouth,
      contact: (side) => {
        headContacts++;
        return mouth.contact(side);
      },
    };
    const syntheticHead: IHumanHead = {
      ...headBase,
      carry: (point) => point,
      steep: () => 1,
      side: () => 70,
      tragion: [65, 1550, 45],
      tube: {
        reach: { from: 0, root: 0, to: 3, depth: 0 },
        girdle: 55,
        frame: () => ({ origin: [0, 1500, 60], along: [0, 1, 0], side: [1, 0, 0], front: [0, 0, 1] }),
        placeOf: () => 1.5,
        bearing: () => ({ direction: 90, out: [0, 0, 1] }),
        over: () => 0,
        at: (place, turn) => {
          const rad: number = turn * Math.PI / 180;
          return [80 * AutoMovieGeometryMath.cos(rad), 1380 + 100 * place, 60 + 80 * AutoMovieGeometryMath.sin(rad)];
        },
      },
    };
    const farLid: IHumanLidOpening = {
      eye: [30, 1560, 120],
      radius: 12,
      axial: 12,
      half: [15, 5],
      middle: [30, 1560],
      lap: 0.4,
      crease: { height: 4, depth: 0 },
      margin: () => [0, 0, 12],
      inner: () => [0, 0, 12],
      breadth: () => 10,
      beside: () => 2,
      shell: () => 12,
      cornea: () => -Infinity,
    };
    const sketchA = drawHumanHead(syntheticHead, [farLid], headCountedMouth);
    const totalFrontSamples: number = sketchA.rows.length * 46;
    assert.ok(headContacts > 0 && headContacts < totalFrontSamples / 4, `expected far fewer than ${totalFrontSamples / 4} contact calls, got ${headContacts}`);
    const sketchB = drawHumanHead(syntheticHead, [farLid], eagerMouth);
    assert.equal(sketchA.rows.length, sketchB.rows.length);
    for (let r: number = 0; r < sketchA.rows.length; ++r) {
      const rowA = sketchA.rows[r]!;
      const rowB = sketchB.rows[r]!;
      assert.equal(rowA.length, rowB.length);
      for (let c: number = 0; c < rowA.length; ++c) {
        for (let k: number = 0; k < 3; ++k) {
          assert.ok(Object.is(rowA[c]![k], rowB[c]![k]), `head mismatch at [${r}][${c}][${k}]`);
        }
      }
    }
  });
});
