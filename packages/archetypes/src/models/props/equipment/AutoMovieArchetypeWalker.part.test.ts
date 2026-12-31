import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertHeldFrom } from "../../../internal/test/equipment-parts/assertHeldFrom";
import { assertPlantedOnGround } from "../../../internal/test/equipment-parts/assertPlantedOnGround";
import { prepareMobilityAid } from "../../../internal/test/equipment-parts/prepareMobilityAid";
import { readTreads } from "../../../internal/test/equipment-parts/readTreads";
import { nameInput } from "../../../internal/test/part-changes/nameInput";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeWalker } from "./AutoMovieArchetypeWalker";

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

// A side is 291.3 mm from the middle, and its rear foot of 20.25 mm reaches past the tube of 27 mm
// to the outside and behind it. The wheels end 228.6 mm before the middle.
test.each([
  ["adult", 7.5, 35.5],
  ["junior", 7, 28.625],
] as const)("stands the %s walking frame on its feet and wheels", (model, pounds, inches) =>
  assertObjectPart(AutoMovieArchetypeWalker.part({ model }), {
    kg: pounds * 0.45359237,
    size: [2 * (0.2913 + 0.02025), inches * 0.0254, 0.2286 + 0.2151 + 0.02025],
    tolerance: 6e-4,
    after: { leftFold: { leftRelease: 1 }, rightFold: { rightRelease: 1 } },
    bare: ["leftWheelSpin", "rightWheelSpin"],
  }));

test.each(["adult", "junior"] as const)("draws the handle heights of the %s walking frame", (model) =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeWalker.part({ ...drawn, model }), {
    height: { band: AutoMovieArchetypeWalker.HANDLE_HEIGHTS[model], read: ({ site }) => site("leftGrip")[1] + 0.0135 },
  }));

test("folds each side of the walking frame apart and only while its button is pressed", () =>
  readObjects({ frame: AutoMovieArchetypeWalker.part({ height: 0.9 }) }, ({ compiler, site }) => {
    // The front legs stand 165.1 mm ahead, and a side is 380.2 mm long.
    const [x, y, ahead, half] = [0.2913, 0.8865, 0.1651, 0.1901];
    const middle = ahead - half;
    assertTriple(site("frame", "leftGrip").at, [x, y, middle], "left grip open");
    assertTriple(site("frame", "rightGrip").at, [-x, y, middle], "right grip open");
    const other = { rightRelease: 1 };
    assertHeldFrom({ compiler }, "frame", [{}, other], { leftRelease: 1 }, { leftFold: 10 });
    assertHeldFrom({ compiler }, "frame", [{}, { leftRelease: 1 }], other, { rightFold: 10 });
    const left = { leftRelease: 1, leftFold: 85 };
    const inLeft = [x - half * sine(85), y, ahead - half * cosine(85)] as const;
    assertTriple(site("frame", "leftGrip", left).at, inLeft, "left grip folded");
    assertTriple(site("frame", "rightGrip", left).at, [-x, y, middle], "right grip stays");
    const right = { rightRelease: 1, rightFold: 70 };
    const foot = [-x + 2 * half * sine(70), 0, ahead - 2 * half * cosine(70)] as const;
    assertTriple(site("frame", "rightFoot", right).at, foot, "right foot folded");
    assertTriple(site("frame", "leftFoot", right).at, [x, 0, ahead - 2 * half], "left foot stays");
  }));

test("rolls the walking frame on its front wheels and plants it on the ground", () => {
  const treads = readTreads(AutoMovieArchetypeWalker.part());
  assert.equal(treads.length, 2);
  for (const { material, radius, width } of treads) {
    assert.equal(material, "plastic");
    assert.ok(Math.abs(radius - 0.0635) <= 1e-9 && Math.abs(width - 0.024) <= 1e-9);
  }
  assertPlantedOnGround(AutoMovieArchetypeWalker.part());
});

test("weighs both walkers of the reference sizes by their matter", () =>
  readObjects(
    {
      frame: AutoMovieArchetypeWalker.part({ depth: 0.4572 }),
      rollator: AutoMovieArchetypeWalker.part({ variant: "rollator", depth: 0.68 }),
    },
    ({ weigh }) => {
      for (const [id, kg] of [["frame", 3.402], ["rollator", 7]] as const) {
        const { mass } = weigh(id);
        assert.ok(Math.abs(mass - kg) <= 0.03 * kg, `${id}: ${mass} kg`);
      }
    },
  ));

// The wheels stand 600 mm across and end 340 mm before the middle, and the grips 420 mm behind it.
test("stands the rollator on its wheels and moves it to every limit", () =>
  assertObjectPart(AutoMovieArchetypeWalker.part({ variant: "rollator" }), {
    kg: 7,
    size: [0.6, 0.9, 0.76],
    tolerance: 1e-3,
    bare: ["front", "rear"]
      .flatMap((end) => ["Left", "Right"].map((side) => `${end}${side}WheelSpin`))
      .concat("frontLeftSwivel", "frontRightSwivel"),
  }));

