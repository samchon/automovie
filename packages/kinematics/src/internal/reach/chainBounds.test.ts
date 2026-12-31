import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { WORLD } from "../frame-moving/WORLD";
import { reachOf } from "../mass-leading/reachOf";
import { BALL_AND_SLIDE_RIG } from "../test/BALL_AND_SLIDE_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { drawChain } from "../test/drawChain";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import { chainBounds } from "./chainBounds";

test("one sweep gives the individual widened bounds in either direction", () => {
  for (const model of [
    FOUR_LEGGED_RIG,
    BALL_AND_SLIDE_RIG,
    drawChain("short", [{ length: 0.4 }, { length: 1e-13 }, { length: 1.3 }]),
  ]) {
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: model }));
    const values = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    for (const from of [0, 1, rig.links.length - 1]) {
      const bounds = chainBounds(rig, from);
      for (const link of rig.links.keys()) {
        const answer = acceptStaged(AutoMovieKinematicsReach.bound({
          rig, from: { link: from, transform: WORLD.at },
          to: { link, transform: WORLD.at }, values, free: null,
        }));
        assert.equal(bounds[link], answer.most, `${model.id}: ${from} to ${link}`);
      }
    }
  }
});

test("a folded short link can extend a long chain in either direction", () => {
  for (const length of [2, 2147483648, 4294967296])
    for (const gap of [0, length / 549755813888, length / 274877906944]) {
      const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
        rig: drawChain("fold", [
          { length }, { length: gap },
          { length: -gap, freedom: { range: { least: -180, most: 180 } } },
          { length: 0 },
        ]),
      }));
      const values = Float64Array.of(0, 0, 180, 0);
      const { frames } = sweepFrames(rig, {
        body: 0, root: WORLD.at, values, rates: null, velocity: null,
      }, null, false);
      const reached = frames[7 * 4 + 1]!;
      assert.equal(reached, length + 2 * gap);
      for (const from of [0, 4]) {
        const link = 4 - from;
        const bound = acceptStaged(AutoMovieKinematicsReach.bound({
          rig, from: { link: from, transform: WORLD.at }, to: { link, transform: WORLD.at }, values, free: null,
        }));
        assert.ok(bound.least <= reached && reached <= bound.most);
        assert.equal(chainBounds(rig, from)[link], bound.most);
      }
    }
});

test("solid reach includes the radii and leaves a supplied reach reader in charge", () => {
  const passes = bindPasses();
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: FOUR_LEGGED_RIG }));
  let calls = 0;
  const direct = reachOf({
    ...passes,
    boundReach: (props) => {
      ++calls;
      return AutoMovieKinematicsReach.bound(props);
    },
  }, rig);
  assert.equal(calls, rig.links.length);
  assert.equal(reachOf(passes, rig), direct);
});

test("each additional link contributes one rest value to the common sweep", () => {
  for (const count of [32, 64]) {
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: drawChain("many", Array.from({ length: count }, () => ({ length: 0.5 }))),
    }));
    let reads = 0;
    const coordinates = rig.coordinates.map((one) => ({
      ...one,
      get rest() { ++reads; return one.rest; },
    }));
    const bounds = chainBounds({ ...rig, coordinates }, 0);
    assert.equal(reads, 2 * count);
    const length = 0.5 * (count - 1);
    assert.equal(bounds[count], length + length * 1e-12);
  }
});
