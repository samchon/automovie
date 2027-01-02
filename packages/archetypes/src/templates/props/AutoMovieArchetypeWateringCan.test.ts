import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeWateringCan } from "../../index";
import { assertAuthoredCount } from "../../internal/test/archetypes/assertAuthoredCount";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";

test("raises a can's spout from its foot to the rose", () => {
  assertObjectPart(AutoMovieArchetypeWateringCan.part(), { kg: 0.55 });
  readObjects({ can: AutoMovieArchetypeWateringCan.part() }, ({ site }) => {
    // From 5 cm up the 10 cm radius, 20 cm up and 22 cm forward.
    const mouth = site("can", "mouth");
    assertTriple(mouth.at, [0, 0.25, 0.32], "end of the spout");
    const length: number = Math.hypot(0.2, 0.22);
    assertTriple(mouth.out, [0, 0.2 / length, 0.22 / length], "way of the water");
    const rose = site("can", "roseHead").at;
    assertTriple(
      rose,
      [0, 0.25 + (0.035 * 0.2) / length, 0.32 + (0.035 * 0.22) / length],
      "face of the rose",
    );
    // A full can does not run out: its spout ends above its cover.
    assert.ok(mouth.at[1] > site("can", "fillMouth").at[1]);
  });
});

test("weighs a can of another size by its walls and carries it at both handles", () =>
  readObjects(
    { plastic: AutoMovieArchetypeWateringCan.part({ bodyHeight: 0.24 }), steel: AutoMovieArchetypeWateringCan.part({ bodyHeight: 0.24, matter: "steel" }) },
    ({ site, weigh }) => {
      assert.ok(Math.abs(weigh("steel").mass / weigh("plastic").mass - 7850 / 925) <= 1e-9);
      // 8 cm over the cover and 6 cm behind the body, both to the axis of the bar.
      assertTriple(site("steel", "topGrip").at, [0, 0.32, 0], "top");
      assertTriple(site("steel", "rearGrip").at, [0, 0.115, -0.16], "rear");
    },
  ));

test("each handle moves independently of the rose and the stated mass", () => {
  const sizes = { spoutRise: 0.24, spoutReach: 0.18, kg: 0.8 };
  readObjects({
    plain: AutoMovieArchetypeWateringCan.part(sizes),
    high: AutoMovieArchetypeWateringCan.part({ ...sizes, topHandleRise: 0.1 }),
    far: AutoMovieArchetypeWateringCan.part({ ...sizes, rearHandleReach: 0.09 }),
    long: AutoMovieArchetypeWateringCan.part({ ...sizes, roseLength: 0.05 }),
    heavy: AutoMovieArchetypeWateringCan.part({ ...sizes, kg: 1.1 }),
  }, ({ site, weigh }) => {
    for (const id of ["plain", "high", "far", "long", "heavy"]) {
      assertTriple(site(id, "topGrip").at, [0, id === "high" ? 0.32 : 0.3, 0], id);
      assertTriple(site(id, "rearGrip").at, [0, 0.115, id === "far" ? -0.19 : -0.16], id);
      assertTriple(site(id, "roseHead").at, id === "long" ? [0, 0.33, 0.31] : [0, 0.318, 0.301], id);
      assertNear(weigh(id).mass, id === "heavy" ? 1.1 : 0.8, id);
    }
  });
});

const stream = { flow: 0.0001, speed: 0.5, falls: 0.3, color: "#4da6ff" };

