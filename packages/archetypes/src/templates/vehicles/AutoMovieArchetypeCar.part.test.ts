import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readObjects } from "../../internal/test/parts/readObjects";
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
    "bonnetGrip",
    "bootGrip",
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
  assert.ok(Object.hasOwn(hatchRead.controls!, "boot"), "rear hatch control");
  assert.equal(hatchRead.controls!.boot, 0);
  assert.ok(hatchRead.controls !== null && "wiper" in hatchRead.controls, "wiper control");
  assert.ok(hatchRead.couplings?.some((c) =>
    c.type === "sum" &&
    c.terms.some(({ coordinate, factor }) => coordinate.of === "drawn:passengerWiper" && factor === 1) &&
    c.terms.some(({ coordinate, factor }) => coordinate.of === "drawn:wiper" && factor === -1),
  ), "passengerWiper follows wiper");
  assert.ok(
    hatchRead.couplings?.some((c) =>
      "follower" in c && (c.follower.of === "drawn:frontLeftWheel" || c.follower.of === "drawn:frontRightWheel"),
    ),
    "Ackermann steering couplings",
  );
  const seatHeight = hatchRead.dimensions?.["drawn/seatHeight"];
  assert.ok(typeof seatHeight === "number", "drawn seat height");
  assert.ok(seatHeight >= 0.127, "seatHeight lower SAE J1100 bound");
  assert.ok(seatHeight <= 0.405, "seatHeight upper SAE J1100 bound");

  const van = read(AutoMovieArchetypeCar.part({ kind: "van", model: "transitL1" }));
  const sliding = van.couplings?.find((c) => c.type === "table" && c.follower.of === "drawn:slidingDoorOut");
  assert.ok(sliding !== undefined, "slidingDoorOut coupling on van");
  assert.ok(sliding && "rows" in sliding && sliding.rows.length === 3, "slidingDoorOut uses 3-row table");
});

test("Car keeps driverSeatBackTop and passengerSeatBackTop for both seatBacks options", () => {
  const defaultRead = read(AutoMovieArchetypeCar.part());
  assert.ok(defaultRead.sites?.some((s) => s.id === "driverSeatBackTop"), "reclining driverSeatBackTop");
  assert.ok(defaultRead.sites?.some((s) => s.id === "passengerSeatBackTop"), "reclining passengerSeatBackTop");
});

test("Car reverses front steering across the same running gear in both handed cabins", () => {
  for (const drive of ["left", "right"] as const) {
    const car = AutoMovieArchetypeCar.part({ kind: "sedan", drive });
    const rest = read(car);
    assert.ok(!rest.symmetries?.some(({ id }) => id === "runningGear"));
    for (const id of ["wheel", "frontLeftWheel", "frontRightWheel", "frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin"]) {
      assert.ok(Object.hasOwn(rest.controls!, id), id);
      assert.equal(rest.controls![id], 0, id);
    }
    const positive = readPartProducts(compiler, car, { wheel: 90, frontLeftSpin: 30, rearLeftSpin: 30 });
    const negative = readPartProducts(compiler, car, { wheel: -90, frontRightSpin: 30, rearRightSpin: 30 });
    assert.deepEqual(positive.errors, []);
    assert.deepEqual(negative.errors, []);
    assert.equal(positive.controls!.wheel, 90);
    assert.equal(negative.controls!.wheel, -90);
    assert.ok(positive.controls!.frontLeftWheel! > positive.controls!.frontRightWheel!);
    assert.ok(positive.controls!.frontRightWheel! > 0);
    for (const [a, b] of [["Left", "Right"], ["Right", "Left"]] as const) {
      assertNear(positive.controls![`front${a}Wheel`]!, -negative.controls![`front${b}Wheel`]!, a);
      for (const end of ["front", "rear"]) {
        const left = `${end}${a}Spin`;
        const right = `${end}${b}Spin`;
        assert.equal(positive.controls![left], a === "Left" ? 30 : 0);
        assert.equal(negative.controls![right], a === "Left" ? 30 : 0);
        const [x, y, z] = positive.ports![left + "Mark"]!.xyz;
        assertTriple(negative.ports![right + "Mark"]!.xyz, [-x, y, z], end + a);
        if (a === "Left") assert.notDeepEqual(positive.ports![left + "Mark"], rest.ports![left + "Mark"]);
      }
    }
    assert.deepEqual(read(car).ports, rest.ports);
  }
});

