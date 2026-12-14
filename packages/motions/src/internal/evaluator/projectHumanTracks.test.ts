import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedAim,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { preparedMotion } from "../test/motions/preparedMotion";
import { prepareBoneChannels } from "./prepareBoneChannels";
import { projectHumanTracks } from "./projectHumanTracks";

test("a displayed fingertip requires its arm, trunk and hand without binding the other arm", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const demand: readonly AutoMovieMotionHumanChannel[] | undefined =
    prepareBoneChannels(body, ["rightIndexDistal"]);
  assert.ok(demand);
  assert.deepEqual(new Set(demand), new Set(["root", "trunk", "rightArm", "rightHand"]));
  function aim(side: "left" | "right", source: number): IAutoMovieMotionHumanPreparedAim {
    return {
      type: "aim", source, input: side, start: 0, end: 1,
      chain: [{ bone: `${side}UpperArm`, weight: 1 }],
      axis: { x: 0, y: 0, z: 1 },
    };
  }
  const motion: IAutoMovieMotionHumanPrepared = {
    ...preparedMotion.of([aim("left", 0), aim("right", 1)]),
    inputs: [
      { name: "left", target: { type: "link", entity: "a", link: "head" } },
      { name: "right", target: { type: "link", entity: "b", link: "head" } },
    ],
  };
  const projected: IAutoMovieMotionHumanPrepared = projectHumanTracks(body, motion, demand);
  assert.equal(projected.inputs.length, 1);
  assert.equal(projected.inputs[0], motion.inputs[1]);
  assert.equal(projected.tracks.length, 1);
  assert.equal(projected.tracks[0]!.source, 0);
  assert.equal(motion.tracks[1]!.source, 1);
  assert.equal(projectHumanTracks(body, motion, ["root", "trunk", "head"]).inputs.length, 0);
});
