import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCarriage } from "./AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeChariot } from "./AutoMovieArchetypeChariot";
import { AutoMovieArchetypeHorseCart } from "./AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber } from "./AutoMovieArchetypeLimber";
import { AutoMovieArchetypeRickshaw } from "./AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeWagon } from "./AutoMovieArchetypeWagon";

const RADIAN = 180 / Math.PI;

test("drawn chariot pole keeps its length as its end rises to the stated height", () => {
  for (const [poleLength, tongueHeight] of [[2.4, 1.2], [2.4, 1.5], [2.6, 1.5]] as const)
    readPart(
      AutoMovieArchetypeChariot.part({ model: "specimen", wheelDiameter: 0.94, poleLength, tongueHeight }),
      (chariot) => {
        const [x, y, z] = chariot.port("coupling").at;
        assertNear(x, 0, "middle");
        assertNear(y, tongueHeight, "end of the pole");
        assertNear(Math.hypot(y - 0.47, z), poleLength, "from the axle to the yoke");
      },
    );
  refusePart(AutoMovieArchetypeChariot.part({ model: "specimen", poleLength: 2.4, tongueHeight: 3 }), /poleRun/);
});

test("drawn chariot raises its yoke to the withers of the pair before it", () => {
  for (const height of [1.45, 1.7]) {
    const animal = { affordances: [{ id: "withers", frame: { translation: { x: 0, y: height, z: 0 } } }] };
    readPart(AutoMovieArchetypeChariot.part({ animal, wheelDiameter: 0.94, poleLength: 2.4 }), (chariot) => {
      const [, y, z] = chariot.port("coupling").at;
      assertNear(y, height, "yoke on the withers");
      assertNear(Math.hypot(y - 0.47, z), 2.4, "pole kept whole");
    });
    refusePart(AutoMovieArchetypeChariot.part({ animal, tongueHeight: height + 0.2 }), /yoke/);
  }
});

test("drawn wagon turns until its front wheels reach the bed and lowers its tongue to the ground", () => {
  const [wheel, base, hitch] = [0.55, 1.9, 0.12];
  for (const [poleLength, tongueHeight, turnGap] of [[3.2, 0.6, 0.01], [3, 0.9, 0.04]] as const)
    readPart(
      AutoMovieArchetypeWagon.part({
        frontWheelDiameter: 2 * wheel, wheelbase: base, poleHitch: hitch, poleLength, tongueHeight,
        track: 1.6, wheelWidth: 0.06, width: 1, board: 0.03, turnGap,
      }),
      (wagon) => {
        const rise = (tongueHeight - wheel) / poleLength;
        const run = Math.sqrt(1 - rise ** 2);
        wagon.stands("coupling", [0, tongueHeight, base + poleLength * run]);
        // The inner rear edge of the wheel, 0.77 m aside and one radius behind its axle.
        const lock = RADIAN * (Math.acos((0.53 + turnGap) / Math.hypot(0.77, wheel)) - Math.atan(wheel / 0.77));
        for (const turn of [-lock, 0.5 * lock, lock]) {
          const angle = turn * 0.999 / RADIAN;
          wagon.stands("coupling", [0, tongueHeight, base + poleLength * run]);
          assertTriple(wagon.port("coupling", { frontAxle: turn * 0.999 }).at, [
            poleLength * run * Math.sin(angle), tongueHeight, base + poleLength * run * Math.cos(angle),
          ], "steered pole");
        }
        wagon.refuses({ frontAxle: 1.01 * lock }, { frontAxle: -1.01 * lock });
        // The pole pitches on its pin, a hitch ahead of the axle.
        const [pinHeight, pinAhead] = [wheel + hitch * rise, base + hitch * run];
        const free = poleLength - hitch;
        const down = RADIAN * (Math.asin(pinHeight / free) + Math.asin(rise));
        assertTriple(wagon.port("coupling", { drawbarPitch: 0.999999 * down }).at,
          [0, 0, pinAhead + Math.sqrt(free ** 2 - pinHeight ** 2)], "tongue on the ground", 1e-5);
        wagon.refuses({ drawbarPitch: 1.01 * down });
      },
    );
});