test("swivels, brakes and folds the rollator, each apart from the others", () =>
  readObjects({ rollator: AutoMovieArchetypeWalker.part({ variant: "rollator" }) }, ({ compiler, port, site }) => {
    const [pinX, ahead] = [0.2825, 0.24];
    const wheel = (values = {}) => port("rollator", "joint:frontLeftWheelSpin", values);
    assertTriple(wheel().at, [pinX, 0.1, ahead], "front wheel");
    // The axle trails 30 mm behind the upright pin.
    const turned = wheel({ frontLeftSwivel: 90 });
    assertTriple(turned.at, [pinX - 0.03, 0.1, ahead + 0.03], "front wheel turned");
    assertTriple(turned.out, [0, 0, -1], "its axle turns with it");
    assertTriple(wheel({ frontRightSwivel: 90 }).at, [pinX, 0.1, ahead], "the other one stays");

    const free = { leftBrakeLever: 4, rightBrakeLever: 10 };
    assertHeldFrom({ compiler }, "rollator", [{ leftBrakeLever: 6 }], free, {
      rearLeftWheelSpin: 30,
    });

    // The seat of 220 mm turns about the middle of its rear edge, half its 12.5 mm under its top.
    const [hinge, back] = [0.56 + 0.0125 + 0.00625, -0.24 + 0.025];
    const seat = site("rollator", "seat", { seatFold: 80 });
    assertTriple(
      seat.at,
      [
        0,
        hinge + 0.11 * sine(80) + 0.00625 * cosine(80),
        back + 0.11 * cosine(80) - 0.00625 * sine(80),
      ],
      "seat folded up",
    );
    assertTriple(site("rollator", "leftGrip", { seatFold: 80 }).at, [0.25, 0.88375, -0.355], "grip");
  }));

test("rolls the rollator on four wheels of its own", () => {
  const treads = readTreads(AutoMovieArchetypeWalker.part({ variant: "rollator" }));
  assert.deepEqual(treads.map(({ material }) => material), Array(4).fill("rubber"));
  for (const { radius, width } of treads)
    assert.ok(Math.abs(radius - 0.1) <= 1e-9 && Math.abs(width - 0.035) <= 1e-9);
});

test("sets the walking frame grip, axle and fold limits from the specimen", () => {
  const sizes = {
    height: 0.84, width: 0.56, depth: 0.48, diameter: 0.024, wheelDiameter: 0.14, wheelWidth: 0.022,
    build: { grip: 1.25, fold: { left: 78, right: 67 } },
  };
  const colors = { frame: "#2a3040", wheels: "#2e2211", grips: "#232323" };
  const { reader, model } = prepareMobilityAid(
    AutoMovieArchetypeWalker.create({ sizes: "specimen", ...sizes, mass: 3.8, colors }), 3.8, colors,
    {
      frame: ["front", "legFrontLeft", "legFrontRight", "legBackLeft", "legBackRight"],
      wheels: ["legFrontLeftWheel", "legFrontRightWheel"],
      grips: ["leftGrip", "rightGrip"],
    },
  );
  const grip = stationerySite(model, "leftGrip");
  assertNear(grip.aperture!, 0.03, "grip diameter");
  assertNear(grip.length!, 0.398, "side length");
  assert.deepEqual(reader.joints.find(({ id }) => id === "leftFold")?.axes[0]?.range, [0, 78]);
  assert.deepEqual(reader.joints.find(({ id }) => id === "rightFold")?.axes[0]?.range, [0, 67]);
  const frame = AutoMovieArchetypeWalker.part({ ...sizes, kg: 3.8 });
  readObjects({
    frame,
    thin: AutoMovieArchetypeWalker.part({ ...sizes, tubeWall: 0.0015 }),
    thick: AutoMovieArchetypeWalker.part({ ...sizes, tubeWall: 0.003 }),
  }, ({ site, port, weigh }) => {
    assertTriple(site("frame", "leftGrip").at, [0.268, 0.825, -0.029], "palm");
    assertTriple(port("frame", "joint:leftWheelSpin").at, [0.245, 0.07, 0.17], "axle");
    assertTriple(site("frame", "rightFoot").at, [-0.268, 0, -0.228], "rear foot");
    assertNear(weigh("frame").mass, 3.8, "weighed frame");
    assert.ok(weigh("thin").mass < weigh("thick").mass);
  });
  readPart(frame, (reader) => reader.refuses({ leftFold: 79 }, { rightFold: 68 }));
});

