import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCarriage } from "./AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot } from "./AutoMovieArchetypeChariot";
import { AutoMovieArchetypeHorseCart } from "./AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber } from "./AutoMovieArchetypeLimber";
import { AutoMovieArchetypeRickshaw } from "./AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeShoppingTrolley } from "./AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWagon } from "./AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelbarrow } from "./AutoMovieArchetypeWheelbarrow";

test("stands every named cart family on the ground with its published mass and contacts", (): void => {
  const fixture: IPartFixture = openPartFixture({
    trolley: AutoMovieArchetypeShoppingTrolley.part(),
    wheelbarrow: AutoMovieArchetypeWheelbarrow.part(),
    cart: AutoMovieArchetypeHorseCart.part(),
    rickshaw: AutoMovieArchetypeRickshaw.part(),
    chariot: AutoMovieArchetypeChariot.part(),
    limber: AutoMovieArchetypeLimber.part(),
    wagon: AutoMovieArchetypeWagon.part(),
    carriage: AutoMovieArchetypeCarriage.part(),
  });
  try {
    for (const [id, expectedSites] of [
      ["trolley", ["grip", "leftGrip", "load", "rightGrip"]],
      ["wheelbarrow", ["leftGrip", "load", "rightGrip"]],
      ["cart", ["coupling", "footboard", "leftLineGrip", "leftTrace", "rightLineGrip", "rightTrace", "seat"]],
      ["rickshaw", ["coupling", "footboard", "leftGrip", "rightGrip", "seat"]],
      ["chariot", ["coupling", "edge", "inside"]],
      ["limber", ["coupling", "load", "pintle", "seat"]],
      ["wagon", ["coupling", "inside"]],
      ["carriage", ["box", "coupling", "leftAperture", "leftLineGrip", "rightAperture", "rightLineGrip", "seat"]],
    ] as const) {
      const { min } = fixture.extent(id);
      assert.ok(Math.abs(min.y) <= 1e-5, `${id} rests at y=${min.y}`);
      assert.ok(fixture.weigh(id).mass > 0, `${id} has positive mass`);
      assert.deepEqual([...fixture.sites(id)].sort(), [...expectedSites].sort(), id);
    }
    // Multi-use cart, Edo 90360001, Carter 122 and Miner & Stevens, in metres.
    for (const [id, left, right, radius, axle] of [
      ["cart", "leftSpin", "rightSpin", 0.5461, 0],
      ["rickshaw", "leftSpin", "rightSpin", 0.535, 0],
      ["chariot", "leftSpin", "rightSpin", 0.46, 0],
      ["carriage", "rearLeftSpin", "rearRightSpin", 0.635, 0],
      ["carriage", "frontLeftSpin", "frontRightSpin", 0.5334, 2.667],
    ] as const) {
      const mark = left + "Mark";
      const other = right + "Mark";
      const [x, y, z] = fixture.port(id, mark).at;
      assertNear(y, radius, id);
      assertNear(z, axle + radius, id);
      assertNear(fixture.port(id, other).at[0], -x, right);
      for (const [angle, height] of [[90, 0], [-90, 2 * radius]] as const) {
        const state = { [left]: angle };
        const turned = fixture.port(id, mark, state).at;
        assertNear(turned[0], x, left);
        assertNear(turned[1], height, left);
        assertNear(turned[2], axle, left);
        assert.deepEqual(fixture.port(id, other, state), fixture.port(id, other));
      }
    }
  } finally {
    fixture.close();
  }
});

test("omits rear swivel joints on a shopping trolley when rearCastors is fixed", (): void => {
  readPart(AutoMovieArchetypeCart.part({ kind: "trolley", rearCastors: "swivel" }), (trolley) => {
    trolley.port("base", { frontLeftSwivel: 45, rearLeftSwivel: 45, rearRightSwivel: -30 });
  });
  readPart(AutoMovieArchetypeCart.part({ kind: "trolley", rearCastors: "fixed" }), (trolley) => {
    trolley.port("base", { frontLeftSwivel: 45, frontRightSwivel: -45 });
    trolley.omits("rearLeftSwivel", "rearRightSwivel");
  });
});

