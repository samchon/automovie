import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareHumanLegChange } from "./prepareHumanLegChange";
import { releaseHumanContacts } from "./releaseHumanContacts";

let context: IAutoMovieMotionHumanActionContext;
let rest: IAutoMovieMotionHumanPosture;
beforeAll(async (): Promise<void> => {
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

test("an unchanged ankle keeps its plant through a hinge but a step releases it", () => {
  const beneath = goaled();
  const held = { ...beneath, pitch: beneath.pitch + 5 };
  const ankle = beneath.limbs.leftLeg!;
  const step = {
    ...held,
    limbs: { leftLeg: { ...ankle, point: { ...ankle.point, z: ankle.point.z + 0.1 } } },
  };
  function retained(changed: IAutoMovieMotionHumanPosture): number {
    const tracks = prepareHumanLegChange(context, [
      { type: "stop", time: 0, beneath, changed: held },
      { type: "stop", time: 1, beneath, changed },
    ], "left", 0, 1);
    assert.equal(tracks.length, 1);
    return releaseHumanContacts([{
      part: "leftFoot", kind: "plant", start: 0, end: 1, support: { kind: "ground" },
    }], tracks, 1).length;
  }
  assert.equal(retained(held), 1);
  assert.equal(retained(step), 0);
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
