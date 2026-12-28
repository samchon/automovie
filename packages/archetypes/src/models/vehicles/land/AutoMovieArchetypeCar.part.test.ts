import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCar as Car } from "./AutoMovieArchetypeCar";

test("stands every road car class on its four wheels with its own closures and sites", (): void => {
  const fixture: IPartFixture = openPartFixture({
    sedan: Car.part({ kind: "sedan" }),
    hatchback: Car.part({ kind: "hatchback" }),
    van: Car.part({ kind: "van" }),
    pickup: Car.part({ kind: "pickup" }),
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
    Car.part({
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
  assertPartPlay.catchAtRest(Car.part({ kind: "sedan" }), "driverDoor", 40, "driverDoorRelease"));

test("omits reclining seat-back hinges when recline is zero and preserves low/high detail", (): void => {
  readPart(Car.part({ kind: "sedan", recline: 0 }), (car) => {
    car.omits("driverSeatBack");
  });
  const part = Car.part({
    kind: "sedan",
    drawings: {
      "body-bumper": { type: "bevel", width: 1.78, height: 0.25, depth: 0.12, inset: 0.01 },
    },
  });
  const read = (detail: "low" | "high") => {
    let result: unknown;
    readPart(A.use(part, { detail }), (car) => {
      result = [car.weigh(), car.port("driverSeat"), car.port("bonnetGrip"), car.sites()];
    });
    return result;
  };
  assert.deepEqual(read("high"), read("low"));
});

test("mounts dual headlamp spot lights and look/light outputs on a car", (): void => {
  const fixture: IPartFixture = openPartFixture({ sedan: Car.part({ kind: "sedan" }) });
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

test("applies published van and pickup tyre presets and rejects mismatched tyres", (): void => {
  const inch = 0.0254;
  for (const [kind, model, tyre, expectedDiameter] of [
    ["van", "transitL1", "r16c", 16 * inch + 2 * 0.215 * 0.65],
    ["van", "transitL2", "r17c", 17 * inch + 2 * 0.215 * 0.6],
    ["pickup", "ranger4x2", "r17", 17 * inch + 2 * 0.255 * 0.7],
    ["pickup", "ranger4x4", "r18", 18 * inch + 2 * 0.255 * 0.65],
  ] as const) {
    readPart(Car.part({ kind, model, tyre }), (car) => {
      const wheelRadius = car.port("frontLeftSpinMark").at[1];
      assert.ok(
        Math.abs(wheelRadius - expectedDiameter / 2) <= 1e-6,
        `${kind}/${model}/${tyre}: expected radius ${expectedDiameter / 2}, got ${wheelRadius}`,
      );
    });
  }
  assert.throws(() => Car.part({ kind: "sedan", tyre: "r16c" }), /not offered/i);
  assert.throws(() => Car.part({ kind: "van", tyre: "r18" }), /not offered/i);
});
