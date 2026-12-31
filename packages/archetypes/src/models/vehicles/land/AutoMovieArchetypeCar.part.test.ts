import assert from "node:assert/strict";
import { test } from "vitest";

import { CAR_TRANSIT } from "../../../internal/road-vehicle-geometry/CAR_TRANSIT";
import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCar } from "./AutoMovieArchetypeCar";

test("stands every road car class on its four wheels with its own closures and sites", (): void => {
  const fixture: IPartFixture = openPartFixture({
    sedan: AutoMovieArchetypeCar.part({ kind: "sedan" }),
    hatchback: AutoMovieArchetypeCar.part({ kind: "hatchback" }),
    van: AutoMovieArchetypeCar.part({ kind: "van" }),
    pickup: AutoMovieArchetypeCar.part({ kind: "pickup" }),
  });
  try {
    for (const [id, required] of [
      ["sedan", ["driverSeat", "passengerSeat", "rearSeat", "driverDoorGrip", "bonnetGrip", "bootGrip", "load"]],
      ["hatchback", ["driverSeat", "rearSeat", "bootGrip", "load"]],
      ["van", ["driverSeat", "cargo", "slidingAperture", "slidingDoorGrip", "cargoLeftDoorGrip", "cargoRightDoorGrip"]],
      ["pickup", ["driverSeat", "rearSeat", "bed", "tailgateGrip"]],
    ] as const) {
      const { min } = fixture.extent(id);
      assert.ok(Math.abs(min.y) <= 1e-5, `${id} rests at y=${min.y}`);
      assert.ok(fixture.weigh(id).mass > 0, `${id} has positive mass`);
      const sites = fixture.sites(id);
      for (const site of required) assert.ok(sites.includes(site), `${id} missing ${site}`);
    }
  } finally {
    fixture.close();
  }
});

test("steers front wheels from the wheel, opens closures and supports cockpit controls", (): void =>
  readPart(
    AutoMovieArchetypeCar.part({
      kind: "sedan",
      cockpit: { transmission: "manual", start: "button", parkingBrake: "lever" },
    }),
    (car) => {
    car.port("base", { driverDoorRelease: 1, driverDoor: 40, bonnetRelease: 1, bonnet: 30 });
    // Front wheels follow steering wheel.
    const ratio = car.follows("frontLeftWheel", "wheel", 145);
    assert.ok(ratio > 5 && ratio < 20, `unexpected steer angle ${ratio}`);
    // Suspension, windows and cockpit controls move within limits.
    car.port("base", {
      frontLeftSuspension: 0.04,
      rearRightSpin: 180,
      driverWindow: 0.2,
      brakePedal: 0.04,
      clutchPedal: 0.04,
      hornPad: 0.003,
      turnSignalStalk: 5,
      startButton: 0.002,
    });
    car.refuses({ driverDoor: -1 }, { bonnet: -1 });
  }));

test("holds a shut car door until its handle is released", () =>
  assertPartPlay.catchAtRest(AutoMovieArchetypeCar.part({ kind: "sedan" }), "driverDoor", 40, "driverDoorRelease"));

test("omits reclining seat-back hinges when recline is zero and preserves low/high detail", (): void => {
  readPart(AutoMovieArchetypeCar.part({ kind: "sedan", recline: 0 }), (car) => {
    car.omits("driverSeatBack");
  });
  const part = AutoMovieArchetypeCar.part({
    kind: "sedan",
    drawings: {
      "body-bumper": { type: "bevel", width: 1.78, height: 0.25, depth: 0.12, inset: 0.01 },
    },
  });
  const read = (detail: "low" | "high") => {
    let result: unknown;
    readPart(AutoMovieArchetypePart.use(part, { detail }), (car) => {
      result = [car.weigh(), car.port("driverSeat"), car.port("bonnetGrip"), car.sites()];
    });
    return result;
  };
  assert.deepEqual(read("high"), read("low"));
});

test("mounts dual headlamp spot lights and look/light outputs on a car", (): void => {
  const fixture: IPartFixture = openPartFixture({ sedan: AutoMovieArchetypeCar.part({ kind: "sedan" }) });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "sedan" },
        { type: "scene" },
      ),
    );
    assert.equal(scene.lights?.length, 2);
    assert.equal(
      scene.outputs?.filter(({ to }) => to.type === "light" && to.property === "emission").length,
      2,
    );
    assert.ok(
      (scene.outputs?.filter(({ to }) => to.type === "material" && to.property === "emission")
        .length ?? 0) >= 10,
    );
  } finally {
    fixture.close();
  }
});

