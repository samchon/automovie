import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { readArchetypeMeasure } from "./internal/readArchetypeMeasure";

/** One inch, metres. */
const INCH: number = 0.0254;

/** The sides of a boat, the left one toward +X. */
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-6,
    `${label}: ${actual}, ${expected} expected`,
  );
}

/** A part's middle, from the lock it works through. */
function fromLock(
  boat: AutoMovieArchetype,
  id: string,
  lock: IAutoMovieVector3,
): IAutoMovieVector3 {
  const part = boat.parts.find((one) => one.id === id);
  assert.ok(part !== undefined && part.transform !== null, `${id} is unplaced`);
  const at = part.transform.translation;
  return { x: at.x - lock.x, y: at.y - lock.y, z: at.z - lock.z };
}

/**
 * A rowboat's oars: half the beam and two inches inboard of each lock, 25/7 of
 * that long, the blade at its working depth.
 */
describe("a rowboat's oars", (): void => {
  const boat = requireArchetypeFixture(
    AutoMovieArchetypeBoat.create({ kind: "rowboat" }, 3),
  );
  const { beam, bladeLength, bladeWidth } = boat.dimensions;
  const inboard: number = beam! / 2 + 2 * INCH;
  const outboard: number = (inboard * 18) / 7;

  test("work through locks on the gunwales, half the beam out", (): void => {
    for (const [side, sign] of SIDES) {
      const lock = boat.affordance(`${side}Oarlock`).frame.translation;
      near(lock.x, (sign * beam!) / 2, `${side} lock across`);
      near(lock.z, 0, `${side} lock along`);
      near(
        lock.y -
          readArchetypeMeasure(boat, {
            type: "distance",
            from: { at: {} },
            to: { parts: ["gunwale"], align: { y: "center" } },
            along: "y",
          }),
        0.05,
        `${side} lock over the gunwale`,
      );
    }
  });

  test("lie on one line through the lock, the grip in and the blade out and down", (): void => {
    for (const [side, sign] of SIDES) {
      const lock = boat.affordance(`${side}Oarlock`).frame.translation;
      const blade = fromLock(boat, `blade-${side}`, lock);
      const grip = boat.affordance(`${side}Handle`).frame.translation;
      const handle = {
        x: grip.x - lock.x,
        y: grip.y - lock.y,
        z: grip.z - lock.z,
      };
      near(
        Math.hypot(blade.x, blade.y, blade.z),
        outboard - bladeLength! / 2,
        `${side} blade's reach`,
      );
      assert.ok(sign * blade.x > 0 && blade.y < 0, `${side} blade is not out`);
      assert.ok(sign * handle.x < 0 && handle.y > 0, `${side} grip is not in`);
      near(blade.x * handle.y - blade.y * handle.x, 0, `${side} loom`);
      near(blade.z, 0, `${side} blade square to the boat`);
      near(handle.z, 0, `${side} grip square to the boat`);

      // The blade's upper root corner meets the water.
      const reach: number = Math.hypot(blade.x, blade.y);
      const root: number = outboard - bladeLength!;
      near(
        lock.y +
          root * (blade.y / reach) +
          (bladeWidth! / 2) * Math.abs(blade.x / reach),
        0,
        `${side} blade on the water`,
      );
    }
  });

  test("lift on their locks until each blade's tip clears the water by 0.1 m", (): void => {
    for (const [side] of SIDES) {
      const oar = boat.affordance(`${side}Oar`);
      assert.equal(oar.rides, `${side}Oarlock`);
      assert.equal(boat.affordance(`${side}Handle`).rides, `${side}Oar`);
      assert.ok(oar.travel !== undefined, `${side} oar states no travel`);
      const lifted = requireArchetypeFixture(
        boat.articulate({ [`${side}Oar`]: oar.travel }),
      );
      near(
        readArchetypeMeasure(lifted, {
          type: "distance",
          from: { at: {} },
          to: { parts: [`blade-${side}`], align: { y: "min" } },
          along: "y",
        }),
        0.1,
        `${side} blade lifted`,
      );
    }
  });
});
