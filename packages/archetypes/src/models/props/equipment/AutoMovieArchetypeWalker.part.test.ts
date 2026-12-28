import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertHeldFrom } from "../../../internal/test/equipment-parts/assertHeldFrom";
import { assertPlantedOnGround } from "../../../internal/test/equipment-parts/assertPlantedOnGround";
import { readTreads } from "../../../internal/test/equipment-parts/readTreads";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeWalker as Walker } from "./AutoMovieArchetypeWalker";

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

// A side is 291.3 mm from the middle, and its rear foot of 20.25 mm reaches past the tube of 27 mm
// to the outside and behind it. The wheels end 228.6 mm before the middle.
test.each([
  ["adult", 7.5, 35.5],
  ["junior", 7, 28.625],
] as const)("stands the %s walking frame on its feet and wheels", (model, pounds, inches) =>
  assertObjectPart(Walker.part({ model }), {
    kg: pounds * 0.45359237,
    size: [2 * (0.2913 + 0.02025), inches * 0.0254, 0.2286 + 0.2151 + 0.02025],
    tolerance: 6e-4,
    after: { leftFold: { leftRelease: 1 }, rightFold: { rightRelease: 1 } },
    bare: ["leftWheelSpin", "rightWheelSpin"],
  }));

test.each(["adult", "junior"] as const)("draws the handle heights of the %s walking frame", (model) =>
  assertDrawnSizes((drawn) => Walker.part({ ...drawn, model }), {
    height: { band: Walker.HANDLE_HEIGHTS[model], read: ({ site }) => site("leftGrip")[1] + 0.0135 },
  }));

test("folds each side of the walking frame apart and only while its button is pressed", () =>
  readObjects({ frame: Walker.part({ height: 0.9 }) }, ({ compiler, site }) => {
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
  const treads = readTreads(Walker.part());
  assert.equal(treads.length, 2);
  for (const { material, radius, width } of treads) {
    assert.equal(material, "plastic");
    assert.ok(Math.abs(radius - 0.0635) <= 1e-9 && Math.abs(width - 0.024) <= 1e-9);
  }
  assertPlantedOnGround(Walker.part());
});

test("weighs both walkers of the reference sizes by their matter", () =>
  readObjects(
    {
      frame: Walker.part({ depth: 0.4572 }),
      rollator: Walker.part({ variant: "rollator", depth: 0.68 }),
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
  assertObjectPart(Walker.part({ variant: "rollator" }), {
    kg: 7,
    size: [0.6, 0.9, 0.76],
    tolerance: 1e-3,
    bare: ["front", "rear"]
      .flatMap((end) => ["Left", "Right"].map((side) => `${end}${side}WheelSpin`))
      .concat("frontLeftSwivel", "frontRightSwivel"),
  }));

test("swivels, brakes and folds the rollator, each apart from the others", () =>
  readObjects({ rollator: Walker.part({ variant: "rollator" }) }, ({ compiler, port, site }) => {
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
  const treads = readTreads(Walker.part({ variant: "rollator" }));
  assert.deepEqual(treads.map(({ material }) => material), Array(4).fill("rubber"));
  for (const { radius, width } of treads)
    assert.ok(Math.abs(radius - 0.1) <= 1e-9 && Math.abs(width - 0.035) <= 1e-9);
});