test("spins the wheelbarrow's single wheel endlessly and keeps its grips", (): void =>
  readPart(AutoMovieArchetypeCart.part({ kind: "wheelbarrow" }), (barrow) => {
    const start = barrow.port("wheelSpinMark").at;
    const turned = barrow.port("wheelSpinMark", { wheelSpin: 360 }).at;
    assert.ok(
      Math.hypot(turned[0] - start[0], turned[1] - start[1], turned[2] - start[2]) <= 1e-6,
      "a full turn returns the wheel mark",
    );
    assert.ok(barrow.port("leftGrip").at[0] > 0);
    assert.ok(barrow.port("rightGrip").at[0] < 0);
  }));

test("turns a wagon's front axle and pitches its pole, and opens a limber chest and carriage doors", (): void => {
  readPart(AutoMovieArchetypeCart.part({ kind: "wagon" }), (wagon) => {
    const start = wagon.port("coupling").at;
    const steered = wagon.port("coupling", { frontAxle: 10 }).at;
    assert.ok(steered[0] > start[0] + 0.1, "left steer swings the pole toward +X");
    wagon.refuses({ frontAxle: 15 });
    const pitched = wagon.port("coupling", { drawbarPitch: 10 }).at;
    assert.ok(Math.abs(pitched[1] - start[1]) > 0.05, "pitching moves the pole tip vertically");

    const wheelCenter = (spin: string, steer: number): readonly [number, number, number] => {
      const a = wagon.port(`${spin}Mark`, { frontAxle: steer }).at;
      const b = wagon.port(`${spin}Mark`, { frontAxle: steer, [spin]: 180 }).at;
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    };
    const rearL0 = wheelCenter("rearLeftSpin", 0);
    const rearR0 = wheelCenter("rearRightSpin", 0);
    const rearL10 = wheelCenter("rearLeftSpin", 10);
    const rearR10 = wheelCenter("rearRightSpin", 10);
    for (let axis = 0; axis < 3; axis += 1) {
      assert.ok(Math.abs(rearL10[axis]! - rearL0[axis]!) <= 1e-6, `rear left axis ${axis} stays fixed`);
      assert.ok(Math.abs(rearR10[axis]! - rearR0[axis]!) <= 1e-6, `rear right axis ${axis} stays fixed`);
    }
    const frontL0 = wheelCenter("frontLeftSpin", 0);
    const frontR0 = wheelCenter("frontRightSpin", 0);
    const frontL10 = wheelCenter("frontLeftSpin", 10);
    const frontR10 = wheelCenter("frontRightSpin", 10);
    assert.ok(frontL0[2] > 0 && Math.abs(frontL0[2] - frontR0[2]) <= 1e-6, "front axle sits ahead of rear");
    const pivotZ = (frontL0[2] + frontR0[2]) / 2;
    assert.ok(Math.abs((frontL10[0] + frontR10[0]) / 2) <= 1e-6, "steered front midpoint X stays centered");
    assert.ok(Math.abs((frontL10[2] + frontR10[2]) / 2 - pivotZ) <= 1e-6, "steered front midpoint Z stays on wheelbase");
    const rad = (10 * Math.PI) / 180;
    const halfTrack = frontL0[0];
    assert.ok(Math.abs(frontL10[0] - halfTrack * Math.cos(rad)) <= 1e-5, "front left X rotates by steer");
    assert.ok(Math.abs(frontL10[2] - (pivotZ - halfTrack * Math.sin(rad))) <= 1e-5, "front left Z rotates by steer");
    assert.ok(Math.abs(frontR10[0] + halfTrack * Math.cos(rad)) <= 1e-5, "front right X rotates by steer");
    assert.ok(Math.abs(frontR10[2] - (pivotZ + halfTrack * Math.sin(rad))) <= 1e-5, "front right Z rotates by steer");
  });
  readPart(AutoMovieArchetypeCart.part({ kind: "limber" }), (limber) => {
    limber.port("base", { chest: 45, leftSpin: 90, rightSpin: 90 });
    limber.refuses({ chest: -1 });
  });
  readPart(AutoMovieArchetypeCart.part({ kind: "carriage" }), (carriage) => {
    carriage.port("base", { leftDoor: 60, rightDoor: 60, frontAxle: 10 });
    carriage.refuses({ leftDoor: -1 }, { rightDoor: -1 });
  });
});

