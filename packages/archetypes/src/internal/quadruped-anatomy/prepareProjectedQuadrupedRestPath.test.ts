import { nclose } from "@automovie/config";
import type { AutoMovieCorePlanarSupport } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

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
