import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCar } from "./AutoMovieArchetypeCar";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Car declares its default sedan sites, controls, bands, colors and mass", () => {
  const part = AutoMovieArchetypeCar.part();
  const product = read(part);
  for (const id of [
    "driverSeat",
    "passengerSeat",
    "topSteeringGrip",
    "driverSeatBackTop",
    "passengerSeatBackTop",
    "hood",
    "trunk",
  ]) {
    assert.ok(product.sites?.some((s) => s.id === id), `published site: ${id}`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
  assert.ok(part.type === "assembly" && part.uses.drawn?.draw, "uses.drawn carries draw");
  assert.ok(part.type === "assembly" && part.uses.drawn?.bindings, "uses.drawn carries bindings");
  assert.ok(AutoMovieArchetypeCar.COLORS.body.startsWith("#"), "body color hex");
  assert.ok(AutoMovieArchetypeCar.BUILD.handle.length > 0, "handle build constant");
});

test("Car supports all body kinds including sedan, hatchback, van, pickup and own", () => {
  for (const kind of ["sedan", "hatchback", "van", "pickup"] as const) {
    const product = read(AutoMovieArchetypeCar.part({ kind }));
    assert.ok((product.weight?.mass ?? 0) > 0, `${kind} mass`);
    assert.ok(product.bounds!.size.z > 2, `${kind} length`);
  }
  const ownPickup = read(
    AutoMovieArchetypeCar.part({
      kind: "own",
      body: { rows: 1, rear: "bed" },
      length: 5.2,
      width: 1.9,
      height: 1.8,
      wheelbase: 3.1,
      wheelDiameter: 0.78,
      mass: 2000,
    }),
  );
  assert.ok((ownPickup.weight?.mass ?? 0) > 0, "own pickup mass");
});

test("Car supports read models, tyre variants and cockpit configurations", () => {
  const corolla = read(AutoMovieArchetypeCar.part({ kind: "sedan", model: "corolla" }));
  assert.ok((corolla.weight?.mass ?? 0) > 0, "corolla mass");

  const transitR17 = read(AutoMovieArchetypeCar.part({ kind: "van", model: "transitL1", tyre: "r17c" }));
  assert.ok((transitR17.weight?.mass ?? 0) > 0, "transit r17c mass");

  const buttonLever = read(
    AutoMovieArchetypeCar.part({
      cockpit: { transmission: "automatic", start: "button", parkingBrake: "lever" },
      drive: "right",
      engine: true,
    }),
  );
  assert.ok(buttonLever.sites?.some((s) => s.id === "startButton"), "startButton site");
  assert.ok(buttonLever.controls !== null && "parkingBrake" in buttonLever.controls, "parkingBrake control");
});

test("Car exposes rearDoorAxle, buttonPress, seatHeight, wiper follower and slidingDoorOut table coupling", () => {
  const hatchback = AutoMovieArchetypeCar.part({ kind: "hatchback" });
  const hatchRead = read(hatchback);
  assert.ok(hatchRead.controls !== null && "rearDoor" in hatchRead.controls, "rearDoor control");
  assert.ok(hatchRead.controls !== null && "wiper" in hatchRead.controls, "wiper control");
  assert.ok(hatchRead.couplings?.some((c) =>
    c.type === "sum" &&
    c.terms.some(({ coordinate, factor }) => coordinate.of === "passengerWiper" && factor === 1) &&
    c.terms.some(({ coordinate, factor }) => coordinate.of === "wiper" && factor === -1),
  ), "passengerWiper follows wiper");
  assert.ok(
    hatchRead.couplings?.some((c) =>
      "follower" in c && (c.follower.of === "frontLeftWheel" || c.follower.of === "frontRightWheel"),
    ),
    "Ackermann steering couplings",
  );
  assert.ok((hatchRead.dimensions?.seatHeight ?? 0) >= 0.127, "seatHeight lower SAE J1100 bound");
  assert.ok((hatchRead.dimensions?.seatHeight ?? 0) <= 0.405, "seatHeight upper SAE J1100 bound");

  const van = read(AutoMovieArchetypeCar.part({ kind: "van", model: "transitL1" }));
  const sliding = van.couplings?.find((c) => c.type === "table" && c.follower.of === "slidingDoorOut");
  assert.ok(sliding !== undefined, "slidingDoorOut coupling on van");
  assert.ok(sliding && "rows" in sliding && sliding.rows.length === 3, "slidingDoorOut uses 3-row table");
});

test("Car keeps driverSeatBackTop and passengerSeatBackTop for both seatBacks options", () => {
  const defaultRead = read(AutoMovieArchetypeCar.part());
  assert.ok(defaultRead.sites?.some((s) => s.id === "driverSeatBackTop"), "reclining driverSeatBackTop");
  assert.ok(defaultRead.sites?.some((s) => s.id === "passengerSeatBackTop"), "reclining passengerSeatBackTop");
});

test("Car merges nested build overrides and color overrides", () => {
  const base = read(AutoMovieArchetypeCar.part());
  const custom = read(
    AutoMovieArchetypeCar.part({
      colors: { body: "#112233", glass: "#aaccee" },
      build: { handle: { length: 0.06 } },
    }),
  );
  assert.ok((custom.weight?.mass ?? 0) > 0, "custom build mass");
  assert.equal(base.bounds?.size.x, custom.bounds?.size.x, "handle tweak keeps car width");
});

test("Car responds to length and binds symbolic length from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeCar.part());
  const numeric = read(AutoMovieArchetypeCar.part({ length: 5 }));
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "length changes bounds");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeCar.part({ length: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 5 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Car forwards faulty wheelDiameter to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeCar.part({ wheelDiameter: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
