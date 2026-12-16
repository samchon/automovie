import { nclose } from "@automovie/config";
import type { AutoMovieVector2Tuple, IAutoMovieViewPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";
import { makeCylinderPart } from "../../test/geometry/makeCylinderPart";
import { humanNativeSourceLawCreate } from "./humanNativeSourceLawCreate";
import { humanNativeSourceLawTranslate } from "./humanNativeSourceLawTranslate";

/** The radius is constant, so changes in calipers and jets come only from the profile. */
function cylinder(): IAutoMovieViewPart {
  return makeCylinderPart("tube", [0, 0, 0], [0, 10, 0], [1, 0, 0], 4, [0, 5, 10]);
}

test("shares each material jet across independent outlines without borrowing profile storage", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  const calls: number[] = [];
  const centres: number[] = [];
  const borrowed: AutoMovieHumanNativeScaleProfile.IJet = {
    value: [1, 2], first: [0.1, -0.05], second: [0, 0],
  };
  function ratios(s: number): AutoMovieVector2Tuple {
    return [1 + s / 10, 2 - s / 20];
  }
  const profile: AutoMovieHumanNativeScaleProfile.IScale = Object.assign(ratios, {
    constant: null,
    breaks: [2],
    jet: (s: number): AutoMovieHumanNativeScaleProfile.IJet => {
      calls.push(s);
      [borrowed.value[0], borrowed.value[1]] = ratios(s);
      return borrowed;
    },
  });
  const result: IAutoMovieViewPart = humanNativeSourceLawCreate(part, part.axis, profile, [], {
    breaks: [7],
    jet: (s: number): AutoMovieHumanNativeScaleProfile.IJet => {
      centres.push(s);
      return { value: [1, -2], first: [0, 0], second: [0, 0] };
    },
  });
  const stations: number[] = [0, 2, 5, 7, 10];
  assert.deepEqual(calls, stations);
  assert.deepEqual(centres, stations);
  // At the first station a 4 mm radius is untouched in u and doubled
  // about v = -2. Across the 10 mm span both calipers are affine in s.
  // The derivative of each outline is in normalized whole-span units.
  function check(outline: IAutoMovieViewPart.IOutline, initial: number, change: number): void {
    assert.equal(outline.knots.length, stations.length);
    for (const [i, knot] of outline.knots.entries()) {
      const s: number = stations[i]!;
      assert.ok(nclose(knot.station, s, 1e-12));
      assert.ok(nclose(knot.value, initial + change * s / 10, 1e-12));
      assert.ok(nclose(knot.jet!.first!, change, 1e-12));
      assert.ok(nclose(knot.jet!.second!, 0, 1e-12));
    }
  }
  check(result.front.positive, 4, 3);
  check(result.front.negative, -4, -5);
  check(result.side.positive, 10, -3);
  check(result.side.negative, -6, 1);
});

test("rejects invalid scale, overflow and nonfinite translation derivatives before publication", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  for (const factor of [NaN, Infinity, 0, -1, Number.MAX_VALUE])
    assert.throws(
      () => humanNativeSourceLawCreate(part, part.axis, [factor, 1], []),
      /positive and finite|not representable/u,
    );
  assert.throws(() => humanNativeSourceLawTranslate(part, {
    breaks: [3],
    jet: (s: number): AutoMovieHumanNativeScaleProfile.IJet => ({
      value: [0, 0], first: [0, 0], second: [s === 3 ? NaN : 0, 0],
    }),
  }), /position jet at 3/u);
});

test("a centre-only break moves a split point without changing its tangent law", (): void => {
  const base: IAutoMovieViewPart = cylinder();
  assert.ok(base.fullness.kind === "top");
  function fixed(value: number, stations: number[]): IAutoMovieViewPart.IOutline {
    return {
      knots: stations.map((station: number): IAutoMovieViewPart.IKnot => ({
        site: "s" + station, station, value,
      })),
    };
  }
  // A 90 degree arc split at its diagonal has tangent (-1,1)/sqrt(2).
  const radius: number = 4 * Math.SQRT1_2;
  const weight: number = Math.cos(Math.PI / 8);
  const shoulder: IAutoMovieViewPart.IOutline = fixed(weight / (1 + weight), [0, 10]);
  const [, second, third, fourth] = base.fullness.shoulders;
  const part: IAutoMovieViewPart = {
    ...base,
    fullness: {
      ...base.fullness,
      shoulders: [shoulder, second, third, fourth],
      pieces: [[{
        u: fixed(radius, [0, 10]),
        v: fixed(radius, [0, 10]),
        angle: fixed(3 * Math.PI / 4, [0, 3, 10]),
        shoulder,
      }], [], [], []],
    },
  };
  const calls: number[] = [];
  const centre: AutoMovieHumanNativeScaleProfile.ICentre = {
    breaks: [7],
    jet: (s: number): AutoMovieHumanNativeScaleProfile.IJet => {
      calls.push(s);
      return { value: [1, 0], first: [0, 0], second: [0, 0] };
    },
  };
  const result: IAutoMovieViewPart = humanNativeSourceLawCreate(part, part.axis, [2, 1], [], centre);
  assert.ok(result.fullness.kind === "top");
  const piece: IAutoMovieViewPart.ISplit = result.fullness.pieces![0][0]!;
  assert.ok(!calls.includes(3));
  assert.ok(piece.u.knots.some((k: IAutoMovieViewPart.IKnot): boolean =>
    k.station === 7 && nclose(k.value, 2 * radius - 1, 1e-12)));
  assert.deepEqual(piece.angle.knots.map((k: IAutoMovieViewPart.IKnot): number => k.station), [0, 3, 10]);
  for (const knot of piece.angle.knots)
    assert.ok(nclose(knot.value, Math.atan2(1, -2), 1e-12));

  function scale(s: number): AutoMovieVector2Tuple {
    return [1 + s / 10, 1];
  }
  const variable: AutoMovieHumanNativeScaleProfile.IScale = Object.assign(scale, {
    constant: null,
    breaks: [6],
    jet: (s: number): AutoMovieHumanNativeScaleProfile.IJet => ({
      value: scale(s), first: [0.1, 0], second: [0, 0],
    }),
  });
  const moved: IAutoMovieViewPart = humanNativeSourceLawCreate(part, part.axis, variable, [], centre);
  assert.ok(moved.fullness.kind === "top");
  const tangent: IAutoMovieViewPart.IOutline = moved.fullness.pieces![0][0]!.angle;
  assert.ok(!calls.includes(3));
  assert.deepEqual(tangent.knots.map((k: IAutoMovieViewPart.IKnot): number => k.station), [0, 3, 6, 10]);
  for (const knot of tangent.knots)
    assert.ok(nclose(knot.value, Math.atan2(1, -1 - knot.station / 10), 1e-12));
});
