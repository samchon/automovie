import { nclose } from "@automovie/config";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieHumanNativeFamily } from "../../../generation/body/surface/AutoMovieHumanNativeFamily";
import { humanNativeCalipersRead } from "../../calibration/native-calipers/humanNativeCalipersRead";
import { humanNativeScaleProfileCreate } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import { humanConicLoftMirror } from "../conic-loft/humanConicLoftMirror";
import { humanConicLoftPart } from "../conic-loft/humanConicLoftPart";
import { humanConicLoftSource } from "../conic-loft/humanConicLoftSource";
import { humanConicSectionLimb } from "../conic-section/humanConicSectionLimb";
import { humanNativeFamilyCreate } from "./humanNativeFamilyCreate";

/** Four equal right triangles with unequal rational weights at the upper guide. */
function tube(): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 10, 20, 30];
  return {
    name: "tube",
    centres: [[0, 0, 0], [0, 30, 0]],
    halves: [],
    up: [1, 0, 0],
    layout: humanConicSectionLimb(0),
    knots,
    values: [6, 0, 0, 6, -6, 0, 0, -6, 0.32, 0.46, 0.4, 0.4].map(
      (value: number): number[] => knots.map((): number => value),
    ),
  };
}

/** Equal incident triangle sizes make equal endpoint curvature equivalent to equal weights. */
function separation(part: IAutoMovieViewPart): number {
  assert.ok(part.fullness.kind === "top");
  function read(outline: IAutoMovieViewPart.IOutline): number {
    return outline.knots.find((knot: IAutoMovieViewPart.IKnot): boolean => knot.station === 10)!.value;
  }
  return Math.abs(read(part.fullness.shoulders[0]) - read(part.fullness.shoulders[1]));
}

test("curvature matching invalidates a warmed source and respects the named material binding", (): void => {
  const original: IAutoMovieHumanConicLoft.IFamily = tube();
  const part: IAutoMovieViewPart = humanConicLoftSource(original);
  const originals: Map<string, IAutoMovieViewPart> = new Map([[original.name, part]]);
  let scales: number = 0;
  let stations: number = 0;
  const spec: AutoMovieHumanNativeFamily.ISpec = {
    original, bone: original, originals, axis: part.axis, features: [], protection: [],
    scale: (): AutoMovieVector2Tuple => {
      ++scales;
      return [2, 2];
    },
    station: (s: number): number => {
      ++stations;
      return s;
    },
  };
  const native: IAutoMovieHumanConicLoft.IFamily = humanNativeFamilyCreate(spec);
  const match: IAutoMovieHumanConicLoft.ICurvatureMatch = {
    anchor: 1, stations: [0, 8, 22, 30],
  };
  let paths: number = 0;
  const warmed: IAutoMovieViewPart = humanConicLoftSource({
    ...native,
    get centres(): AutoMovieVector3Tuple[] {
      ++paths;
      return native.centres;
    },
  });
  // The complete original and its material span already own the axis.
  assert.equal(paths, 0);
  assert.ok(separation(warmed) > 0.1);
  assert.ok(nclose(warmed.front.positive.knots[0]!.value, 12, 1e-12));
  const matched: IAutoMovieViewPart = humanConicLoftSource({ ...native, curvatureMatch: match });
  // Equal triangles agree within rounding of the rational weight conversion.
  assert.ok(separation(matched) < 64 * Number.EPSILON);
  assert.ok(separation(humanConicLoftSource(native)) > 0.1);
  assert.equal(scales, original.knots.length);
  assert.equal(stations, original.knots.length);
  const bound: IAutoMovieHumanConicLoft.IFamily = humanNativeFamilyCreate({
    ...spec, scale: (): AutoMovieVector2Tuple => [1, 1], authority: { sources: originals },
  });
  assert.throws(
    () => humanConicLoftSource({ ...bound, curvatureMatch: match }),
    /binding mismatch/u,
  );
});

test("reflection preserves an angular sampling limit tighter than the pitch", (): void => {
  const limit: number = Math.PI / 64;
  const family: IAutoMovieHumanConicLoft.IFamily = { ...tube(), phase: limit, pitch: 10 };
  const twin: IAutoMovieHumanConicLoft.IFamily = humanConicLoftMirror(family, "twin");
  const sampled: IAutoMovieViewPart = humanConicLoftPart(twin, twin.knots);
  assert.ok(2 * Math.PI / sampled.samples <= limit);
  assert.equal(sampled.samples, humanConicLoftPart(family, family.knots).samples);
});

test("refuses unresolved station requests before native outline preparation", (): void => {
  const original: IAutoMovieHumanConicLoft.IFamily = tube();
  const part: IAutoMovieViewPart = humanConicLoftSource(original);
  const family: IAutoMovieHumanConicLoft.IFamily = humanNativeFamilyCreate({
    original, bone: original, axis: part.axis, originals: new Map([[part.name, part]]),
    features: [], protection: [], station: (s: number): number => s,
    scale: (): AutoMovieVector2Tuple => [1, 1],
  });
  for (const invalid of [NaN, Infinity, -Infinity])
    assert.throws(() => humanConicLoftPart(family, [0, invalid, 30]), /stations must increase/u);
});

test("a registered digit keeps the root landing and the authored inter-knot calipers", () => {
  const original = tube();
  const part = humanConicLoftSource(original);
  const family = humanNativeFamilyCreate({
    original, bone: original, axis: part.axis, originals: new Map([[part.name, part]]),
    features: [], protection: [], station: (s) => s,
    scale: humanNativeScaleProfileCreate([[0, [1, 1]], [15, [1.1, 0.9]], [30, [1, 1]]]),
    digitSections: [[15, [1.1, 0.9]]],
  });
  const values = family.values.map((row) => row.slice());
  values[0]![0] = 7;
  const source = humanConicLoftSource({ ...family, values });
  assert.equal(source.front.positive.knots[0]!.value, 7);
  const section = humanNativeCalipersRead(source, 15);
  assert.ok(nclose(section.depth, 13.2, 1e-10));
  assert.ok(nclose(section.breadth, 10.8, 1e-10));
});