test("sizes the rollator seat, brakes, wheels and grips together on an authored frame", () => {
  const sizes = {
    variant: "rollator", height: 0.94, width: 0.64, depth: 0.72, diameter: 0.026,
    wheelDiameter: 0.18, wheelWidth: 0.04, seatHeight: 0.54, seatDepth: 0.24,
    gripLength: 0.14, brakeTravel: 12, seatFoldTravel: 75,
    build: { grip: 1.4, lever: { drop: 2.1, reach: 0.85, stop: 0.4 } },
  } as const;
  const colors = {
    frame: "#525354", crowns: "#232421", grips: "#2a3a1b", levers: "#9a1617",
    seat: "#353537", tyres: "#191919", rims: "#888889",
  };
  const wheels = ["frontLeftWheel", "rearLeftWheel", "frontRightWheel", "rearRightWheel"];
  const { model, reader } = prepareMobilityAid(AutoMovieArchetypeWalker.create({ ...sizes, mass: 8, colors }), 8, colors, {
    frame: [
      "frontBar", "rearBar", ...wheels.map((id) => `${id}Axle`),
      ...["Left", "Right"].flatMap((side) =>
        ["post", "fork", "yoke", "arm", "rail", "handle", "bracket"].map((name) => name + side)),
    ],
    crowns: ["crownLeft", "crownRight"],
    grips: ["leftGrip", "rightGrip"],
    levers: ["leverLeft", "leverRight"],
    seat: ["seat"],
    tyres: wheels,
    rims: wheels.map((id) => `${id}Rim`),
  });
  const left = stationerySite(model, "leftGrip");
  assertNear(left.aperture!, 0.0364, "grip diameter");
  assertNear(left.length!, 0.14, "grip length");
  assertNear(stationerySite(model, "seat").depth!, 0.24, "seat depth");
  assertNear(stationerySite(model, "seat").frame.translation.y, 0.566, "seat top");
  assert.deepEqual(reader.joints.find(({ id }) => id === "seatFold")?.axes[0]?.range, [0, 75]);
  assert.deepEqual(reader.joints.find(({ id }) => id === "leftBrakeLever")?.axes[0]?.range, [0, 12]);
  const part = AutoMovieArchetypeWalker.part({ ...sizes, kg: 8 });
  const treads = readTreads(part);
  assert.equal(treads.length, 4);
  for (const tread of treads) {
    assertNear(tread.radius, 0.09, "tyre radius");
    assertNear(tread.width, 0.04, "tyre width");
  }
  readObjects({ part }, ({ site, port, weigh, compiler }) => {
    assertNear(weigh("part").mass, 8, "weighed rollator");
    assertTriple(site("part", "leftGrip").at, [0.2644, 0.9218, -0.392], "palm");
    assertTriple(site("part", "seat").at, [0, 0.566, -0.124], "seat top");
    assertTriple(port("part", "joint:frontRightWheelSpin").at, [-0.3, 0.09, 0.27], "axle");
    assertHeldFrom({ compiler }, "part", [{ leftBrakeLever: 5 }], { leftBrakeLever: 4 }, {
      rearLeftWheelSpin: 20,
    });
    const brakes = requireArchetypeFixture(compiler.parts.prepare("part", {
      ports: [],
      controls: ["leftBrakeLever", "rightBrakeLever", "rearLeftWheelSpin", "rearRightWheelSpin"],
    }));
    try {
      for (const [lever, wheel, other] of [
        ["leftBrakeLever", "rearLeftWheelSpin", "rearRightWheelSpin"],
        ["rightBrakeLever", "rearRightWheelSpin", "rearLeftWheelSpin"],
      ] as const) {
        const from = { [lever]: 5, [wheel]: 25, [other]: 10 };
        const turn = requireArchetypeFixture(brakes.pose({ [lever]: 12, [other]: 30 }, from));
        assert.equal(turn.values[wheel], 25);
        assert.equal(turn.values[other], 30);
        const released = requireArchetypeFixture(brakes.pose({ [lever]: 4, [wheel]: 35 }, from));
        assert.equal(released.values[wheel], 35);
      }
    } finally {
      brakes.close();
    }
  });
  readPart(part, (reader) => reader.refuses({ seatFold: 76 }, { leftBrakeLever: 13 }));
});

test("binds a rollator lever limit and its brake to one parent dimension", () => {
  const mounted = nameInput((brakeTravel) => AutoMovieArchetypeWalker.part({ variant: "rollator", brakeTravel }), "degrees", 16);
  readPart(mounted, (reader) => {
    reader.refuses({ leftBrakeLever: 16.1 });
    reader.locks({ leftBrakeLever: 8 }, { leftBrakeLever: 8, rearLeftWheelSpin: 15 });
    reader.locks({ leftBrakeLever: 9 }, { leftBrakeLever: 9, rearLeftWheelSpin: 15 });
    reader.port("base", { leftBrakeLever: 7, rearLeftWheelSpin: 15 });
    for (const [lever, wheel, other] of [
      ["leftBrakeLever", "rearLeftWheelSpin", "rearRightWheelSpin"],
      ["rightBrakeLever", "rearRightWheelSpin", "rearLeftWheelSpin"],
    ] as const)
      for (const angle of [8, 16]) {
        const held = { [lever]: angle, [wheel]: 25 };
        reader.locks(held, { ...held, [wheel]: 30 });
        reader.port("base", { ...held, [other]: 30 });
      }
  });
});
