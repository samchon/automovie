import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBoat } from "../../templates/vehicles/AutoMovieArchetypeBoat";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { readArchetypeMeasure } from "./internal/readArchetypeMeasure";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";
import { asPartCase } from "./internal/asPartCase";

/** One inch, metres. */
const INCH: number = AutoMovieArchetypeUnits.INCH;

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

/**
 * A rowboat's oars: half the beam and two inches inboard of each lock, 25/7 of
 * that long, the blade at its working depth.
 */
describe("a rowboat's oars", (): void => {
  const publication = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(
      asPartCase("case", AutoMovieArchetypeBoat.part(
        {
          kind: "rowboat",
          measurements: WATERCRAFT_INPUTS.boatMeasurements,
        }), { seed: 3 }),
    ),
  );
  const boat = publication.model;
  const reader = requireArchetypeFixture(
    archetypeFamilyCompiler.model.prepare(publication, {
      tables: ["distance", "pose"],
      poseAffordances: "scene",
      sites: boat.affordances.map(({ id }) => id),
    }),
  );
  const rest = requireArchetypeFixture(reader.read({ type: "pose", state: {} }));
  const affordance = (id: string, pose = rest) => {
    const contacts = pose.affordances.filter((contact) => contact.id === id);
    assert.equal(contacts.length, 1, id);
    return contacts[0]!;
  };
  const features = requireArchetypeFixture(
    archetypeFamilyCompiler.model.product(publication, { type: "features" }),
  );
  const bladeOf = (side: string): string => {
    const ids = new Set(features.filter(({ source }) =>
      source.path.at(-2) === "drawn" && source.path.at(-1) === side + "Feather_blade",
    ).map(({ partId }) => partId));
    assert.equal(ids.size, 1, side + " blade");
    return [...ids][0]!;
  };
  const fromLock = (id: string, lock: IAutoMovieVector3): IAutoMovieVector3 => {
    const part = boat.parts.find((one) => one.id === id);
    assert.ok(part !== undefined && part.transform !== null, `${id} is unplaced`);
    const at = part.transform.translation;
    return { x: at.x - lock.x, y: at.y - lock.y, z: at.z - lock.z };
  };
  const beam = boat.dimensions["drawn/beam"];
  const bladeLength = boat.dimensions["drawn/bladeLength"];
  const bladeWidth = boat.dimensions["drawn/bladeWidth"];
  assert.ok(beam !== undefined && bladeLength !== undefined && bladeWidth !== undefined);
  const inboard: number = beam / 2 + 2 * INCH;
  const outboard: number = (inboard * 18) / 7;

  test("work through locks on the gunwales, half the beam out", (): void => {
    for (const [side, sign] of SIDES) {
      const lock = affordance(`drawn:${side}Oarlock`).frame.translation;
      near(lock.x, (sign * beam) / 2, `${side} lock across`);
      near(lock.z, 0, `${side} lock along`);
      near(
        lock.y -
          readArchetypeMeasure(
            { compiler: archetypeFamilyCompiler, publication, reader, state: {}, faulty: false },
            {
              type: "distance",
              from: { at: {} },
              to: { parts: [`${side}Rail`], align: { y: "center" } },
              along: "y",
            },
          ),
        AutoMovieArchetypeBoat.LOCK +
          (sign > 0 ? AutoMovieArchetypeBoat.REFERENCE.rowboat.lockStep! : 0),
        `${side} lock over the gunwale`,
      );
    }
  });

  test("lie on one line through the lock, the grip in and the blade out and down", (): void => {
    for (const [side, sign] of SIDES) {
      const lock = affordance(`drawn:${side}Oarlock`).frame.translation;
      const blade = fromLock(bladeOf(side), lock);
      const grip = affordance(`${side}Grip`).frame.translation;
      const site = boat.affordances.find(({ id }) => id === `${side}Grip`);
      assert.ok(site);
      assert.deepEqual(grip, site.frame.translation);
      const handle = {
        x: grip.x - lock.x,
        y: grip.y - lock.y,
        z: grip.z - lock.z,
      };
      near(
        Math.hypot(blade.x, blade.y, blade.z),
        outboard - bladeLength / 2,
        `${side} blade's reach`,
      );
      assert.ok(sign * blade.x > 0 && blade.y < 0, `${side} blade is not out`);
      assert.ok(sign * handle.x < 0 && handle.y > 0, `${side} grip is not in`);
      near(blade.x * handle.y - blade.y * handle.x, 0, `${side} loom`);
      near(blade.z, 0, `${side} blade square to the boat`);
      near(handle.z, 0, `${side} grip square to the boat`);

      // The blade's upper root corner meets the water.
      const reach: number = Math.hypot(blade.x, blade.y);
      const root: number = outboard - bladeLength;
      near(
        lock.y +
          root * (blade.y / reach) +
          (bladeWidth / 2) * Math.abs(blade.x / reach),
        0,
        `${side} blade on the water`,
      );
    }
  });

  test("lift on their locks until each blade's tip clears the water by 0.1 m", (): void => {
    for (const [side] of SIDES) {
      const oar = affordance(`drawn:${side}Oar`);
      assert.equal(oar.rides, `drawn:${side}Oarlock`);
      assert.equal(affordance(`${side}Grip`).rides, `drawn:${side}Oar`);
      assert.ok(oar.travel !== undefined, `${side} oar states no travel`);
      const state = { [oar.id]: [oar.travel] };
      const lifted = requireArchetypeFixture(reader.read({ type: "pose", state }));
      const lock = `drawn:${side}Oarlock`;
      assert.deepEqual(affordance(lock, lifted).frame, affordance(lock).frame);
      const grip = `${side}Grip`;
      assert.ok(affordance(grip, lifted).frame.translation.y < affordance(grip).frame.translation.y);
      near(
        readArchetypeMeasure(
          {
            compiler: archetypeFamilyCompiler,
            publication,
            reader,
            state,
            faulty: false,
          },
          {
            type: "distance",
            from: { at: {} },
            to: { parts: [bladeOf(side)], align: { y: "min" } },
            along: "y",
          },
        ),
        0.1,
        `${side} blade lifted`,
      );
    }
  });
});
