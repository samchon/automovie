import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSqueezeTube } from "./AutoMovieArchetypeSqueezeTube";

test("maker tubes accept each authored measurement independently and reject zero", () => {
  readObjects({
    widthOnly: AutoMovieArchetypeSqueezeTube.part({ model: "alltub40", width: 0.032 }),
    lengthOnly: AutoMovieArchetypeSqueezeTube.part({ model: "alltub40", length: 0.12 }),
  }, ({ extent, site }) => {
    for (const [id, width, cap] of [
      ["widthOnly", 0.032, 0.1225],
      ["lengthOnly", 0.04, 0.1125],
    ] as const) {
      const { min, max } = extent(id);
      assert.ok(Math.abs(max.x - min.x - width) <= 3e-4, id);
      assertNear(site(id, "capGrip").at[2], cap, id);
    }
  });
  for (const key of ["width", "length"] as const) {
    const part = AutoMovieArchetypeSqueezeTube.part({ model: "alltub40", [key]: 0 });
    const result = AutoMovieGeometryModel.assemblePart({ id: "tube", root: { part } });
    assert.ok(!result.success);
    const fault = result.errors.find(({ producer, kind, segments }) =>
      producer === "model.draw" && kind === "range" &&
      segments.length === 2 && segments[0] === "fixed" && segments[1] === key);
    assert.ok(fault, key);
    assert.equal(fault.value, 0);
    assert.equal(fault.path, "");
    const located = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypePart.model("tube", AutoMovieArchetypePart.use(part)),
    );
    assert.ok(!located.success);
    assert.ok(located.errors.some(({ path, kind, value }) =>
      path.endsWith(`.${key}`) && kind === "range" && value === 0), key);
  }
});

test("keeps the measured indentation law on the barrel alone", () => {
  const squeeze = {
    type: "squeeze", area: 0.0002, greatest: 0.009, source: "indentation test",
    readings: [{ load: 2, depth: 0.001 }, { load: 5, depth: 0.004 }],
  } as const;
  assertObjectPart(AutoMovieArchetypeSqueezeTube.part({ squeeze }), { kg: 0.068, foot: -0.0125, tolerance: 2e-4 });
  for (const law of [squeeze, undefined]) {
    const part = AutoMovieArchetypeSqueezeTube.part({ squeeze: law });
    const result = AutoMovieGeometryModel.assemblePart({ id: "tube", root: { part } });
    assert.ok(result.success, JSON.stringify(result.success ? null : result.errors));
    assert.deepEqual(Object.values(result.value.model.yields), law === undefined ? [] : [law]);
    if (law !== undefined) assert.match(Object.keys(result.value.model.yields)[0]!, /barrel/);
    assert.ok(Math.abs(result.value.model.properties!.mass - 0.068) < 1e-9);
  }
});

test("turns a tube's cap on its nozzle through two turns", () => {
  // The axis of the 25 mm barrel lies on the origin.
  assertObjectPart(AutoMovieArchetypeSqueezeTube.part({ length: 0.12, kg: 0.05 }), {
    kg: 0.05,
    size: [0.025, 0.025, 0.12],
    foot: -0.0125,
    tolerance: 2e-4,
  });
  readObjects({ tube: AutoMovieArchetypeSqueezeTube.part({ length: 0.12 }) }, ({ site }) => {
    const quarter = site("tube", "capGrip", { cap: 90 });
    const shut = site("tube", "capGrip");
    assertTriple(shut.at, quarter.at, "middle of the cap");
    assert.ok(Math.abs(shut.out[1] * quarter.out[1] + shut.out[0] * quarter.out[0]) <= 1e-9);
    assertTriple(site("tube", "capGrip", { cap: 720 }).out, shut.out, "after two turns");
    // The paste leaves through the nozzle, which stands still inside the cap.
    assertTriple(site("tube", "face", { cap: 90 }).out, [0, 0, 1], "way of the paste");
    assert.ok(site("tube", "face").at[2] > 0.105 && site("tube", "face").at[2] < 0.12);
  });
});

test("tube lengths follow the maker unless the author supplies measurements", () =>
  readObjects(
    {
      stock: AutoMovieArchetypeSqueezeTube.part(),
      wide: AutoMovieArchetypeSqueezeTube.part({ model: "alltub40" }),
      custom: AutoMovieArchetypeSqueezeTube.part({ model: "alltub40", width: 0.032, length: 0.12 }),
    },
    ({ extent, site }) => {
      // Alltub lists 75–160 mm for 25 mm tubes and 60–200 mm for 40 mm tubes.
      // The cap centre is 7.5 mm behind the end of the closed tube.
      assertNear(site("stock", "capGrip").at[2], 0.11, "25 mm tube");
      assertNear(site("wide", "capGrip").at[2], 0.1225, "40 mm tube");
      assertNear(site("custom", "capGrip").at[2], 0.1125, "120 mm tube");
      const { min, max } = extent("custom");
      assert.ok(Math.abs(max.x - min.x - 0.032) <= 3e-4, "32 mm barrel");
    },
  ));

test("takes the diameter of each maker's tube", () =>
  readObjects(
    {
      alltub19: AutoMovieArchetypeSqueezeTube.part({ model: "alltub19" }),
      alltub25: AutoMovieArchetypeSqueezeTube.part(),
      alltub40: AutoMovieArchetypeSqueezeTube.part({ model: "alltub40" }),
    },
    ({ extent }) => {
      for (const millimetres of [19, 25, 40]) {
        const { min, max } = extent(`alltub${millimetres}`);
        assert.ok(Math.abs(max.x - min.x - millimetres / 1000) <= 3e-4, `${millimetres} mm`);
      }
    },
  ));
