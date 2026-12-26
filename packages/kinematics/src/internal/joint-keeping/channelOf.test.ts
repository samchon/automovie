import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { createBlockRig } from "../test/trial/createBlockRig";
import { channelOf } from "./channelOf";

test("the number of a coordinate finds what its name finds among the channels of the rig", (): void => {
  const channels = ["glow", "fill"].map((id) => ({ id, unit: "1" as const, range: { least: 0, most: 1 }, rest: 0 }));
  const plain = createBlockRig({ id: "lamp", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  let count: number = 0;
  for (const rig of [TWO_LEGGED_RIG, FOUR_LEGGED_RIG, plain])
    for (const own of [rig, { ...rig, channels }]) {
      const resolved: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: own }));
      for (const [coordinate, { link, of }] of resolved.coordinates.entries()) {
        const found = channelOf(resolved, coordinate);
        assert.equal(found, link < 0 ? resolved.rig.channels!.find(({ id }) => id === of) : undefined);
        if (found !== undefined) ++count;
      }
    }
  assert.ok(count >= 3 * channels.length);
});
