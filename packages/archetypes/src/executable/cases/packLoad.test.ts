import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEquinePackLoad } from "../../models/animals/equine/AutoMovieArchetypeEquinePackLoad";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { readArchetypeMeasure } from "./internal/readArchetypeMeasure";

/** Loads hung in a balanced pair on a pack saddle's two load contacts. */
describe("a pack saddle's side loads", (): void => {
  const horse = requireArchetypeFixture(
    AutoMovieArchetypeHorse.create({ tack: "pack" }, 77),
  );
  const pads = [horse.affordance("leftLoad"), horse.affordance("rightLoad")];
  // The box that just fits the narrower of the two pads.
  const length: number = Math.min(...pads.map((pad) => pad.width!));
  const height: number = Math.min(...pads.map((pad) => pad.depth!));
  const load: AutoMovieArchetypeEquinePackLoad.ILoad = {
    length,
    height,
    thickness: 0.2,
    mass: 30,
  };

  test("are boxes of the stated size and mass, each inner face on its contact", (): void => {
    const prepared = requireArchetypeFixture(
      AutoMovieArchetypeEquinePackLoad.prepare(horse, load),
    );
    for (const side of ["leftLoad", "rightLoad"] as const) {
      const box = prepared.models[side];
      const extent = (along: "x" | "y" | "z"): number =>
        readArchetypeMeasure(box, { type: "extent", along });
      // `+Y` leaves the pad, and the box's inner face is its origin.
      assert.ok(Math.abs(extent("y") - load.thickness) <= 1e-9, side);
      assert.ok(
        Math.abs(
          readArchetypeMeasure(box, {
            type: "distance",
            from: { at: {} },
            to: {
              parts: box.parts.map((part) => part.id),
              align: { y: "min" },
            },
            along: "y",
          }),
        ) <= 1e-9,
        `${side} inner face`,
      );
      assert.ok(
        Math.abs(extent("x") * extent("z") - load.length * load.height) <= 1e-9,
        `${side} face`,
      );
      assert.ok(
        Math.abs(readArchetypeMeasure(box, { type: "mass" }) - 30) <= 1e-9,
        `${side} mass`,
      );
    }
  });

  for (const [axis, value, fault] of [
    ["length", 0, "of no length"],
    ["height", -1, "of negative height"],
    ["thickness", 0, "of no thickness"],
    ["mass", 0, "that weighs nothing"],
    ["length", length + 0.001, "longer than a pad"],
    ["height", height + 0.001, "taller than a pad"],
  ] as const)
    test(`refuses a box ${fault}, naming its ${axis}`, (): void => {
      const refused = AutoMovieArchetypeEquinePackLoad.prepare(horse, {
        ...load,
        [axis]: value,
      });
      assert.ok(!refused.success, `${axis} ${value} admitted`);
      assert.match(
        refused.errors.map((issue) => issue.axis).join(", "),
        new RegExp(`\\b${axis}\\b`),
      );
    });

  test("are refused on a horse that carries no pack saddle", (): void => {
    const ridden = requireArchetypeFixture(
      AutoMovieArchetypeHorse.create({ tack: "saddle" }, 77),
    );
    const refused = AutoMovieArchetypeEquinePackLoad.prepare(ridden, load);
    assert.ok(!refused.success);
  });
});