test("applies published van and pickup tyre presets", (): void => {
  const inch = 0.0254;
  for (const [kind, model, tyre, expectedDiameter] of [
    ["van", "transitL1", "r16c", 16 * inch + 2 * 0.215 * 0.65],
    ["van", "transitL2", "r17c", 17 * inch + 2 * 0.215 * 0.6],
    ["pickup", "ranger4x2", "r17", 17 * inch + 2 * 0.255 * 0.7],
    ["pickup", "ranger4x4", "r18", 18 * inch + 2 * 0.255 * 0.65],
  ] as const) {
    readPart(AutoMovieArchetypeCar.part({ kind, model, tyre }), (car) => {
      const wheelRadius = car.port("frontLeftSpinMark").at[1];
      assert.ok(
        Math.abs(wheelRadius - expectedDiameter / 2) <= 1e-6,
        `${kind}/${model}/${tyre}: expected radius ${expectedDiameter / 2}, got ${wheelRadius}`,
      );
    });
  }
});

test("stands a car on a tyre that it is offered on beside the report of another", (): void => {
  const { wheelDiameter } = CAR_TRANSIT.tyres.r17c;
  const cases: readonly (readonly [
    AutoMovieArchetypeCar.IPartParams, AutoMovieArchetypeCar.Tyre, readonly string[], AutoMovieArchetypeCar.IPartParams,
  ])[] = [
    // A car with a single tyre keeps its own sizes.
    [{ kind: "sedan" }, "r16c", ["single"], {}],
    [{ kind: "sedan", wheelDiameter: 0.7 }, "r18", ["single"], {}],
    [{ kind: "hatchback", model: "jazzElegance" }, "r17", ["single"], {}],
    [{ kind: "own" }, "r17c", ["single"], {}],
    // A car with several takes the first, unless only another has the stated size.
    [{ kind: "van" }, "r18", ["r16c", "r17c"], { tyre: "r16c" }],
    [{ kind: "van", model: "specimen" }, "r17", ["r16c", "r17c"], { tyre: "r16c" }],
    [{ kind: "van", wheelDiameter }, "r18", ["r16c", "r17c"], { tyre: "r17c" }],
    [{ kind: "pickup", model: "ranger4x4" }, "r16c", ["r17", "r18"], { tyre: "r17" }],
  ];
  const fixture: IPartFixture = openPartFixture({});
  try {
    const { compiler } = fixture;
    const car = { type: "reference", target: "part-model", id: "car" } as const;
    const read = (params: AutoMovieArchetypeCar.IPartParams) => {
      requireArchetypeFixture(compiler.parts.replace([AutoMovieArchetypePart.model(car.id, AutoMovieArchetypePart.use(AutoMovieArchetypeCar.part(params)))]));
      return compiler.model.product(car, { type: "scene" });
    };
    for (const [params, tyre, offered, fallback] of cases) {
      const label = `${JSON.stringify(params)} on ${tyre}`;
      const expected = requireArchetypeFixture(read({ ...params, ...fallback }));
      const result = read({ ...params, tyre });
      if (result.success) assert.fail(`${label} is not reported`);
      assert.deepEqual(result.value, expected, label);
      assert.deepEqual(
        result.errors.map((error) => ({
          path: error.path,
          value: error.value,
          feasible: "feasible" in error ? error.feasible : undefined,
        })),
        [{
          path: "$.root.part.uses.drawn.draw.choices.tyre.value",
          value: tyre,
          feasible: { kind: "alternatives", values: offered },
        }],
        label,
      );
      // The repaired selection clears the report.
      assert.deepEqual(requireArchetypeFixture(read({ ...params, ...fallback })), expected, label);
    }
  } finally {
    fixture.close();
  }
});

test("keeps a stated wheel over the one of the chosen tyre", (): void => {
  readPart(AutoMovieArchetypeCar.part({ kind: "van", tyre: "r17c", wheelDiameter: 0.7 }), (car) => {
    assert.ok(Math.abs(car.port("frontLeftSpinMark").at[1] - 0.35) <= 1e-6);
  });
});
