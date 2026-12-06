import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { checkHumanObjectAdmission } from "./checkHumanObjectAdmission";

const identity = { x: 0, y: 0, z: 0, w: 1 };

describe("checkHumanObjectAdmission", async () => {
  const body = await humanFixtureBody("m-average");
  const cabinet: IAutoMovieMotionHumanProp = {
    subject: "cabinet",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0.6 }, rotation: identity },
    points: {
      knob: {
        point: { x: 0, y: 0.9, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
      },
    },
    affordances: [
      {
        id: "door",
        kind: "hinge",
        frame: { translation: { x: 0, y: 0.9, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
        extent: null,
        travel: 90,
      },
    ],
  };
  const base = motionActionContext(body, {}, { subject: "alice", offset: 2, props: [cabinet] });
  const context: IAutoMovieMotionHumanActionContext = {
    ...base,
    prop: (name: string) => {
      const reader = base.prop(name);
      return {
        ...reader,
        state: (film: number) => ({ door: film >= 2.5 ? 45 : 0 }),
        holderAt: (film: number) =>
          film >= 3 ? { subject: "bob", side: "right" } : { subject: "alice", side: "left" },
      };
    },
  };

  test("admits matching kind, sites, joint travel within tolerance, and film-time custody while reporting structured failures", () => {
    assert.deepEqual(
      checkHumanObjectAdmission(context, {
        prop: "cabinet",
        time: 0.5,
        kind: "fixture",
        sites: ["knob", "door"],
        joints: [{ articulation: "door", travel: 45.4 }],
        held: "left",
      }),
      { success: true },
    );

    const missingProp = checkHumanObjectAdmission(context, { prop: "ghost" });
    assert.equal(missingProp.success, false);
    if (!missingProp.success) assert.equal(missingProp.axis, "prop");

    const wrongKind = checkHumanObjectAdmission(context, {
      prop: "cabinet",
      kind: "portable",
    });
    assert.equal(wrongKind.success, false);
    if (!wrongKind.success) assert.equal(wrongKind.axis, "kind");

    const badTravel = checkHumanObjectAdmission(context, {
      prop: "cabinet",
      time: 0,
      joints: [{ articulation: "door", travel: 45 }],
    });
    assert.equal(badTravel.success, false);
    if (!badTravel.success) assert.equal(badTravel.axis, "joints[0].travel");

    const otherHolder = checkHumanObjectAdmission(context, {
      prop: "cabinet",
      time: 1.2,
      held: "left",
    });
    assert.equal(otherHolder.success, false);
    if (!otherHolder.success) {
      assert.equal(otherHolder.axis, "held");
      assert.equal(otherHolder.value, "bob");
    }
  });
});
