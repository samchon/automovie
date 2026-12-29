import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertBoundPart } from "../../../internal/test/archetypes/assertBoundPart";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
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
      const heel = car.port("driverLeftRest").at;
      assert.ok(Math.abs(car.port("acceleratorFace").at[2] - heel[2] - 0.1) < 1e-6);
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

describe("car wheel clearance and cockpit", () => {
  const manual = { transmission: "manual", start: "key", parkingBrake: "lever" } as const;
  const automatic = { transmission: "automatic", start: "key", parkingBrake: "button" } as const;

  test("a wheel fits between the liner and the front door or reports each violated clearance", () => {
    const { compiler, close } = openPartFixture({});
    try {
      const read = (frontWheelhouse: number, wheelClearance: number) => {
        const part = Car.part({
          frontWheelhouse, wheelClearance, wheelDiameter: 0.6, tyreWidth: 0.2, wheelInset: 0.02,
          doorAxle: 0.5, frontOverhang: 0.9,
        });
        requireArchetypeFixture(compiler.parts.replace([A.model("car", A.use(part))]));
        return compiler.parts.appearance("car");
      };
      const good = requireArchetypeFixture(read(0.241, 0.189));
      const depth = "The front wheelhouse is deeper than its tyre is wide.";
      const clearance = "The front door hangs behind the front wheel arch.";
      for (const [width, room, reasons] of [
        [0.239, 0.189, [depth]], [0.241, 0.191, [clearance]], [0.239, 0.191, [depth, clearance]],
      ] as const) {
        const result = read(width, room);
        if (result.success) assert.fail("Expected insufficient wheel room");
        assert.deepEqual(result.errors.map(({ reason }) => reason), reasons);
        assert.ok(result.value && result.value.parts.length > 0);
      }
      assert.deepEqual(requireArchetypeFixture(read(0.241, 0.189)), good);
    } finally {
      close();
    }
  });

  test("the cut follows the rear wheel lip and keeps the leading jamb in place", () => {
    const car = (rearDoorCut: NonNullable<Car.IPartParams["rearDoorCut"]>) => Car.part({
      rearDoorCut, wheelbase: 2.7, wheelDiameter: 0.6, bumpTravel: 0.08,
      wheelClearance: 0.04, floorHeight: 0.3, rearDoorAxle: 0.2, doorAxle: 0.58, frontDoor: 1.15,
      width: 1.78, mass: 1380,
    });
    // At 45 degrees the tangent crosses the axle height a diagonal radius ahead.
    // Descending 80 mm to the floor adds another 80 mm to its forward reach.
    const middle = (-1.35 + Math.SQRT2 * 0.37 + 0.08 - 0.38) / 2;
    assertBoundPart("degrees", 45, car, {
      mass: 1380,
      sites: {
        rearLeftAperture: { at: [0.89, 0.3, middle], out: [0, 1, 0] },
        rearRightAperture: { at: [-0.89, 0.3, middle], out: [0, 1, 0] },
        rearLeftSillEdge: { at: [0.86, 0.3, middle], out: [0, 1, 0] },
        rearRightSillEdge: { at: [-0.86, 0.3, middle], out: [0, 1, 0] },
      },
    });
    const fixture = openPartFixture({ shallow: car(30), steep: car(45) });
    try {
      for (const [id, angle] of [["shallow", 30], ["steep", 45]] as const) {
        const radians = angle * Math.PI / 180;
        const foot = -1.35 + (0.37 + 0.08 * Math.sin(radians)) / Math.cos(radians);
        const front = 1.35 - 0.58 - 1.15;
        const sill = fixture.port(id, "rearLeftSillEdge").at;
        assert.ok(Math.abs(sill[2] - (foot + front) / 2) < 1e-6);
        const scene = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
        const panel = scene.parts.filter(({ id }) => id.includes("rearLeftDoor-panel"));
        const { min, max } = AutoMovieGeometryModel.restExtent(panel);
        assert.ok(Math.abs(max.z - front) < 1e-6 && Math.abs(min.z + 1.15) < 1e-6);
      }
      assert.deepEqual(fixture.port("shallow", "driverDoorGrip"), fixture.port("steep", "driverDoorGrip"));
    } finally {
      fixture.close();
    }
  });

  test("both inside and outside handles release a door and the latch rides on it", () => {
    const part = Car.part({ cockpit: manual, latchPull: 0.03 });
    readPart(part, (car) => {
      for (const [role, dx] of [["driver", -0.03], ["passenger", 0.03],
        ["rearLeft", -0.03], ["rearRight", 0.03]] as const) {
        const name = role + "InteriorDoorLatch";
        car.shifts(name + "Face", { [name]: 0.03 }, [dx, 0, 0]);
        car.refuses({ [name]: 0.031 });
      }
      const face = "driverInteriorDoorLatchFace";
      assert.notDeepEqual(car.port(face, { driverDoor: 40, driverDoorRelease: 1 }).at, car.port(face).at);
    });
    assertPartPlay.catchAtRest(part, "driverDoor", 40, "driverDoorRelease");
    const pose = (driverInteriorDoorLatch: number, driverDoor: number) =>
      ({ driverInteriorDoorLatch, driverDoor });
    assertPartPlay(part, [pose(0, 0), pose(0.03, 0), pose(0.03, 40), pose(0, 40), pose(0, 10)]);
    assertPartPlay(part, [pose(0, 0), pose(0.01, 0), pose(0.01, 40)], "driverDoorCatch");
  });

  test("the selector turns either way while the raised lever locks both rear wheels", () => {
    readPart(Car.part({ cockpit: manual, gearSwing: 30, parkingSwing: 45 }), (car) => {
      const height = 0.16 + 0.05 / 2;
      for (const sign of [-1, 1])
        car.shifts("gearKnob", { gearSelector: sign * 30 },
          [0, height * (Math.sqrt(3) / 2 - 1), sign * height / 2]);
      car.refuses({ gearSelector: 31 }, { gearSelector: -31 }, { parkingBrake: 46 });
      car.omits("parkingBrakeButton", "parkingBrakeSet", "startButton");
      const held = { parkingBrake: 45 };
      assert.ok(car.port("parkingBrakeGrip", held).at[1] > car.port("parkingBrakeGrip").at[1]);
      car.locks(held, { ...held, rearLeftSpin: 45 }, { ...held, rearRightSpin: 45 });
      car.port("base", { parkingBrake: 0, rearLeftSpin: 45, rearRightSpin: 45 });
    });
  });

  test("the button returns independently of the brake and shares its travel with a button start", () => {
    for (const start of ["key", "button"] as const)
      readPart(Car.part({ cockpit: { ...automatic, start }, buttonPress: 0.006 }), (car) => {
        car.omits("clutchPedal", "parkingBrake", start === "key" ? "startButton" : "ignition");
        car.shifts("parkingBrakeButtonFace", { parkingBrakeButton: 0.006 }, [0, -0.006, 0]);
        car.refuses({ parkingBrakeButton: 0.007 });
        if (start === "button") {
          car.port("base", { startButton: 0.006 });
          car.refuses({ startButton: 0.007 });
        }
        const held = { parkingBrakeSet: 1, parkingBrakeButton: 0 };
        car.locks(held, { ...held, rearLeftSpin: 45 }, { ...held, rearRightSpin: 45 });
        car.port("base", { parkingBrakeButton: 0.006, rearLeftSpin: 45, rearRightSpin: 45 });
      });
    readPart(Car.part(), (car) => {
      car.omits("driverInteriorDoorLatch", "gearSelector", "parkingBrake", "parkingBrakeSet");
    });
  });
});
