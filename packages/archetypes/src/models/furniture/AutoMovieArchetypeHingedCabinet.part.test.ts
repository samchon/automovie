import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeHingedCabinet } from "./AutoMovieArchetypeHingedCabinet";

const INCH = 0.0254;
const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

/** From its hinge a pull stands `arm` along the leaf and 3.6 cm before it. */
const swung = (arm: number, degrees: number): readonly [number, number] => [
  arm - arm * cosine(degrees) + 0.036 * sine(degrees),
  arm * sine(degrees) + 0.036 * cosine(degrees) - 0.036,
];

test("swings each door of a wardrobe by itself up to its hinge's stop", (): void => {
  for (const [model, stop] of [
    [undefined, 95],
    ["CLIP top 95", 95],
    ["CLIP top 110", 110],
  ] as const)
    readPart(AutoMovieArchetypeHingedCabinet.part({ model }), (wardrobe) => {
      wardrobe.stands("leftPull", [0.04, 1.0425, 0.336], [0, 0, 1]);
      wardrobe.stands("rightPull", [-0.04, 1.0425, 0.336], [0, 0, 1]);
      for (const turn of [40, stop]) {
        const [across, out] = swung(0.56, turn);
        wardrobe.shifts("leftPull", { leftDoor: turn }, [across, 0, out]);
        wardrobe.shifts("rightPull", { rightDoor: turn }, [-across, 0, out]);
        wardrobe.shifts("rightPull", { leftDoor: turn }, [0, 0, 0]);
      }
      wardrobe.refuses({ leftDoor: stop + 1 }, { rightDoor: -1 });
    });
});

test("stands a wardrobe on the floor with its contacts", (): void =>
  readPart(AutoMovieArchetypeHingedCabinet.part({ mass: 60 }), (wardrobe) => {
    wardrobe.spans([-0.6, 0, -0.3], [0.6, 2, 0.342]);
    wardrobe.stands("top", [0, 2, 0], [0, 1, 0]);
    wardrobe.stands("push", [0.6, 1, 0], [1, 0, 0]);
    assert.ok(Math.abs(wardrobe.weigh().mass - 60) <= 1e-9);
    assert.deepEqual(wardrobe.sites(), ["leftPull", "push", "rightPull", "top"]);
  }));

test("hangs a locker's one door on its right over its legs and hat shelf", (): void =>
  readPart(AutoMovieArchetypeHingedCabinet.part({ kind: "locker" }), (locker) => {
    // The body of 12 by 18 by 72 in stands on legs of 6 in, its shelf 48 in over its bottom.
    locker.spans([-6 * INCH, 0, -9 * INCH], [6 * INCH, 78 * INCH, 9 * INCH + 0.042]);
    locker.stands("shelf1", [0, 54 * INCH, 0], [0, 1, 0]);
    locker.stands("top", [0, 78 * INCH, 0], [0, 1, 0]);
    locker.stands("doorPull", [6 * INCH - 0.04, 1.0425, 9 * INCH + 0.036]);
    const [across, out] = swung(12 * INCH - 0.04, 120);
    locker.shifts("doorPull", { door: 120 }, [-across, 0, out]);
    locker.shifts("shelf1", { door: 120 }, [0, 0, 0]);
    locker.refuses({ door: 121 }, { door: -1 });
    assert.ok(Math.abs(locker.weigh().mass - 35) <= 1e-9);
    assert.deepEqual(locker.sites(), ["doorPull", "push", "shelf1", "top"]);
  }));

test("takes every listed body of a locker", (): void => {
  for (const [model, width, depth] of [
    ["12x12", 12, 12],
    ["12x15", 12, 15],
    ["15x18", 15, 18],
    ["18x18", 18, 18],
    ["18x21", 18, 21],
  ] as const)
    readPart(AutoMovieArchetypeHingedCabinet.part({ kind: "locker", model }), (locker) =>
      locker.stands("doorPull", [
        0.5 * width * INCH - 0.04,
        1.0425,
        0.5 * depth * INCH + 0.036,
      ]),
    );
});