test("pours water from the rose holes by the pouring channel", () => {
  const part = AutoMovieArchetypeWateringCan.part({ stream });
  const rows = part.groups?.find(({ index }) => index === "row");
  const columns = rows?.each?.groups?.find(({ index }) => index === "column");
  assert.ok(rows && columns);
  assert.deepEqual(rows.count, {
    name: "rows", value: AutoMovieArchetypeWateringCan.BUILD.rows, least: 1, most: 0xffff_ffff,
    reason: "Water leaves by the holes.",
  });
  assert.deepEqual(columns.count, rows.count);
  assert.deepEqual(rows.atFirst?.controls?.pouring, { channel: "pouring" });
  assert.ok(columns.each?.uses?.["stream{column.flat}"]);
  assert.equal(columns.each?.outputs?.length, 1);
  const { scene, controls } = requireArchetypeFixture(AutoMovieGeometryModel.assemblePart({ id: "can", root: { part } }));
  const pouring = controls.pouring;
  assert.ok(pouring && pouring.kind === "channel" && pouring.writable);
  assert.deepEqual([pouring.unit, pouring.range, pouring.home], ["share", [0, 1], 0]);
  const count = AutoMovieArchetypeWateringCan.BUILD.rows * AutoMovieArchetypeWateringCan.BUILD.rows;
  assert.ok(scene.outputs);
  assert.equal(scene.outputs.length, count);
  const outlets = new Set<string>();
  for (const { to, factor, channel } of scene.outputs) {
    assert.equal(channel, pouring.target);
    assert.equal(to.type, "stream");
    assert.equal(to.speed, stream.speed);
    assert.equal(to.falls, stream.falls);
    assert.equal(factor, stream.flow / count);
    outlets.add(to.part.split(":")[0]!);
  }
  assert.deepEqual(outlets, new Set(Array.from({ length: count }, (_, i) => `stream${i}`)));
  assertObjectPart(part, { kg: 0.55 });
});

test("a refused row count omits only the water and reports the authored rows once", () =>
  assertAuthoredCount({
    part: (rows) => AutoMovieArchetypeWateringCan.part({ stream, kg: 0.55, build: rows === undefined ? {} : { rows } }),
    input: "rows",
    least: 1,
    built: (rows) => rows * rows,
    group: /^stream\d+:/,
    kg: 0.55,
  }));

test("one outlet takes the whole flow at the centre and a dry can emits no stream outputs", () => {
  const sizes = { spoutRise: 0.24, spoutReach: 0.18 };
  const dry = AutoMovieArchetypeWateringCan.part(sizes);
  const dryAssembled = requireArchetypeFixture(AutoMovieGeometryModel.assemblePart({ id: "dry", root: { part: dry } }));
  assert.equal(dryAssembled.scene.outputs?.length ?? 0, 0);
  const part = AutoMovieArchetypeWateringCan.part({ ...sizes, build: { rows: 1, reach: 0.4 }, stream });
  const { scene } = requireArchetypeFixture(AutoMovieGeometryModel.assemblePart({ id: "can", root: { part } }));
  const [one, ...rest] = scene.outputs ?? [];
  assert.ok(one?.to.type === "stream");
  assert.equal(rest.length, 0);
  assert.equal(one.factor, stream.flow);
  const outlet = one.to.part;
  assert.match(outlet, /^stream0:/);
  const at = scene.parts.find(({ id }) => id === outlet)?.transform?.translation;
  assert.ok(at);
  assertTriple([at.x, at.y, at.z], [0, 0.318, 0.301], "centre of the rose");
});

test.each([
  [0.065, 0.6, 0.0177, 0.01062, 0.01416],
  [0.086, 0.6, 0.024, 0.0144, 0.0192],
  [0.065, 0.4, 0.0118, 0.00708, 0.00944],
] as const)("carries all four outlets on the tilted face of a short spout with diameter %s and reach %s",
(roseDiameter, reach, dx, dy, dz) => {
  const part = AutoMovieArchetypeWateringCan.part({
    spoutRise: 0.24,
    spoutReach: 0.18,
    roseDiameter,
    build: { rows: 2, reach },
    stream,
  });
  const result = AutoMovieGeometryModel.assemblePart({ id: "can", root: { part } });
  assert.ok(result.success, JSON.stringify(result.success ? null : result.errors));
  const { parts, outputs } = result.value.scene;
  assert.ok(outputs);
  assert.equal(outputs.length, 4);
  const corners = new Set<string>();
  for (const { to, factor } of outputs) {
    assert.equal(to.type, "stream");
    assert.equal(factor, 0.000025);
    const at = parts.find(({ id }) => id === to.part)?.transform?.translation;
    assert.ok(at);
    // The 3:4:5 spout carries the rose centre to (0, 318, 301) mm.
    const side = Math.sign(at.x);
    const row = Math.sign(at.z - 0.301);
    assertTriple(
      [at.x, at.y, at.z],
      [side * dx, 0.318 - row * dy, 0.301 + row * dz],
      "hole in rose",
    );
    corners.add(`${row}/${side}`);
  }
  assert.equal(corners.size, 4);
});
