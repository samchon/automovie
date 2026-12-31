import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { acceptStaged } from "../test/acceptStaged";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadRegion } from "./ILoadRegion";
import { measureBoundedSupport } from "./measureBoundedSupport";
import { measureRegionReserve } from "./measureRegionReserve";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";

type Contact = AutoMovieKinematicsMassSupport.IContact;

const TOLERANCE: number = 1e-3;

/** A level patch of 20 by 10 centimetres. */
function patch(relation: number, x: number, y: number, z: number, more: Partial<Contact>): Contact {
  return {
    relation, normal: { x: 0, y: 1, z: 0 }, friction: 0.8, force: null, share: null, most: null, pull: null, habit: null,
    corners: [-0.1, 0.1].flatMap((dx) => [-0.05, 0.05].map((dz) => ({ x: x + dx, y, z: z + dz }))),
    ...more,
  };
}

test.each([
  ["two runners at two heights", { x: -190, y: 700, z: 0 }, () => [
    patch(0, 0, 0, -0.2, { slides: { against: { x: -1, y: 0, z: 0 }, friction: 0.3 } }),
    patch(1, 0.1, 0.2, 0.2, { slides: { against: { x: -0.8, y: 0, z: 0.6 }, friction: 0.2 } }),
    patch(2, -0.1, 0.1, 0, {}),
  ]],
  ["a free wheel beside a sole", { x: 40, y: 700, z: 20 }, (wider: number) => [
    patch(0, -0.3, 0, 0, { friction: 0.6 * wider, passes: { along: { x: 1, y: 0, z: 0 }, least: 0, most: 0 } }),
    patch(1, 0.3, 0.2, 0, { friction: 0.8 * wider }),
  ]],
  ["a sliding sole with 100 N at most", { x: -20, y: 700, z: 0 }, () => [
    patch(0, -0.3, 0, 0, { most: 100, slides: { against: { x: -1, y: 0, z: 0 }, friction: 0.2 } }),
    patch(1, 0.3, 0.2, 0, {}),
  ]],
] as const)("%s bear what the whole program finds", (_, force: IAutoMovieVector3, state: (wider: number) => readonly Contact[]): void => {
  const solver = prepareBoundedSupportSolver();
  const contacts: readonly Contact[] = state(1);
  const reader = prepareBearingReader(contacts, { x: 0, y: -9.81, z: 0 }, TOLERANCE, solver);
  /** The region by pyramids inside of the friction cones, or around them where the cones are wider. */
  const outline = (wider: number, twist: number): ILoadRegion => {
    const question: IBearingQuestion = { contacts: state(wider), force, twist, height: 1, near: 1e-13 };
    const region: ILoadRegion | undefined = measureBoundedSupport(question, TOLERANCE / 10, false, solver.search);
    assert.ok(region);
    return region;
  };
  let borne: number = 0;
  for (const twist of [0, 4]) {
    const [least, most] = [outline(1, twist), outline(1 / AutoMovieGeometryMath.cos(Math.PI / 16), twist)];
    for (const x of [-0.5, -0.2, 0, 0.2, 0.5]) {
      const line: IAutoMovieVector3 = { x, y: 1, z: 0.03 };
      const load = { force, moment: AutoMovieGeometryVector3.scale(force, twist / AutoMovieGeometryVector3.length(force)) };
      const exact: number = acceptStaged(reader.read(load, line, true));
      const sign: number = acceptStaged(reader.read(load, line, false));
      const told: string = JSON.stringify({ twist, x, exact, sign });
      const [low, high] = [least, most].map((one) => measureRegionReserve(one, line, 1e-13).reserve) as [number, number];
      assert.ok(low - 2 * TOLERANCE <= exact && exact <= high + 2 * TOLERANCE, `${told} for ${low} to ${high}`);
      assert.ok(exact >= 0 ? sign >= -TOLERANCE && sign <= exact + TOLERANCE : Math.abs(sign - exact) <= 2 * TOLERANCE, told);
      if (exact > 0) ++borne;
    }
  }
  assert.ok(borne > 0 && borne < 10, String(borne));
});
