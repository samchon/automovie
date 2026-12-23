import type { IAutoMovieResolvedContact, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMassSupport } from "./AutoMovieKinematicsMassSupport";

const zero = { x: 0, y: 0, z: 0 };
const pad = (relation: number, x: number, more: Partial<IAutoMovieResolvedContact> = {}): IAutoMovieResolvedContact => ({
  relation, normal: { x: 0, y: 1, z: 0 }, friction: 0.8, most: null, share: null, force: null, habit: null, pull: null,
  corners: [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]].map(([dx = 0, dz = 0]) => ({ x: x + dx, y: 0, z: dz })), ...more,
});
const measure = (contacts: readonly IAutoMovieResolvedContact[], more: Partial<AutoMovieKinematicsMassSupport.IProps> = {}): IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> =>
  AutoMovieKinematicsMassSupport.measure({
    mass: 10, gravity: { x: 0, y: -10, z: 0 }, centre: { x: 0, y: 1, z: 0 },
    acceleration: zero, turning: zero, force: zero, moment: zero, contacts, tolerance: 1e-6, loads: true, ...more,
  });

describe("What contacts can bear", (): void => {
  test("the reserve is the distance to the nearest edge", (): void => {
    const { reserve, toward, loads } = acceptStaged(measure([pad(0, 0.04)]));
    assert.ok(Math.abs(reserve - 0.06) < 1e-6);
    assert.ok(toward.x < -0.999);
    assert.ok(Math.abs((loads?.[0]?.force.y ?? 0) - 100) < 1e-6);
  });

  test("the borders are those of the region, whatever the centre is", (): void => {
    for (const x of [0, 0.3]) {
      const { edges } = acceptStaged(measure([pad(0, 0)], { centre: { x, y: 1, z: 0 }, loads: false }));
      const ahead = edges.find((edge) => edge.normal.x > 0.999);
      assert.ok(ahead && Math.abs(ahead.most - 0.1) < 1e-6);
    }
  });

  test("two contacts share by the lever, or as it is stated", (): void => {
    const open = acceptStaged(measure([pad(0, -1), pad(1, 1)], { centre: { x: 0.5, y: 1, z: 0 } })).loads;
    assert.ok((open?.[1]?.force.y ?? 0) > (open?.[0]?.force.y ?? 0));
    const stated = acceptStaged(measure([pad(0, -0.1, { share: 0.3 }), pad(1, 0.1, { share: 0.7 })])).loads;
    assert.ok(Math.abs((stated?.[0]?.force.y ?? 0) - 30) < 1e-6);
  });

  test("a mass outside its contacts has a negative reserve and no loads", (): void => {
    const support = acceptStaged(measure([pad(0, 0)], { centre: { x: 0.3, y: 1, z: 0 } }));
    assert.ok(Math.abs(support.reserve + 0.2) < 1e-6);
    assert.equal(support.loads, null);
  });

  test("an acceleration tips a mass that would stand at rest", (): void => {
    const support = acceptStaged(measure([pad(0, 0)], { acceleration: { x: 2, y: 0, z: 0 } }));
    assert.ok(support.reserve < 0);
  });

  test("two walls hold a mass by friction alone, and smooth ones do not", (): void => {
    const wall = (relation: number, side: number, friction: number): IAutoMovieResolvedContact => ({
      relation, normal: { x: -side, y: 0, z: 0 }, friction, most: null, share: null, force: null, habit: null, pull: null,
      corners: [[0.9, -0.1], [1.1, -0.1], [1.1, 0.1], [0.9, 0.1]].map(([y = 0, z = 0]) => ({ x: side, y, z })),
    });
    assert.ok(acceptStaged(measure([wall(0, -1, 0.5), wall(1, 1, 0.5)])).loads);
    assert.equal(acceptStaged(measure([wall(0, -1, 0), wall(1, 1, 0)])).loads, null);
  });

  test("a contact that can pull holds what hangs below it", (): void => {
    const support = acceptStaged(measure([{ ...pad(0, 0), normal: null }], { centre: { x: 0, y: -2, z: 0 } }));
    assert.ok(support.reserve > 0);
  });

  test("an unknown friction is asked for by its relation", (): void => {
    const [error] = refuseStaged(measure([pad(0, 0, { friction: null })]));
    assert.equal(error?.kind, "missing");
  });
});
