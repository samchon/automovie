import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { humanNativeCalipersRead } from "../../calibration/native-calipers/humanNativeCalipersRead";
import { AutoMovieHumanF1 } from "../f1/AutoMovieHumanF1";
import { HUMAN_F1_NATIVE_BUILD_PARAMS } from "../f1/HUMAN_F1_NATIVE_BUILD_PARAMS";

test("cranial supports reach the generated wall without displacing the neck and orbital datum", () => {
  const bank = AutoMovieHumanF1.referenceNativeBank();
  const neutral = AutoMovieHumanF1.nativeFrom(bank.fields, bank);
  const source = AutoMovieHumanConicLoft.source(neutral.body.trunk);
  const { trunk, wall } = HUMAN_F1_NATIVE_BUILD_PARAMS;
  const height = trunk.vaultStationMm - trunk.bitragionStationMm;
  const rest = humanNativeCalipersRead(source, trunk.vaultStationMm);
  const section = { height, breadth: rest.breadth + 2, depth: rest.depth - 1 };
  const edited = AutoMovieHumanF1.nativeFrom({ ...bank.fields, head: [section] }, bank);
  const result = AutoMovieHumanConicLoft.source(edited.body.trunk);
  for (const [station, expected] of [
    [trunk.vaultStationMm, section],
    ...wall.filter(([key]) => key === "neckSkin" || key === "headSkin")
      .map(([, s]) => [s, humanNativeCalipersRead(source, s)] as const),
  ] as const) {
    const actual = humanNativeCalipersRead(result, station);
    for (const axis of ["breadth", "depth"] as const)
      assert.ok(Math.abs(actual[axis] - expected[axis]) < 1e-8,
        JSON.stringify({ station, axis, actual, expected }));
  }
  assert.deepEqual(edited.frames.get("head"), neutral.frames.get("head"));
  assert.deepEqual(edited.frames.get("eye"), neutral.frames.get("eye"));
  // The skin carries displacement beyond the underlying section. Its
  // silhouette must follow both controls after those reliefs are applied.
  function silhouette(part: typeof source): [number, number] {
    const surface = AutoMovieGeometryViewLoft.create(part).surface!;
    const points = Array.from({ length: 360 }, (_, degree) => {
      const point = surface.jet(trunk.vaultStationMm, degree * Math.PI / 180);
      assert.ok(point.success);
      return point.value.p;
    });
    function extent(axis: 0 | 2): number {
      const values = points.map((p) => p[axis]);
      return Math.max(...values) - Math.min(...values);
    }
    return [extent(2), extent(0)];
  }
  const [breadth, depth] = silhouette(source);
  const [wider, shorter] = silhouette(result);
  assert.ok(wider > breadth && shorter < depth);
  for (const station of [trunk.neckTop.front, trunk.endStationMm])
    assert.throws(() => AutoMovieHumanF1.nativeFrom({
      ...bank.fields, head: [{ ...section, height: station - trunk.bitragionStationMm }],
    }, bank), /head station/u);
});
