import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCar as Car } from "./AutoMovieArchetypeCar";

describe("AutoMovieArchetypeCar seat geometry", (): void => {
  test("keeps the independently measured pedal angle and seat setback for both packages", (): void => {
    const fixture = openPartFixture({
      low: Car.part({ kind: "sedan", model: "corolla", seatHeight: 0.2, seatAft: 0.89, pedalPlane: 68 }),
      high: Car.part({ kind: "sedan", model: "corolla", seatHeight: 0.4, seatAft: 0.79, pedalPlane: 46 }),
    });
    try {
      for (const [id, angle] of [["low", 68], ["high", 46]] as const) {
        const radians = angle * Math.PI / 180;
        assertTriple(
          fixture.port(id, "acceleratorFace").out,
          [0, Math.cos(radians), -Math.sin(radians)],
          `${id} pedal normal`,
        );
      }
      const wheelZ = (id: string): number => fixture.port(id, "leftSteeringGrip").at[2];
      assert.ok(Math.abs(wheelZ("low") - wheelZ("high") - 0.1) <= 1e-6);
    } finally {
      fixture.close();
    }
  });

  test("measures the cushion, pedal travel and steering turn in their installed planes", () => {
    const part = Car.part({
      kind: "sedan", model: "corolla", floorHeight: 0.3, seatHeight: 0.28, hipAboveSeat: 0.1,
      pedalPlane: 60, footLength: 0.2, pedalTravel: 0.05, steeringDiameter: 0.4, steeringAngle: 30,
    });
    readPart(part, (car) => {
      assert.ok(Math.abs(car.port("driverSeat").at[1] - 0.48) < 1e-6);
      assert.ok(Math.abs(car.port("acceleratorFace").at[1] - (0.3 + 0.1 * Math.sqrt(3))) < 1e-6);
      car.shifts("acceleratorFace", { accelerator: 0.04 }, [0, -0.02, 0.02 * Math.sqrt(3)]);
      car.shifts("leftSteeringGrip", { wheel: 90 }, [-0.2, -0.1 * Math.sqrt(3), -0.1]);
    });
  });

  test("uses the row pitch, rear jamb and load length of the chosen body", () => {
    const van = (loadLength: number) => Car.part({
      kind: "van", sideStep: 0.42, seatHeight: 0.3, hipAboveSeat: 0.1, loadLength,
    });
    const sedan = (rearDoorAxle: number) => Car.part({ kind: "sedan", rearDoorAxle });
    const fixture = openPartFixture({
      short: van(2.4), long: van(2.6), front: sedan(0.2), back: sedan(0.1),
      pickup: Car.part({ kind: "pickup", rowPitch: 0.82 }),
    });
    try {
      const z = (id: string, name: string) => fixture.port(id, name).at[2];
      assert.ok(Math.abs(fixture.port("short", "driverSeat").at[1] - 0.62) < 1e-6);
      assert.ok(Math.abs(z("long", "cargo") - z("short", "cargo") - 0.1) < 1e-6);
      assert.ok(Math.abs(z("front", "rearLeftDoorGrip") - z("back", "rearLeftDoorGrip") - 0.1) < 1e-6);
      assert.equal(z("front", "driverDoorGrip"), z("back", "driverDoorGrip"));
      assert.ok(Math.abs(z("pickup", "driverSeat") - z("pickup", "rearSeat") - 0.82) < 1e-6);
    } finally {
      fixture.close();
    }
  });

  test("builds seats whose backs do not recline without a reclining hinge", (): void => {
    readPart(Car.part({ kind: "sedan", model: "corolla", recline: 0 }), (car) => {
      assert.ok(car.sites().includes("driverSeat"));
      car.omits("driverSeatBack");
    });
  });

  test("builds what its author states over the common build", (): void => {
    const fixture = openPartFixture({
      custom: Car.part({
        kind: "sedan",
        model: "corolla",
        build: { door: { ...Car.BUILD.door, panel: 0.07 } },
      }),
    });
    try {
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("custom"));
      const panel = appearance.parts.find(({ id }) => /(^|[:\-])driverDoor-panel$/.test(id));
      assert.ok(panel !== undefined, "expected driverDoor panel part");
      assert.equal(panel.geometry.type, "primitive");
      assert.equal(panel.geometry.shape.type, "box");
      assert.ok(Math.abs(panel.geometry.shape.width - 0.07) <= 1e-6);
    } finally {
      fixture.close();
    }
  });

  test("paints each part in its author's color", (): void => {
    const fixture = openPartFixture({
      painted: Car.part({
        kind: "sedan",
        model: "corolla",
        colors: { body: "#a83c32", doors: "#124155" },
      }),
    });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "painted" },
          { type: "scene" },
        ),
      );
      const hexes = new Set(
        scene.materials
          .map(({ baseColor }) => baseColor.hex)
          .filter((hex): hex is string => hex !== null),
      );
      assert.ok(hexes.has("#a83c32"));
      assert.ok(hexes.has("#124155"));
    } finally {
      fixture.close();
    }
  });

  test("leaves the room under the bonnet empty without an engine", (): void => {
    const fixture = openPartFixture({
      electric: Car.part({ kind: "sedan", model: "corolla", engine: false }),
    });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "electric" },
          { type: "scene" },
        ),
      );
      assert.ok(!scene.parts.some(({ id }) => id.includes("engine")));
      assert.ok(scene.parts.some(({ id }) => id.includes("firewall")));
      assert.ok(fixture.sites("electric").includes("bonnetGrip"));
    } finally {
      fixture.close();
    }
  });

  test("reports invalid equipment measurements that are not above zero", (): void => {
    refusePart(
      Car.part({ kind: "sedan", model: "corolla", seatHeight: 0.2, seatAft: 0, pedalPlane: -1 }),
      /seatAft|pedalPlane|positive|range/i,
    );
  });
});

for (const model of ["corolla", "camry"] as const)
  test(`bumper follows the shell width with the bonnet raised (${model})`, (): void => {
    const part = Car.part({ kind: "sedan", model });
    assertPartDetail(part, {
      ports: ["driverSeat", "bonnetGrip"],
      state: { bonnetRelease: 1, bonnet: 26 },
      label: `car-${model}-26`,
    });
    assertPartDetail(part, {
      ports: ["driverSeat", "bonnetGrip"],
      state: { bonnetRelease: 1, bonnet: 52 },
      label: `car-${model}-52`,
    });
  });
      const heel = car.port("driverLeftRest").at;
      assert.ok(Math.abs(car.port("acceleratorFace").at[2] - heel[2] - 0.1) < 1e-6);
