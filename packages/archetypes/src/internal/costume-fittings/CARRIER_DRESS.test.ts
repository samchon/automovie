import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { COSTUME_INPUTS } from "../../executable/cases/internal/COSTUME_INPUTS";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Options = AutoMovieArchetypeDetail.IOptions;

const greatest = (points: readonly IAutoMovieVector3[], of: (point: IAutoMovieVector3) => number): number =>
  points.reduce((most, point) => Math.max(most, of(point)), -Infinity);

describe("carriers of weapons in high detail", (): void => {
  test("folds the edges of a holster's straps and sets the snap into their thickness", (): void => {
    const points = assertDetailNear(
      (options: Options) => AutoMovieArchetypeHolster.create(
        { kind: "holster", model: "midRide", strap: {}, ...COSTUME_INPUTS.holster, ...options }, 1),
      ["loop", "hanger", "pouch", "strapTab", "strapTop", "strapFront"], 0.004, [{ snap: [90] }],
    );
    // The leather is thinner between its edges, so that only the snap reaches the front there.
    const front = points("strapFront");
    const face: number = greatest(front, ({ x }) => x);
    const snap = front.filter(({ x, z }) => x > face - 1e-9 && Math.abs(z) < 0.0055);
    const { leather } = AutoMovieArchetypeHolster.STRAP;
    assert.ok(Math.abs(greatest(snap, ({ z }) => Math.abs(z)) - 0.8 * 2 * leather) <= 1e-9);
  });

  test("lets the chape of a sheath stand proud of its body", (): void => {
    const { sheath } = COSTUME_INPUTS;
    const points = assertDetailNear(
      (options: Options) => AutoMovieArchetypeHolster.create({ kind: "sheath", blade: "knife", ...sheath, ...options }, 1),
      ["body", "throat"], 0.005,
    );
    const body = points("body");
    const chape: number = 0.12 * (sheath.length - sheath.throat);
    assert.ok(Math.abs(greatest(body, ({ x }) => x) - sheath.thickness / 2) <= 1e-9);
    const above = body.filter(({ y }) => y > chape + 1e-6);
    assert.ok(Math.abs(greatest(above, ({ x }) => x) - (sheath.thickness / 2 - 0.15 * sheath.wall)) <= 1e-9);
  });

  test("binds a quiver at its foot, its middle and its mouth", (): void => {
    const { quiver } = COSTUME_INPUTS;
    const points = assertDetailNear(
      (options: Options) => AutoMovieArchetypeHolster.create({ kind: "quiver", ...quiver, ...options }, 1),
      ["tube"], 0.004,
    );
    const seen = points("tube").filter(({ x, z }) => Math.hypot(x, z) > quiver.diameter / 2 - 1e-6);
    const heights = new Set(seen.map(({ y }) => Math.round(1000 * y / quiver.length)));
    assert.ok([50, 475, 525, 950].every((at) => heights.has(at)), String([...heights]));
    assert.ok([...heights].every((at) => at <= 50 || at >= 950 || (at >= 475 && at <= 525)), String([...heights]));
  });

  test("shapes a cartridge box and either section of a weapon loop", (): void => {
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeHolster.create({ kind: "pouch", ...COSTUME_INPUTS.pouch, ...options }, 1),
      ["box", "lid", "beltLoopRear", "beltLoopFront", "strapLoopRear", "strapLoopFront"], 0.004, [{ lid: [90] }],
    );
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeWeaponLoop.create({ kind: "belt", ...COSTUME_INPUTS.beltLoop, ...options }, 1),
      ["ring", "strap", "strapFoot"], 0.004,
    );
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeWeaponLoop.create({ kind: "back", ...COSTUME_INPUTS.backLoop, ...options }, 1),
      ["wallFront", "wallBack", "wallLeft", "wallRight", "strap"], 0.004,
    );
  });
});