test("folds a rickshaw's hood when ordered and builds an own handcart and wagonette", (): void => {
  readPart(
    AutoMovieArchetypeCart.part({ kind: "rickshaw", hood: { radius: 0.55, height: 0.25, cover: 110 } }),
    (rickshaw) => {
      assert.ok(Math.abs(rickshaw.follows("hoodFold", "hood", 60) - 30) <= 1e-6);
      // The rear-facing hood folds from 110 to 50 degrees, with a 534 mm inner radius.
      const radians = Math.PI / 180;
      rickshaw.shifts("hoodEdge", { hood: 60 }, [
        0,
        0.534 * (Math.sin(50 * radians) - Math.sin(110 * radians)),
        0.534 * (Math.cos(110 * radians) - Math.cos(50 * radians)),
      ]);
      rickshaw.refuses({ hood: -1 });
    },
  );
  readPart(
    AutoMovieArchetypeCart.part({
      kind: "own",
      carrier: { axles: 1, body: "bed", draught: "hands" },
      mass: 40,
      wheelDiameter: 0.7,
      track: 1.1,
      length: 1.2,
      width: 0.7,
      bedDepth: 0.25,
      gripHeight: 0.9,
      gripLength: 0.3,
      shaftSpacing: 0.55,
      shaftLength: 0.9,
    }),
    (handcart) => {
      assert.deepEqual(handcart.sites(), ["coupling", "inside", "leftGrip", "rightGrip"]);
      assert.ok(Math.abs(handcart.port("leftGrip").at[0] - 0.275) <= 1e-6);
      assert.ok(Math.abs(handcart.port("leftGrip").at[1] - 0.9) <= 1e-6);
      assert.ok(Math.abs(handcart.weigh().mass - 40) <= 1e-5);
    },
  );
  refusePart(
    AutoMovieArchetypeCart.part({
      kind: "own",
      carrier: { axles: 1, body: "bed", draught: "hands" },
      mass: 40,
      wheelDiameter: 0.7,
      track: 1.1,
      length: 1.2,
      bedDepth: 0.25,
      gripHeight: 0.9,
      gripLength: 0.3,
      shaftSpacing: 0.55,
      shaftLength: 0.9,
    }),
    /width|missing|required/i,
  );
});

test("preserves physical mass, extent and contacts across low and high detail on a cart", (): void => {
  const part = AutoMovieArchetypeCart.part({
    kind: "wagon",
    drawings: {
      "body-bolsterFront": { type: "bevel", width: 1, height: 0.1, depth: 0.1, inset: 0.01 },
    },
  });
  const read = (detail: "low" | "high") => {
    let result: unknown;
    readPart(AutoMovieArchetypePart.use(part, { detail }), (wagon) => {
      result = [wagon.weigh(), wagon.port("coupling"), wagon.port("inside"), wagon.sites()];
    });
    return result;
  };
  assert.deepEqual(read("high"), read("low"));
});

test("compiles every catalogue chariot model without an animal and draws richer high detail", (): void => {
  for (const model of AutoMovieArchetypeChariot.CHOICES.model) {
    readPart(AutoMovieArchetypeChariot.part({ model }), (chariot) => {
      assert.ok(chariot.weigh().mass > 0, `${model}: positive mass`);
      assert.ok(chariot.sites().includes("coupling"), `${model}: coupling site`);
    });
  }
  assertPartDetail(AutoMovieArchetypeChariot.part(), { label: "chariot-default" });
});
