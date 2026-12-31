import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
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
  for (const id of ["door", "doorFollower", "frontDoor", "rearDoor", "farDoor0", "farDoor1", "farDoor2", "frontTruck", "rearTruck", "frontTruckFrontAxle", "rearTruckRearAxle"]) {
    assert.ok(product.controls?.[id], `control ${id}`);
  }
  assert.ok(product.ports?.frontTruckFrontAxleMark, "frontTruckFrontAxleMark");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("RailCarriage standingFittings adds overhead rail, straps and stop button", () => {
  const product = read(AutoMovieArchetypeRailCarriage.part({ standingFittings: { straps: 3 } }));
  assert.ok(product.sites?.some((site) => site.id === "overheadRail"), "overheadRail");
  assert.ok(product.sites?.some((site) => site.id === "stopButtonFace"), "stopButtonFace");
  assert.ok(product.controls?.stopButton, "stopButton control");
  for (const n of [1, 2, 3]) {
    assert.ok(product.sites?.some((site) => site.id === `strapGrip${n}`), `strapGrip${n}`);
    assert.ok(product.controls?.[`strapPendulum${n}`], `strapPendulum${n}`);
  }
});

test("RailCarriage principal selects alternate doorway", () => {
  const defaultCar = read(AutoMovieArchetypeRailCarriage.part());
  const frontCar = read(AutoMovieArchetypeRailCarriage.part({ principal: "frontDoor" }));
  assert.ok(Math.abs(frontCar.ports!.doorway!.xyz[2] - defaultCar.ports!.doorway!.xyz[2]) > 1);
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
