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
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCar } from "./AutoMovieArchetypeCar";

describe("AutoMovieArchetypeCar seat geometry", (): void => {
  test("keeps the independently measured pedal angle and seat setback for both packages", (): void => {
    const fixture = openPartFixture({
      low: AutoMovieArchetypeCar.part({ kind: "sedan", model: "corolla", seatHeight: 0.2, seatAft: 0.89, pedalPlane: 68 }),
      high: AutoMovieArchetypeCar.part({ kind: "sedan", model: "corolla", seatHeight: 0.4, seatAft: 0.79, pedalPlane: 46 }),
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
    const part = AutoMovieArchetypeCar.part({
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
    const van = (loadLength: number) => AutoMovieArchetypeCar.part({
      kind: "van", sideStep: 0.42, seatHeight: 0.3, hipAboveSeat: 0.1, loadLength,
    });
    const sedan = (rearDoorAxle: number) => AutoMovieArchetypeCar.part({ kind: "sedan", rearDoorAxle });
    const fixture = openPartFixture({
      short: van(2.4), long: van(2.6), front: sedan(0.2), back: sedan(0.1),
      pickup: AutoMovieArchetypeCar.part({ kind: "pickup", rowPitch: 0.82 }),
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

  test("places the steering column, seats and openings from the stated cabin measurements", () => {
    const part = AutoMovieArchetypeCar.part({
      kind: "sedan", drive: "right", wheelbase: 2.8, frontOverhang: 0.9, width: 1.8,
      doorAxle: 0.6, frontDoor: 1.2, pillarSeat: 0.2, rearDoorAxle: 0.25, rearSeatPillar: 0.3,
      rearWheelhouse: 0.31, floorHeight: 0.3, seatHeight: 0.3, hipAboveSeat: 0.1,
      occupantOffset: 0.36, footOffset: 0.09, seatAft: 0.8, footwell: 0.95,
      steeringAft: 0.38, steeringHeight: 0.6, steeringDiameter: 0.38, steeringRatio: 16,
      lockTurns: 2.4, beltHeight: 0.95, bonnetDrop: 0.12, bumperTop: 0.56,
      windowHeight: 0.4, rearWindowTravel: 0.125, doorSwing: 62, bonnetSwing: 55, bootSwing: 70,
    });
    readPart(part, (car) => {
      car.stands("driverSeat", [-0.36, 0.5, 0.04]);
      car.stands("rearSeat", [0, 0.5, -0.61]);
      car.stands("leftSteeringGrip", [-0.17, 0.9, 0.22]);
      car.stands("bonnetGrip", [0, 0.83, 2.3]);
      car.stands("driverWindowMouth", [-0.87, 1.35, 0.2]);
      assert.ok(Math.abs(car.port("acceleratorFace").at[0] + 0.45) < 1e-6);
      car.shifts("rearLeftWindowMouth", { rearLeftWindow: 0.125 }, [0, -0.125, 0]);
      for (const stop of [-432, 432])
        assert.ok(Math.abs(car.follows("frontLeftWheel", "wheel", stop) - stop / 16) < 1e-6);
      car.refuses({ wheel: -433 }, { wheel: 433 }, { rearLeftWindow: 0.126 });
      for (const [name, limit] of [["driverDoor", 62], ["bonnet", 55], ["boot", 70]] as const) {
        car.port(name + "Grip", { [name + "Release"]: 1, [name]: limit });
        car.refuses({ [name + "Release"]: 1, [name]: limit + 1 });
      }
    });
    const fixture = openPartFixture({ car: part });
    try {
      const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("car"));
      const bounds = (name: string) => AutoMovieGeometryModel.restExtent(
        scene.parts.filter(({ id }) => id.endsWith("body-" + name)),
      );
      assert.ok(Math.abs(bounds("firewall").min.z - 0.75) < 1e-6);
      assert.ok(Math.abs(bounds("bumper").max.y - 0.56) < 1e-6);
      const sites = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "car" }, { type: "affordances" },
      ));
      const load = sites.find(({ id }) => id === "load")?.surface;
      assert.ok(load?.type === "patch");
      const edges = load.outline.map(({ x }) => x);
      assert.ok(Math.abs(Math.max(...edges) - Math.min(...edges) - 1.18) < 1e-6);
    } finally {
      fixture.close();
    }
  });

  test("fits the pickup cab and rear jamb to the clear bed behind the partition", () => {
    const pickup = (bedLength: number) => AutoMovieArchetypeCar.part({
      kind: "pickup", wheelbase: 3.2, frontOverhang: 0.9, length: 5.3, bedLength,
      bedWidth: 1.5, bedFloor: 0.75, bedDepth: 0.48, windowHeight: 0.42,
    });
    const fixture = openPartFixture({ short: pickup(1.4), long: pickup(1.6) });
    try {
      // The tailgate starts at -2.8 m and its inside face is 40 mm farther forward.
      for (const [id, end] of [["short", -1.36], ["long", -1.16]] as const) {
        const scene = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
        const { min, max } = AutoMovieGeometryModel.restExtent(
          scene.parts.filter(({ id }) => id.endsWith("body-bedFloor")),
        );
        assertTriple([min.x, max.y, min.z], [-0.75, 0.75, -2.76], "bed behind the gate");
        assertTriple([max.x, min.y, max.z], [0.75, 0.69, end], "front of bed");
        assertTriple(fixture.port(id, "bed").at, [0, 0.75, (end - 2.76) / 2], "load centre");
        assertTriple(fixture.port(id, "tailgateGrip").at, [0, 1.23, -2.8], "bed rail");
        assert.ok(Math.abs(fixture.port(id, "driverWindowMouth").at[1] - 1.65) < 1e-6);
        assert.ok(Math.abs(fixture.port(id, "rearLeftDoorGrip").at[2] - end - 0.18) < 1e-6);
      }
    } finally {
      fixture.close();
    }
  });

  test("builds a single-row pickup body with a custom bumper and no rear doors", () => {
    const own = {
      kind: "own", body: { rear: "bed", rows: 1 }, model: "specimen",
      width: 1.9, wheelbase: 3, frontOverhang: 0.9, length: 5.1,
      bedLength: 2.1, bedWidth: 1.55, bedFloor: 0.8, bedDepth: 0.5,
    } as const;
    const rounded = AutoMovieArchetypeCar.part({
      ...own,
      drawings: {
        "body-bumper": { type: "bevel", width: 1.9, height: 0.25, depth: 0.12, inset: 0.01 },
      },
    });
    const fixture = openPartFixture({
      plain: { part: AutoMovieArchetypeCar.part(own), detail: "high" },
      rounded: { part: rounded, detail: "high" },
    });
    try {
      const bumper = (id: string) => {
        const scene = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
        const part = scene.parts.find(({ id }) => id.endsWith("body-bumper"));
        assert.ok(part);
        return part.geometry;
      };
      assert.notDeepEqual(bumper("rounded"), bumper("plain"));
      assert.deepEqual(fixture.weigh("rounded"), fixture.weigh("plain"));
      assertTriple(fixture.port("rounded", "bed").at, [0, 0.8, -1.61], "single-row bed");
      const sites = fixture.sites("rounded");
      assert.ok(sites.includes("driverDoorGrip") && sites.includes("tailgateGrip"));
      assert.ok(!sites.includes("rearLeftDoorGrip") && !sites.includes("rearSeat"));
    } finally {
      fixture.close();
    }
  });

  test("sits the sliding van door on the cargo floor and opens it across its width", () =>
    readPart(AutoMovieArchetypeCar.part({
      kind: "van", sideDoorWidth: 1.1, sideDoorHeight: 1.4, cargoFloor: 0.61,
      width: 2, wheelbase: 3.2, doorAxle: 0.6, frontDoor: 1.2,
    }), (car) => {
      car.stands("slidingAperture", [-1, 0.61, -0.75]);
      car.stands("slidingDoorGrip", [-1, 1.31, -0.35]);
      car.shifts("slidingDoorGrip", { slidingDoorRelease: 1, slidingDoor: 1.1 }, [-0.055, 0, -1.1]);
      car.refuses({ slidingDoorRelease: 1, slidingDoor: 1.101 });
    }));

  test("builds seats whose backs do not recline without a reclining hinge", (): void => {
    readPart(AutoMovieArchetypeCar.part({ kind: "sedan", model: "corolla", recline: 0 }), (car) => {
      assert.ok(car.sites().includes("driverSeat"));
      car.omits("driverSeatBack");
    });
  });

  test("builds what its author states over the common build", (): void => {
    const fixture = openPartFixture({
      custom: AutoMovieArchetypeCar.part({
        kind: "sedan",
        model: "corolla",
        build: { door: { ...AutoMovieArchetypeCar.BUILD.door, panel: 0.07 } },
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
      painted: AutoMovieArchetypeCar.part({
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
      electric: AutoMovieArchetypeCar.part({ kind: "sedan", model: "corolla", engine: false }),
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
      AutoMovieArchetypeCar.part({ kind: "sedan", model: "corolla", seatHeight: 0.2, seatAft: 0, pedalPlane: -1 }),
      /seatAft|pedalPlane|positive|range/i,
    );
  });
});

for (const model of ["corolla", "camry"] as const)
  test(`bumper follows the shell width with the bonnet raised (${model})`, (): void => {
    const part = AutoMovieArchetypeCar.part({ kind: "sedan", model });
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

  test("the horn presses along the column while the rim turns around it", () => {
    readPart(AutoMovieArchetypeCar.part({ cockpit: automatic, steeringAngle: 30, hornPress: 0.006 }), (car) => {
      car.shifts("hornFace", { wheel: 90 }, [0, 0, 0]);
      car.shifts("hornFace", { wheel: 90, hornPad: 0.006 }, [0, -0.003, 0.003 * Math.sqrt(3)]);
      car.refuses({ hornPad: 0.007 });
    });
  });

  test("a wheel fits between the liner and the front door or reports each violated clearance", () => {
    const { compiler, close } = openPartFixture({});
    try {
      const read = (frontWheelhouse: number, wheelClearance: number) => {
        const part = AutoMovieArchetypeCar.part({
          frontWheelhouse, wheelClearance, wheelDiameter: 0.6, tyreWidth: 0.2, wheelInset: 0.02,
          doorAxle: 0.5, frontOverhang: 0.9,
        });
        requireArchetypeFixture(compiler.parts.replace([AutoMovieArchetypePart.model("car", AutoMovieArchetypePart.use(part))]));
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

  test("each wheel moves independently between its stated droop and bump limits", () => {
    readPart(AutoMovieArchetypeCar.part({ droopTravel: 0.065, bumpTravel: 0.085 }), (car) => {
      const wheels = ["frontLeft", "frontRight", "rearLeft", "rearRight"];
      for (const wheel of wheels) {
        const slide = wheel + "Suspension";
        const mark = wheel + "SpinMark";
        car.shifts(mark, { [slide]: -0.065 }, [0, -0.065, 0]);
        car.shifts(mark, { [slide]: 0.085 }, [0, 0.085, 0]);
        car.refuses({ [slide]: -0.066 }, { [slide]: 0.086 });
        for (const other of wheels)
          if (other !== wheel) car.shifts(other + "SpinMark", { [slide]: -0.065 }, [0, 0, 0]);
      }
    });
  });

  test("the cut follows the rear wheel lip and keeps the leading jamb in place", () => {
    const car = (rearDoorCut: NonNullable<AutoMovieArchetypeCar.IPartParams["rearDoorCut"]>) => AutoMovieArchetypeCar.part({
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
    const part = AutoMovieArchetypeCar.part({ cockpit: manual, latchPull: 0.03 });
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

  test("moves the console fittings with the seat and turns the grip about its own pivot", () => {
    const part = AutoMovieArchetypeCar.part({
      cockpit: manual, wheelbase: 2.7, doorAxle: 0.58, frontDoor: 1.15,
      pillarSeat: 0.21, floorHeight: 0.32, parkingSwing: 45,
      build: {
        console: { ...AutoMovieArchetypeCar.BUILD.console, ahead: 0.2, height: 0.28 },
        parking: {
          ...AutoMovieArchetypeCar.BUILD.parking, behind: 0.12, ahead: 0.08, rise: 0.15, sleeveStart: 0.6,
        },
      },
    });
    readPart(part, (car) => {
      // The top stands at 600 mm, 30 mm ahead of the axle midpoint.
      car.stands("gearKnob", [0, 0.785, 0.18], [0, 1, 0]);
      for (const parkingBrake of [0, 30, 45]) {
        const angle = Math.atan2(3, 4) + parkingBrake * Math.PI / 180;
        const up = Math.sin(angle);
        const forward = Math.cos(angle);
        const grip = car.port("parkingBrakeGrip", { parkingBrake });
        assertTriple(grip.at, [0.05, 0.6 + up * 0.2, -0.09 + forward * 0.2], "sleeve midpoint");
        assertTriple(grip.along, [0, up, forward], "along the sleeve");
        assertTriple(grip.out, [0, forward, -up], "toward the palm");
      }
    });
  });

  test("the selector turns either way while the raised lever locks both rear wheels", () => {
    readPart(AutoMovieArchetypeCar.part({ cockpit: manual, gearSwing: 30, parkingSwing: 45 }), (car) => {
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
      readPart(AutoMovieArchetypeCar.part({ cockpit: { ...automatic, start }, buttonPress: 0.006 }), (car) => {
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
    readPart(AutoMovieArchetypeCar.part(), (car) => {
      car.omits("driverInteriorDoorLatch", "gearSelector", "parkingBrake", "parkingBrakeSet");
    });
  });
});
