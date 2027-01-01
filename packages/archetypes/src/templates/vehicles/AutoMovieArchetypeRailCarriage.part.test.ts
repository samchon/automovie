import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { asPartCase } from "../../executable/cases/internal/asPartCase";
import { AutoMovieArchetypeRailCarriage } from "./AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform } from "./AutoMovieArchetypeRailPlatform";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("RailCarriage declares paired sliding doors, bogie trucks, sites and mass", () => {
  const product = read(AutoMovieArchetypeRailCarriage.part());
  for (const id of ["aisle", "seat", "grabRail", "threshold", "doorway"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  for (const id of [
    "door", "doorFollower", "frontDoor", "rearDoor", "farDoor0", "farDoor1", "farDoor2",
    "frontTruck", "rearTruck", "frontTruckFrontAxle", "rearTruckRearAxle",
  ]) {
    assert.ok(product.controls !== null && Object.hasOwn(product.controls, id), `control ${id}`);
    assert.equal(product.controls?.[id], 0, `control ${id} at rest`);
  }
  assert.ok(product.ports?.frontTruckFrontAxleMark, "frontTruckFrontAxleMark");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("RailCarriage trucks place wheels symmetrically at half gauge and follow authored gauge and tread", () => {
  const BUILD = AutoMovieArchetypeRailCarriage.BUILD;
  const cases = [
    ["published", BUILD.truck],
    ["authored", { ...BUILD.truck, gauge: 1.5, tread: 0.1 }],
  ] as const;
  for (const [label, truck] of cases) {
    const part = AutoMovieArchetypeRailCarriage.part({ build: { truck } });
    read(part);
    const publication = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(asPartCase("carriage", part)),
    );
    const features = requireArchetypeFixture(
      archetypeFamilyCompiler.model.product(publication, { type: "features" }),
    );
    const partIds = (name: string): string[] => {
      const own = features.filter(({ source }) => source.path.length === 1 && source.path[0] === name);
      const found = own.length > 0 ? own : features.filter(({ source }) => source.path.at(-1) === name);
      return [...new Set(found.map(({ partId }) => partId))].sort();
    };
    const reader = requireArchetypeFixture(
      archetypeFamilyCompiler.model.prepare(publication, { tables: ["extent", "pose"], sites: [] }),
    );
    try {
      const left = archetypeExtent(reader, "x", partIds("frontTruckFrontAxle-wheelLeft"));
      const right = archetypeExtent(reader, "x", partIds("frontTruckFrontAxle-wheelRight"));
      const leftMin = left.low;
      const leftMax = left.high;
      const rightMin = right.low;
      const rightMax = right.high;
    const expectedLeftCenter = truck.gauge / 2;
    const expectedRightCenter = -truck.gauge / 2;
    assertNear((leftMin + leftMax) / 2, expectedLeftCenter, `${label}: left wheel centre`);
    assertNear((rightMin + rightMax) / 2, expectedRightCenter, `${label}: right wheel centre`);
    assertNear(leftMax - leftMin, truck.tread, `${label}: left tread width`);
    assertNear(rightMax - rightMin, truck.tread, `${label}: right tread width`);
    assertNear(leftMin, expectedLeftCenter - truck.tread / 2, `${label}: left inner face`);
    assertNear(leftMax, expectedLeftCenter + truck.tread / 2, `${label}: left outer face`);
      assertNear(rightMin, expectedRightCenter - truck.tread / 2, `${label}: right inner face`);
      assertNear(rightMax, expectedRightCenter + truck.tread / 2, `${label}: right outer face`);
    } finally {
      reader.close();
    }
  }
  readPart(AutoMovieArchetypeRailCarriage.part(), ({ port }) => {
    const mark = port("frontTruckFrontAxleMark").at;
    assertNear(mark[0], BUILD.truck.gauge / 2, "axle mark on the left tread");
    assertNear(mark[1], BUILD.truck.wheel, "axle mark at wheel radius");
  });
});

test("RailCarriage standingFittings adds overhead rail, evenly spaced straps, stays and a sliding stop button", () => {
  const BUILD = AutoMovieArchetypeRailCarriage.BUILD;
  const railY = BUILD.floor + BUILD.overhead.height;
  const railX = BUILD.width / 2 - BUILD.wall - 2 * BUILD.seat.width;
  const railStart = -BUILD.overhead.length / 2;
  for (const straps of [3, 8]) {
    const part = AutoMovieArchetypeRailCarriage.part({ standingFittings: { straps } });
    const product = read(part);
    assert.ok(product.sites?.some((site) => site.id === "overheadRail"), "overheadRail");
    assert.ok(product.sites?.some((site) => site.id === "stopButtonFace"), "stopButtonFace");
    assert.ok(product.controls !== null && Object.hasOwn(product.controls, "stopButton"), "stopButton control");
    assert.equal(product.controls?.stopButton, 0, "stopButton at rest");
    for (let n = 1; n <= straps; n++) {
      assert.ok(product.sites?.some((site) => site.id === `strapGrip${n}`), `strapGrip${n}`);
      assert.ok(product.controls !== null && Object.hasOwn(product.controls, `strapPendulum${n}`), `strapPendulum${n}`);
      assert.equal(product.controls?.[`strapPendulum${n}`], 0, `strapPendulum${n} at rest`);
    }
    const solids = Object.keys(product.solids ?? {});
    const stays = new Set(solids.flatMap((id) => {
      const match = /(?:^|:)stay(\d+)(?::|$)/.exec(id);
      return match === null ? [] : [match[1]!];
    }));
    assert.equal(stays.size, straps + 1, "straps + 1 stays");
    readObjects({ carriage: part }, ({ site }) => {
      const rail = site("carriage", "overheadRail").at;
      assertNear(rail[0], railX, "rail x");
      assertNear(rail[1], railY, "rail y");
      const step = BUILD.overhead.length / straps;
      for (let n = 1; n <= straps; n++) {
        const grip = site("carriage", `strapGrip${n}`).at;
        assertNear(grip[0], railX, `strap ${n} x`);
        assertNear(grip[1], railY - 0.25, `strap ${n} y`);
        assertNear(grip[2], railStart + (n - 0.5) * step, `strap ${n} z`);
      }
      const restGrip = site("carriage", "strapGrip1").at;
      const swungGrip = site("carriage", "strapGrip1", { strapPendulum1: 30 }).at;
      assertNear(swungGrip[0] - restGrip[0], 0.25 * Math.sin(Math.PI / 6), "strap swings toward +X");
      assertNear(swungGrip[1] - restGrip[1], 0.25 * (1 - Math.cos(Math.PI / 6)), "strap rises when swung");
      const reverseGrip = site("carriage", "strapGrip1", { strapPendulum1: -30 }).at;
      assertNear(reverseGrip[0] - restGrip[0], -0.25 * Math.sin(Math.PI / 6), "strap swings toward -X");
      const face = site("carriage", "stopButtonFace");
      assertTriple(face.out, [-1, 0, 0], "stop button face outward", 1e-9);
      const half = site("carriage", "stopButtonFace", { stopButton: 0.002 }).at;
      const pressed = site("carriage", "stopButtonFace", { stopButton: 0.004 }).at;
      assertNear(half[0] - face.at[0], 0.002, "half pressed inward");
      assertNear(pressed[0] - face.at[0], 0.004, "pressed inward");
      assertNear(pressed[1], face.at[1], "pressed y fixed");
      assertNear(pressed[2], face.at[2], "pressed z fixed");
    });
  }
  const colors = read(AutoMovieArchetypeRailCarriage.part({
    standingFittings: { straps: 2, colors: { straps: "#112233", button: "#445566" } },
  }));
  assert.ok(Object.values(colors.looks ?? {}).some((look) => look.color === "#112233"), "strap color override");
  assert.ok(Object.values(colors.looks ?? {}).some((look) => look.color === "#445566"), "button color override");
});

test("RailCarriage standingFittings refuses invalid strap counts without building fittings or non-finite geometry", () => {
  for (const straps of [0, -1, 2.5]) {
    const product = readPartProducts(compiler, AutoMovieArchetypeRailCarriage.part({ standingFittings: { straps } }));
    assert.ok(product.errors.length > 0, `straps ${straps}: finding`);
    assert.ok(product.errors.some(({ path, kind, value }) =>
      kind === "range" && path.includes("straps") && value === straps), `straps ${straps}: located count finding`);
    assert.equal(product.sites?.some(({ id }) => id.startsWith("strapGrip")), false, `straps ${straps}: no strap grip`);
    assert.equal(Object.keys(product.controls ?? {}).some((id) => id.startsWith("strapPendulum")), false, `straps ${straps}: no pendulum`);
    assert.ok(product.sites?.some(({ id }) => id === "overheadRail"), `straps ${straps}: rail remains`);
    assert.ok(product.bounds !== null, `straps ${straps}: bounds`);
    const { min, max } = product.bounds!;
    assert.ok([min.x, min.y, min.z, max.x, max.y, max.z].every(Number.isFinite), `straps ${straps}: finite bounds`);
  }
});

test("RailCarriage principal selects alternate doorway", () => {
  const BUILD = AutoMovieArchetypeRailCarriage.BUILD;
  readObjects({
    default: AutoMovieArchetypeRailCarriage.part(),
    front: AutoMovieArchetypeRailCarriage.part({ principal: "frontDoor" }),
  }, ({ site }) => {
    const station = BUILD.doorways.platform.find(({ id }) => id === "frontDoor")!.station;
    assertNear(site("default", "doorway").at[2], 0, "default doorway at station 0");
    assertNear(site("front", "doorway").at[2], station, "front doorway at its station");
  });
});

test("RailCarriage responds to seatHeight and binds symbolic seatHeight", () => {
  const numeric = read(AutoMovieArchetypeRailCarriage.part({ seatHeight: 0.48 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeRailCarriage.part({ seatHeight: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 0.48 } } },
  ));
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("RailCarriage.partPlatform matches RailPlatform.part", () => {
  const viaCarriage = read(AutoMovieArchetypeRailCarriage.partPlatform());
  const viaPlatform = read(AutoMovieArchetypeRailPlatform.part());
  assert.ok(viaCarriage.sites?.some((site) => site.id === "platform"), "platform");
  assert.ok(viaCarriage.sites?.some((site) => site.id === "platformEdge"), "platformEdge");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(viaCarriage.bounds!.size[axis] - viaPlatform.bounds!.size[axis]) < 1e-9, axis);
  }
});
