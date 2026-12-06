import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareHumanLegChange } from "./prepareHumanLegChange";

let context: IAutoMovieMotionHumanActionContext;
let rest: IAutoMovieMotionHumanPosture;
before(async (): Promise<void> => {
  context = motionActionContext(await humanFixtureBody("m-average"), {});
  rest = context.entry.posture;
});

/** The rest posture with the left leg's goal at the entry's left ankle. */
function goaled(): IAutoMovieMotionHumanPosture {
  return {
    ...rest,
    limbs: {
      leftLeg: {
        point: context.entry.feet.left.ankle,
        bend: { x: 0, y: 0, z: 1 },
      },
    },
  };
}

/** Change keys at 0 s and 1 s over the rest posture. */
function keys(changed: IAutoMovieMotionHumanPosture): IHumanChangeKey[] {
  return [
    { type: "stop", time: 0, beneath: rest, changed },
    { type: "stop", time: 1, beneath: rest, changed },
  ];
}

test("adds no track when no key sets the side's leg goal", () => {
  assert.deepEqual(prepareHumanLegChange(context, keys({ ...rest, limbs: {} }), "left", 0, 1), []);
  assert.deepEqual(prepareHumanLegChange(context, keys(goaled()), "right", 0, 1), []);
});

test("adds the side's leg track over the keys' span", () => {
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = prepareHumanLegChange(
    context,
    keys(goaled()),
    "left",
    0.5,
    1.5,
  );
  assert.equal(tracks.length, 1);
  const track: IAutoMovieMotionHumanPreparedTrack | undefined = tracks[0];
  assert.ok(track !== undefined && track.type === "limb");
  assert.equal(track.limb, "leftLeg");
  assert.equal(track.start, 0.5);
  assert.equal(track.end, 1.5);
});
