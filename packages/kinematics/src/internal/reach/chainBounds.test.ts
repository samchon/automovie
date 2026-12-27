import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsReach as Reach } from "../../services/AutoMovieKinematicsReach";
import { AutoMovieKinematicsRigAdmission as Admission } from "../../services/AutoMovieKinematicsRigAdmission";
import { WORLD } from "../frame-moving/WORLD";
import { reachOf } from "../mass-leading/reachOf";
import { BALL_AND_SLIDE_RIG } from "../test/BALL_AND_SLIDE_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { drawChain } from "../test/drawChain";
import { chainBounds } from "./chainBounds";

test("one sweep gives the individual widened bounds in either direction", () => {
  for (const model of [
    FOUR_LEGGED_RIG,
    BALL_AND_SLIDE_RIG,
    drawChain("short", [{ length: 0.4 }, { length: 1e-13 }, { length: 1.3 }]),
  ]) {
    const rig = acceptStaged(Admission.admit({ rig: model }));
    const values = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    for (const from of [0, 1, rig.links.length - 1]) {
      const bounds = chainBounds(rig, from);
      for (const link of rig.links.keys()) {
        const answer = acceptStaged(Reach.bound({
          rig, from: { link: from, transform: WORLD.at },
          to: { link, transform: WORLD.at }, values, free: null,
        }));
        assert.equal(bounds[link], answer.most, `${model.id}: ${from} to ${link}`);
      }
    }
  }
});

test("solid reach includes the radii and leaves a supplied reach reader in charge", () => {
  const passes = bindPasses();
  const rig = acceptStaged(Admission.admit({ rig: FOUR_LEGGED_RIG }));
  let calls = 0;
  const direct = reachOf({
    ...passes,
    boundReach: (props) => {
      ++calls;
      return Reach.bound(props);
    },
  }, rig);
  assert.equal(calls, rig.links.length);
  assert.equal(reachOf(passes, rig), direct);
});

test("each additional link contributes one rest value to the common sweep", () => {
  for (const count of [32, 64]) {
    const rig = acceptStaged(Admission.admit({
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
