import { nclose } from "@automovie/config";
import { AutoMovieCoreFilmTolerance, type AutoMovieCorePlanarSupport } from "@automovie/core";
import type { IAutoMovieArchetypeError, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import type { IQuadrupedProjectedRestGoal } from "./IQuadrupedProjectedRestGoal";
import type { IQuadrupedRestPathPlacement } from "./IQuadrupedRestPathPlacement";
import { prepareProjectedQuadrupedRestPath } from "./prepareProjectedQuadrupedRestPath";

type Support = Parameters<typeof prepareProjectedQuadrupedRestPath>[0];

function placement(progress: number): IQuadrupedRestPathPlacement {
  return { body: progress, progress, root: { x: 0, y: 1, z: progress }, pitch: 0 };
}

function key(z: number, y: number): IQuadrupedProjectedRestGoal {
  const foot: IAutoMovieVector3 = { x: 0, y, z };
  return {
    chain: [placement(z).root, { ...foot, y: 0.75 }, { ...foot, y: 0.5 }, { ...foot, y: 0.25 }, foot],
    terminal: 0.25,
    directions: { third: 0, fourth: 0 },
    foot,
  };
}

test("projects the transfer event once and closes only non-key reads on shuffled playback", (): void => {
  let projects: number = 0;
  let closures: number = 0;
  function admit(terminal: AutoMovieCorePlanarSupport.ITerminal): ReturnType<Support["close"]> {
    return { success: true, value: key(terminal.preferred, terminal.lift ?? 0) };
  }
  const support: Support = {
    reach: 1,
    radius: 0.02,
    standing: { third: 0, fourth: 0 },
    project(_root: IAutoMovieVector3, _pitch: number, terminal: AutoMovieCorePlanarSupport.ITerminal): ReturnType<Support["close"]> {
      ++projects;
      return admit(terminal);
    },
    close(_root: IAutoMovieVector3, _pitch: number, terminal: AutoMovieCorePlanarSupport.ITerminal): ReturnType<Support["close"]> {
      ++closures;
      assert.equal(terminal.minimum, terminal.maximum);
      return admit(terminal);
    },
    longitude: (): never => assert.fail("a straight transfer requires no guidance"),
  };
  const read: NonNullable<ReturnType<typeof prepareProjectedQuadrupedRestPath>["value"]> = requireArchetypeFixture(prepareProjectedQuadrupedRestPath(
    support, placement, key(0, 0), key(1, 0), [0.5], 0.16,
  ));
  assert.equal(projects, 1);
  const prepared: number = closures;
  // The quarter points reach 9/16 of the 16 cm lift. Endpoints stay planted.
  for (const [t, height] of [[1, 0], [0.25, 0.09], [0.5, 0.16], [0, 0], [0.75, 0.09], [0.25, 0.09]] as const) {
    const { foot } = read(t, placement(t));
    assert.ok(nclose(foot.z, t) && nclose(foot.y, height));
  }
  assert.equal(closures - prepared, 3);
  assert.equal(projects, 1);
});

function finding(axis: string): IAutoMovieArchetypeError {
  return createArchetypeError({
    kind: "parameter",
    archetype: "quadruped",
    axis,
    value: null,
    reason: `the ${axis} probe refuses`,
    fix: `admit the ${axis} probe`,
  });
}

function admitted(terminal: AutoMovieCorePlanarSupport.ITerminal): ReturnType<Support["close"]> {
  return { success: true, value: key(terminal.preferred, terminal.lift ?? 0) };
}

function refused(axis: string, warning: IAutoMovieArchetypeError): ReturnType<Support["close"]> {
  return { success: false, value: null, errors: [finding(axis)], warnings: [warning] };
}

test("bridges a refused quarter probe with one projected waypoint and reads it as a key", (): void => {
  const warning: IAutoMovieArchetypeError = finding("closure");
  let projected: IQuadrupedProjectedRestGoal | undefined;
  let closures: number = 0;
  const support: Support = {
    reach: 1,
    radius: 0.02,
    standing: { third: 0, fourth: 0 },
    project(_root: IAutoMovieVector3, _pitch: number, terminal: AutoMovieCorePlanarSupport.ITerminal): ReturnType<Support["close"]> {
      assert.equal(projected, undefined, "one waypoint resolves the transfer");
      // The nominal footprint lies inside the 75 cm corridor at a quarter.
      assert.ok(nclose(terminal.preferred, 0.25) && nclose(terminal.lift!, 0.09));
      projected = key(terminal.preferred, terminal.lift!);
      return { success: true, value: projected };
    },
    close(_root: IAutoMovieVector3, _pitch: number, terminal: AutoMovieCorePlanarSupport.ITerminal): ReturnType<Support["close"]> {
      ++closures;
      return terminal.preferred === 0.25 ? refused("closure", warning) : admitted(terminal);
    },
    longitude: (): never => assert.fail("level keys share one half-circle"),
  };
  const low: IQuadrupedProjectedRestGoal = key(0, 0);
  const high: IQuadrupedProjectedRestGoal = key(1, 0);
  const result: ReturnType<typeof prepareProjectedQuadrupedRestPath> = prepareProjectedQuadrupedRestPath(
    support, placement, low, high, [], 0.16,
  );
  assert.deepEqual(result.warnings, [warning]);
  const read: NonNullable<typeof result.value> = requireArchetypeFixture(result);
  const prepared: number = closures;
  assert.equal(read(0.25, placement(0.25)), projected);
  assert.equal(read(-0.5, placement(0)), low);
  assert.equal(read(1.5, placement(1)), high);
  assert.equal(closures, prepared, "keys and clamped ratios close nothing");
  // Half-way to the waypoint the foot is at 12.5 cm with (4 · 0.125 · 0.875)² of the lift.
  const { foot } = read(0.125, placement(0.125));
  assert.ok(nclose(foot.z, 0.125) && nclose(foot.y, 0.16 * 0.4375 ** 2));
  assert.equal(closures, prepared + 1);
});

test("refuses a transfer whose failing span is already at the refinement floor", (): void => {
  const warning: IAutoMovieArchetypeError = finding("closure");
  const support: Support = {
    // One refinement step across the whole reach leaves nothing to subdivide.
    reach: AutoMovieCoreFilmTolerance.REFINEMENT,
    radius: 0.02,
    standing: { third: 0, fourth: 0 },
    project: (): never => assert.fail("a span at the floor projects no waypoint"),
    close: (): ReturnType<Support["close"]> => refused("closure", warning),
    longitude: (): never => assert.fail("level keys share one half-circle"),
  };
  assert.deepEqual(
    prepareProjectedQuadrupedRestPath(support, placement, key(0, 0), key(1, 0), [], 0.16),
    { success: false, value: null, errors: [finding("closure")], warnings: [warning] },
  );
});

test("returns the projection's refusal with every finding collected before it", (): void => {
  const closing: IAutoMovieArchetypeError = finding("closure");
  const projecting: IAutoMovieArchetypeError = finding("projection");
  let projects: number = 0;
  const support: Support = {
    reach: 1,
    radius: 0.02,
    standing: { third: 0, fourth: 0 },
    project: (): ReturnType<Support["close"]> => (++projects, refused("projection", projecting)),
    close: (): ReturnType<Support["close"]> => refused("closure", closing),
    longitude: (): never => assert.fail("level keys share one half-circle"),
  };
  assert.deepEqual(
    prepareProjectedQuadrupedRestPath(support, placement, key(0, 0), key(1, 0), [], 0.16),
    { success: false, value: null, errors: [finding("projection")], warnings: [closing, projecting] },
  );
  assert.equal(projects, 1);
});

test("guides a leaning transfer by the proximal heading when the linear footprint leaves the branch", (): void => {
  // A key whose first bar leans forward by a heading measured from straight down.
  function leaning(z: number, heading: number): IQuadrupedProjectedRestGoal {
    const lean: number = 0.25 * Math.tan(heading);
    const foot: IAutoMovieVector3 = { x: 0, y: 0, z: z + 3 * lean };
    return {
      chain: [
        { x: 0, y: 1, z },
        { x: 0, y: 0.75, z: z + lean },
        { x: 0, y: 0.5, z: z + 2 * lean },
        { x: 0, y: 0.25, z: z + 3 * lean },
        foot,
      ],
      terminal: 0.25,
      directions: { third: 0, fourth: 0 },
      foot,
    };
  }
  const calls: Parameters<Support["longitude"]>[] = [];
  const support: Support = {
    reach: 1,
    radius: 0.02,
    standing: { third: 0, fourth: 0 },
    project: (): never => assert.fail("the guided span needs no waypoint"),
    // Only the guided longitude, offset five metres, closes.
    close: (_root: IAutoMovieVector3, _pitch: number, terminal: AutoMovieCorePlanarSupport.ITerminal): ReturnType<Support["close"]> =>
      terminal.preferred >= 5 ? admitted(terminal) : refused("closure", finding("closure")),
    longitude(...args: Parameters<Support["longitude"]>): number {
      calls.push(args);
      return 5 + args[2];
    },
  };
  const read: NonNullable<ReturnType<typeof prepareProjectedQuadrupedRestPath>["value"]> = requireArchetypeFixture(
    prepareProjectedQuadrupedRestPath(support, placement, leaning(0, Math.PI / 4), leaning(1, Math.PI / 3), [], 0.16),
  );
  calls.length = 0;
  // Half-way the heading is midway from 45° to 60°, on the forward half-circle.
  const { foot } = read(0.5, placement(0.5));
  assert.equal(calls.length, 1);
  const [root, lift, heading, side] = calls[0]!;
  assert.deepEqual(root, placement(0.5).root);
  assert.ok(nclose(lift, 0.16) && nclose(heading, (7 * Math.PI) / 24));
  assert.equal(side, 1);
  assert.ok(nclose(foot.z, 5 + (7 * Math.PI) / 24));
});