test("Car keeps handed wiper pivots fixed as both arms rise through half and full sweep", () => {
  for (const drive of ["left", "right"] as const) {
    const car = AutoMovieArchetypeCar.part({ drive });
    readObjects({ car }, ({ port, site }) => {
      const sign = drive === "left" ? 1 : -1;
      assert.ok(sign * site("car", "driverSeat").at[0] > 0);
      const driver = port("car", "joint:wiper");
      const passenger = port("car", "joint:passengerWiper");
      assert.notEqual(driver.at[0], passenger.at[0]);
      for (const name of ["wiper", "passengerWiper"]) {
        const rest = port("car", "joint:" + name);
        assertTriple(rest.out, [0, 0, -sign], name);
        for (const wiper of [44, 88, 0]) {
          const frame = port("car", "joint:" + name, { wiper });
          assertTriple(frame.at, rest.at, name);
          assertTriple(frame.out, rest.out, name);
          const radians = wiper * Math.PI / 180;
          assertTriple(frame.along, [sign * Math.sin(radians), Math.cos(radians), 0], name);
        }
      }
    });
  }
});

test("Car fixed seat backs retain top sites and omit reclining controls", () => {
  const fixed = AutoMovieArchetypeCar.part({ recline: 0 });
  readPart(fixed, (car) => {
    for (const name of ["driverSeatBack", "passengerSeatBack"]) {
      assert.ok(car.sites().includes(name + "Top"));
      car.omits(name);
    }
  });
  readObjects({ moving: AutoMovieArchetypeCar.part({ recline: 30 }) }, ({ site }) => {
    for (const name of ["driverSeatBack", "passengerSeatBack"]) {
      const top = name + "Top";
      const rest = site("moving", top).at;
      assert.notDeepEqual(site("moving", top, { [name]: 15 }).at, rest);
      assertTriple(site("moving", top, { [name]: 0 }).at, rest, top);
    }
  });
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

test("key grip turns in place and start button face travels on the button", () => {
  readObjects({
    key: AutoMovieArchetypeCar.part({ cockpit: { transmission: "automatic", start: "key", parkingBrake: "lever" } }),
    button: AutoMovieArchetypeCar.part({ cockpit: { transmission: "automatic", start: "button", parkingBrake: "lever" }, buttonPress: 0.004 }),
  }, ({ site }) => {
    const rest = site("key", "ignitionGrip");
    const turned = site("key", "ignitionGrip", { ignition: 90 });
    for (const i of [0, 1, 2] as const) assert.ok(Math.abs(rest.at[i] - turned.at[i]) < 1e-9);
    assert.ok(Math.abs(rest.out.reduce((sum, x, i) => sum + x * turned.out[i]!, 0)) < 1e-9);
    const face = site("button", "startButtonFace");
    const pressed = site("button", "startButtonFace", { startButton: 0.004 });
    assert.ok(Math.abs(pressed.at[2] - face.at[2] - 0.004) < 1e-9);
    assert.deepEqual(site("button", "startButtonFace", { startButton: 0 }), face);
  });
});

test("Car drawn wiper coordinates identify the public leader and passenger follower", () => {
  const car = AutoMovieArchetypeCar.part();
  const row = read(car).couplings?.find(({ id }) => id === "drawn:passengerWiperFollows");
  assert.ok(row?.type === "sum");
  assert.deepEqual(row.terms.map(({ coordinate, factor }) => [coordinate.of, factor]),
    [["drawn:passengerWiper", 1], ["drawn:wiper", -1]]);
  readPart(car, (fixture) => {
    for (const angle of [0, 44, 88])
      assert.equal(fixture.follows("passengerWiper", "wiper", angle), angle);
  });
});

for (const [kind, control] of [["sedan", "bonnet"], ["sedan", "boot"], ["hatchback", "boot"]] as const)
  test(`Car ${kind} ${control} catch gates both endpoints on closure and release`, () => {
    const car = AutoMovieArchetypeCar.part({ kind });
    const release = control + "Release";
    const row = read(car).couplings?.find(({ id }) => id === "drawn:" + control + "Catch");
    assert.ok(row?.type === "sum");
    assert.equal(row.at, undefined);
    assert.deepEqual(row.range, { least: 0, most: 0 });
    assert.deepEqual(row.while?.map(({ coordinate, range }) => [coordinate.of, range.least, range.most]), [
      ["drawn:" + control, 0, 0],
      ["drawn:" + release, 0, 0],
    ]);
    const fixture = openPartFixture({ thing: car });
    try {
      const reader = requireArchetypeFixture(
        fixture.compiler.parts.prepare("thing", { ports: [], controls: [control, release] }),
      );
      try {
        const closed = { [control]: 0, [release]: 0 };
        const released = { [control]: 0, [release]: 1 };
        const raised = { [control]: 20, [release]: 1 };
        const open = { [control]: 20, [release]: 0 };
        for (const [before, after] of [
          [closed, closed], [closed, raised], [released, open], [open, closed],
        ] as const) {
          const pose = requireArchetypeFixture(reader.pose(after, before));
          assert.equal(pose.values[control], after[control]);
          assert.equal(pose.values[release], after[release]);
        }
      } finally {
        reader.close();
      }
    } finally {
      fixture.close();
    }
  });

for (const [kind, control] of [["sedan", "bonnet"], ["sedan", "boot"], ["hatchback", "boot"]] as const)
  test(`Car ${kind} opens the released ${control} and moves its grip`, () => {
    const car = AutoMovieArchetypeCar.part({ kind });
    const release = control + "Release";
    const state = { [release]: 1, [control]: 20 };
    const rest = read(car);
    for (const id of [control, release]) {
      assert.ok(Object.hasOwn(rest.controls!, id));
      assert.equal(rest.controls![id], 0);
    }
    const open = readPartProducts(compiler, car, state);
    assert.deepEqual(open.errors, []);
    assert.equal(open.controls![control], 20);
    readObjects({ car }, ({ site }) => {
      const grip = control + "Grip";
      assert.notDeepEqual(site("car", grip, state).at, site("car", grip).at);
    });
    readPart(car, (fixture) => fixture.locks({}, { [control]: 20 }));
  });

for (const drive of ["left", "right"] as const)
  test(`Car van slides outward on the kerb side for ${drive} drive`, () => {
    const car = AutoMovieArchetypeCar.part({ kind: "van", model: "transitL1", drive });
    const rest = read(car);
    for (const id of ["slidingDoor", "slidingDoorOut", "slidingDoorRelease"]) {
      assert.ok(Object.hasOwn(rest.controls!, id), id);
      assert.equal(rest.controls![id], 0);
    }
    readObjects({ car }, ({ site }) => {
      const [x, y, z] = site("car", "slidingDoorGrip").at;
      for (const travel of [0.00175, 0.0035, 0.1]) {
        const state = { slidingDoorRelease: 1, slidingDoor: travel };
        const moved = readPartProducts(compiler, car, state);
        assert.deepEqual(moved.errors, []);
        assert.equal(moved.controls!.slidingDoor, travel);
        const outward = travel < 0.0035 ? 0.03 : 0.06;
        assertNear(moved.controls!.slidingDoorOut!, outward, "clearance");
        assertTriple(site("car", "slidingDoorGrip", state).at,
          [x + (drive === "left" ? -outward : outward), y, z - travel], "kerb grip");
      }
    });
  });