test("drawn carriage holds a level pole and stops at its stated lock on both sides", () => {
  for (const [frontLock, poleLength] of [[25, 2.6], [40, 3]] as const)
    readPart(AutoMovieArchetypeCarriage.part({ frontLock, poleLength }), (carriage) => {
      const [, wheel, front] = carriage.port("frontLeftSpinMark").at;
      const base = front - wheel;
      carriage.stands("coupling", [0, wheel, base + poleLength]);
      for (const frontAxle of [-frontLock, frontLock]) {
        const angle = frontAxle / RADIAN;
        assertTriple(carriage.port("coupling", { frontAxle }).at,
          [poleLength * Math.sin(angle), wheel, base + poleLength * Math.cos(angle)], "steered pole");
      }
      carriage.refuses({ frontAxle: frontLock + 0.1 }, { frontAxle: -frontLock - 0.1 });
    });
});

test("drawn horse cart points each line grip from the hand to the terret", () => {
  const terret = AutoMovieArchetypeHorseCart.REFERENCE.animal.affordances
    .find(({ id }) => id === "leftTerret")!.frame.translation;
  for (const [lineGripHeight, lineGripAhead] of [[1.35, 0.3], [1.55, 0.45]] as const)
    readPart(AutoMovieArchetypeHorseCart.part({ lineGripHeight, lineGripAhead }), (cart) => {
      const rise = terret.y - lineGripHeight;
      const run = cart.port("coupling").at[2] - lineGripAhead;
      const length = Math.hypot(rise, run);
      for (const [grip, sign] of [["leftLineGrip", 1], ["rightLineGrip", -1]] as const) {
        const { at, along } = cart.port(grip);
        assertTriple(at, [sign * terret.x, lineGripHeight, lineGripAhead], grip);
        assertTriple(along, [0, rise / length, run / length], grip);
      }
    });
});

test("drawn limber spreads its spokes evenly round either hub", () => {
  const fixture = openPartFixture({ limber: AutoMovieArchetypeLimber.part({ spokes: 5 }) });
  try {
    const { parts } = requireArchetypeFixture(fixture.compiler.parts.appearance("limber"));
    for (const spin of ["leftSpin", "rightSpin"]) {
      const [, wheel, ahead] = fixture.port("limber", spin + "Mark").at;
      assertNear(ahead, wheel, "axle over the origin");
      const angles = parts
        .filter(({ id }) => id.includes(spin + "-spoke"))
        .map((part) => {
          const { min, max } = AutoMovieGeometryModel.restExtent([part]);
          return Math.atan2((min.y + max.y) / 2 - wheel, (min.z + max.z) / 2) * RADIAN;
        })
        .sort((a, b) => a - b);
      assert.equal(angles.length, 5);
      for (const [index, angle] of angles.entries()) {
        const next = index === 4 ? angles[0]! + 360 : angles[index + 1]!;
        assert.ok(Math.abs(next - angle - 72) <= 1e-3, `${spin}: ${next - angle} degrees`);
      }
    }
  } finally {
    fixture.close();
  }
});

test("drawn rickshaw folds its hood over the seat that a bare one keeps", () => {
  const cover = 120;
  const covered = AutoMovieArchetypeRickshaw.part({ hood: { radius: 0.6, cover, cloth: 0.005, height: 0.25 } });
  const fixture = openPartFixture({ covered, bare: AutoMovieArchetypeRickshaw.part() });
  try {
    for (const site of ["coupling", "footboard", "leftGrip", "rightGrip", "seat"])
      assert.deepEqual(fixture.port("covered", site), fixture.port("bare", site), site);
    // The free edge lies inside two thicknesses of each of the other two gores.
    const lip = 0.6 - 4 * 0.005;
    const start = fixture.port("covered", "hoodEdge").at;
    for (const hood of [20, 40, 80]) {
      const [before, after] = [cover / RADIAN, (cover - hood) / RADIAN];
      const { at } = fixture.port("covered", "hoodEdge", { hood });
      assertTriple(at, [
        start[0],
        start[1] + lip * (Math.sin(after) - Math.sin(before)),
        start[2] - lip * (Math.cos(after) - Math.cos(before)),
      ], `hood at ${hood}`);
    }
  } finally {
    fixture.close();
  }
  readPart(covered, (rickshaw) => rickshaw.refuses({ hood: -1 }, { hood: 81 }));
  readPart(AutoMovieArchetypeRickshaw.part(), (rickshaw) => rickshaw.omits("hood", "hoodFold"));
});
