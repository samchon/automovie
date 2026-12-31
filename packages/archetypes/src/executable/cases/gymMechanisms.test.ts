import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeExerciseBike } from "../../templates/gym/AutoMovieArchetypeExerciseBike";
import { AutoMovieArchetypeRowingMachine } from "../../templates/gym/AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeSled } from "../../templates/gym/AutoMovieArchetypeSled";
import { AutoMovieArchetypeStillRings } from "../../templates/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeTightrope } from "../../templates/gym/AutoMovieArchetypeTightrope";
import { AutoMovieArchetypeTrampoline } from "../../templates/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeBicycle } from "../../templates/vehicles/AutoMovieArchetypeBicycle";
import { BICYCLE_INPUTS } from "./internal/BICYCLE_INPUTS";
import { GYM_INPUTS } from "./internal/GYM_INPUTS";

test("both pedal plates remain level as the crank turns through the four quadrants", () => {
  const { lean: _lean, ...bicycleRest } = BICYCLE_INPUTS;
  const fixture = openPartFixture({
    exerciseBike: AutoMovieArchetypeExerciseBike.part(GYM_INPUTS.bike),
    bicycle: AutoMovieArchetypeBicycle.part(bicycleRest),
  });
  try {
    for (const [key, centre, radius] of [
      ["exerciseBike", 0.3, 0.17],
      ["bicycle", 0.275, 0.1725],
    ] as const) {
      for (const [angle, sign] of [
        [0, 1],
        [90, 0],
        [180, -1],
        [270, 0],
        [360, 1],
      ] as const) {
        const left = fixture.port(key, "leftPedal", { crank: angle });
        const right = fixture.port(key, "rightPedal", { crank: angle });
        assertNear(left.at[1], centre + sign * radius, `${key} leftPedal at ${angle}`);
        assertNear(right.at[1], centre - sign * radius, `${key} rightPedal at ${angle}`);
        assertNear(left.out[1], 1, `${key} leftPedal level at ${angle}`);
        assertNear(right.out[1], 1, `${key} rightPedal level at ${angle}`);
      }
    }
  } finally {
    fixture.close();
  }
});

test("seat and handle travel independently while both stretchers stay fixed", () => {
  const fixture = openPartFixture({
    rower: AutoMovieArchetypeRowingMachine.part({ ...GYM_INPUTS.rower, legs: "standard" }),
  });
  try {
    const seatRest = fixture.port("rower", "seat").at;
    const handleRest = fixture.port("rower", "handle").at;
    const leftGripRest = fixture.port("rower", "leftGrip").at;
    const rightGripRest = fixture.port("rower", "rightGrip").at;
    const leftFootRest = fixture.port("rower", "leftFoot").at;
    const rightFootRest = fixture.port("rower", "rightFoot").at;
    for (const [seat, handle] of [
      [0.8, 0],
      [0, 1.1],
      [0.8, 1.1],
    ] as const) {
      const state = { seatTravel: seat, handleTravel: handle };
      assertNear(seatRest[2] - fixture.port("rower", "seat", state).at[2], seat, "seat travel");
      assertNear(handleRest[2] - fixture.port("rower", "handle", state).at[2], handle, "handle travel");
      assertNear(leftGripRest[2] - fixture.port("rower", "leftGrip", state).at[2], handle, "leftGrip travel");
      assertNear(rightGripRest[2] - fixture.port("rower", "rightGrip", state).at[2], handle, "rightGrip travel");
      assertTriple(fixture.port("rower", "leftFoot", state).at, leftFootRest, "leftFoot fixed");
      assertTriple(fixture.port("rower", "rightFoot", state).at, rightFootRest, "rightFoot fixed");
    }
  } finally {
    fixture.close();
  }
});

test("the left suspension swings without carrying the other ring or the beam", () => {
  const fixture = openPartFixture({
    rings: AutoMovieArchetypeStillRings.part({
      massKg: GYM_INPUTS.rings.mass,
      ringKg: GYM_INPUTS.rings.ringMass,
      strapKg: GYM_INPUTS.rings.strapMass,
      cableKg: GYM_INPUTS.rings.cableMass,
      innerHeight: 2.9,
      diameter: 0.028,
      suspension: 3,
      spacing: 0.5,
    }),
  });
  try {
    assertNear(fixture.weigh("rings").mass, 147, "rings mass");
    const leftRest = fixture.port("rings", "leftGrip").at;
    const rightRest = fixture.port("rings", "rightGrip").at;
    assertNear(leftRest[1], 2.886, "leftGrip y");
    assertNear(leftRest[0], 0.25, "leftGrip x");
    assertNear(rightRest[0], -0.25, "rightGrip x");
    for (const angle of [-30, 30]) {
      assertTriple(fixture.port("rings", "rightGrip", { leftPivot: angle }).at, rightRest, "rightGrip stays");
      const grip = fixture.port("rings", "leftGrip", { leftPivot: angle }).at;
      assertNear(grip[0], 0.25, `x at ${angle}`);
      assertNear(grip[1], 5.9 - (3.014 * Math.sqrt(3)) / 2, `y at ${angle}`);
      assertNear(grip[2], angle > 0 ? -1.507 : 1.507, `z at ${angle}`);
    }
  } finally {
    fixture.close();
  }
});

test("tightrope sag lowers the wire cleanly and trampoline frame includes its rail diameter", () => {
  const { mass: ropeMass, ...ropeRest } = GYM_INPUTS.tightrope;
  const { mass: trampMass, ...trampRest } = GYM_INPUTS.trampoline;
  const fixture = openPartFixture({
    rope: AutoMovieArchetypeTightrope.part({ ...ropeRest, height: 0.4, sag: 0.3, massKg: ropeMass }),
    trampThin: AutoMovieArchetypeTrampoline.part({ ...trampRest, railRadius: 0.025, massKg: trampMass }),
    trampThick: AutoMovieArchetypeTrampoline.part({ ...trampRest, railRadius: 0.035, massKg: trampMass }),
    trampSprings: AutoMovieArchetypeTrampoline.part({
      ...trampRest,
      massKg: trampMass,
      springs: { side: 5, end: 3 },
    }),
    slice: AutoMovieArchetypeSled.part({ ...GYM_INPUTS.sled, model: "Slice" }),
    echoDog: AutoMovieArchetypeSled.part({ ...GYM_INPUTS.sled, model: "Echo Dog" }),
  });
  try {
    const restBar = fixture.port("rope", "bar").at[1];
    assertNear(restBar, 0.4, "wire rest height");
    assertNear(fixture.port("rope", "bar", { wireSag: 0.3 }).at[1], 0.1, "wire sagged 0.3 m");
    assert.throws(() => fixture.port("rope", "bar", { wireSag: 0.35 }), "wireSag past limit");

    for (const key of ["trampThin", "trampThick"] as const) {
      const extent = fixture.extent(key);
      assertNear(extent.max.x - extent.min.x, 2.91, `${key} width`);
      assertNear(extent.max.z - extent.min.z, 5.05, `${key} length`);
      assertNear(fixture.port(key, "top").at[1], 1.155, `${key} bed height`);
    }
    assertNear(fixture.port("trampSprings", "top").at[1], 1.155, "trampoline springs bed height");

    assertNear(fixture.weigh("slice").mass, 65 * AutoMovieArchetypeUnits.POUND, "Slice sled mass");
    assertNear(fixture.weigh("echoDog").mass, 87 * AutoMovieArchetypeUnits.POUND, "Echo Dog sled mass");
  } finally {
    fixture.close();
  }
});
