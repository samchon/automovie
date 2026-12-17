import { throwsError } from "@automovie/config";
import type { IAutoMovieHumanConicLoft } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanDigitRay } from "../distal-wall/IHumanDigitRay";
import { buildHumanDigitWall } from "../distal-wall/buildHumanDigitWall";
import type { IHumanDigitRegistrations } from "./IHumanDigitRegistrations";
import { compileHumanDigitRegistrations } from "./compileHumanDigitRegistrations";
import { humanPalmFanNormal } from "./humanPalmFanNormal";
import { orderHumanDigitFan } from "./orderHumanDigitFan";

function ray(
  name: string,
  y: number,
  knuckle: boolean,
  limb: "arm" | "leg" = "arm",
): Omit<IHumanDigitRay, "dome"> {
  return {
    limb, knuckle,
    family: {
      name,
      centres: [[12, y, 5], [32, y, 5]],
      halves: [],
      up: [0, 1, 0],
      ...buildHumanDigitWall([
        { stationMm: 2, depth: 8, breadth: 8 },
        { stationMm: 14, depth: 8, breadth: 8 },
      ], 20),
    },
  };
}

test("registration order selects the outer rays independently of naming and placement order", (): void => {
  const rays: Omit<IHumanDigitRay, "dome">[] = [
    ray("A", 6, true), ray("Z", 2, true), ray("B", 8, false), ray("C", 3, true, "leg"),
  ];
  const registration: IHumanDigitRegistrations = {
    arm: ["Z", "B", "A"].map((digit: string): IHumanDigitRegistrations["arm"][number] =>
      ({ digit, chords: [2] })),
    leg: [{ digit: "C", chords: [3] }],
  };
  const ordered: ReadonlyMap<string, IAutoMovieHumanConicLoft.IFamily> =
    compileHumanDigitRegistrations(rays, registration);
  assert.deepEqual([...ordered.keys()], ["Z", "B", "A", "C"]);
  const fan: IAutoMovieHumanConicLoft.IFamily[] =
    orderHumanDigitFan(rays, "arm", registration);
  assert.equal(fan.length, 2);
  assert.equal(fan[0], rays[1]!.family);
  assert.equal(fan[1], rays[0]!.family);
  // Base 4 mm, altitude 10 mm. Twice the triangle area is 40 square mm.
  assert.equal(humanPalmFanNormal(fan, [2, 4, 5])[2], 40);
  assert.equal(humanPalmFanNormal(fan.reverse(), [2, 4, 5])[2], -40);
  assert.ok(throwsError(() => humanPalmFanNormal(fan, [12, 4, 5]), "plane"));
});

test("each measured ray requires exactly one legal attachment to its own carrier", (): void => {
  const source: Omit<IHumanDigitRay, "dome"> = ray("A", 4, true);
  const entry: IHumanDigitRegistrations["arm"][number] = { digit: "A", chords: [4] };
  function bind(
    arm: IHumanDigitRegistrations["arm"],
    leg: IHumanDigitRegistrations["leg"] = [],
  ): void {
    compileHumanDigitRegistrations([source], { arm, leg });
  }
  assert.ok(throwsError(() => bind([]), "missing"));
  assert.ok(throwsError(() => bind([entry], [entry]), "duplicate"));
  assert.ok(throwsError(() => bind([], [entry]), "wrong limb"));
  assert.ok(throwsError(() => bind([{ ...entry, digit: "X" }]), "unknown"));
  assert.ok(throwsError(() => bind([{ ...entry, chords: [NaN] }]), "positive"));
  assert.ok(throwsError(() => bind([{
    ...entry, places: [{ knot: 2, side: 1, proud: 0 }],
  }]), "beyond"));
  assert.ok(throwsError(() => compileHumanDigitRegistrations(
    [source, source], { arm: [entry], leg: [] },
  ), "duplicate digit ray"));
});

test("a hand fan uses only its own registrations while full admission checks both carriers", (): void => {
  const rays: Omit<IHumanDigitRay, "dome">[] = [
    ray("outer", 14, true), ray("branch", 3, false),
    ray("inner", 1, true), ray("remote", 1, true, "leg"),
  ];
  const registration: IHumanDigitRegistrations = {
    arm: [
      { digit: "inner", chords: [1, 2] },
      { digit: "outer", chords: [3] },
      { digit: "branch", chords: [1] },
    ],
    leg: [],
  };
  const fan: IAutoMovieHumanConicLoft.IFamily[] =
    orderHumanDigitFan(rays, "arm", registration);
  // The 13 mm separation of these two outer knuckles acts at an 8 mm arm.
  assert.equal(humanPalmFanNormal(fan, [4, 3, 5])[2], 104);
  assert.ok(throwsError(() => compileHumanDigitRegistrations(rays, registration), "missing"));
  assert.ok(throwsError(() => orderHumanDigitFan(rays, "leg", registration), "missing"));
});
