import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { readHumanSide } from "./readHumanSide";

let body: IAutoMovieMotionHumanBody;
beforeAll(async () => {
  body = await humanFixtureBody("m-average");
});

describe("the side a stance gives", () => {
  test("is the foot farther along the heading, whichever way the body faces", () => {
    for (const yaw of [0, 90, 180])
      for (const lead of ["left", "right"] as const) {
        const context: IAutoMovieMotionHumanActionContext = stand(lead, yaw);
        assert.equal(read(context, { type: "stance", foot: "lead" }), lead);
        assert.equal(read(context, { type: "stance", foot: "rear" }), across(lead));
      }
  });

  test("of level feet leads opposite the dominant hand", () => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const rule: IAutoMovieMotionHumanSideRule = { type: "stance", foot: "lead" };
    assert.equal(read(context, rule), "left");
    context.dominance = { hand: "left", foot: "left" };
    assert.equal(read(context, rule), "right");
  });

  test("leads with the lifted foot, which the lifted rule also picks", () => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    context.entry.feet.right.planted = false;
    assert.equal(read(context, { type: "stance", foot: "lead" }), "right");
    const lifted: IAutoMovieMotionHumanSideRule = {
      type: "lifted",
      otherwise: { type: "dominant", limb: "foot", other: true },
    };
    assert.equal(read(context, lifted), "right");
    // Both feet bear, so the rule it names decides.
    context.entry.feet.right.planted = true;
    assert.equal(read(context, lifted), "left");
  });
});

describe("the side a person prefers", () => {
  test("is the right one without a preference, and the stated one with it", () => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    assert.equal(read(context, { type: "dominant", limb: "hand" }), "right");
    context.dominance = { hand: "right", foot: "left" };
    assert.equal(read(context, { type: "dominant", limb: "foot" }), "left");
    assert.equal(read(context, { type: "dominant", limb: "foot", other: true }), "right");
  });

  test("can be another person's, so both partners pick the same hand", () => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const partner: ReturnType<typeof context.performer> = {
      ...({} as ReturnType<typeof context.performer>),
      dominance: { hand: "left", foot: "left" },
    };
    context.performer = (): typeof partner => partner;
    assert.equal(read(context, { type: "dominant", limb: "hand", of: "b" }), "left");
    assert.equal(read(context, { type: "dominant", limb: "hand", of: "a" }), "right");
  });
});

test("the holder is the hand that has the prop, and a prop in neither is refused", () => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    holds: { left: "cup" },
  });
  assert.equal(read(context, { type: "holder", prop: "cup" }), "left");
  assert.equal(read(context, { type: "holder", prop: "cup", other: true }), "right");
  const missing: ReturnType<typeof readHumanSide> = readHumanSide(
    context, { type: "holder", prop: "key" }, "operands[2].by",
  );
  assert.ok(!missing.success);
  assert.equal(missing.errors[0]?.kind, "participant");
  assert.equal(missing.errors[0]?.axis, "operands[2].by.prop");
});

test("a prop in neither hand or in both leaves the side to the rule it names", () => {
  const rule: IAutoMovieMotionHumanSideRule = {
    type: "holder",
    prop: "rifle",
    otherwise: { type: "dominant", limb: "hand" },
  };
  for (const [holds, side] of [
    [{}, "right"],
    [{ left: "rifle", right: "rifle" }, "right"],
    [{ left: "rifle" }, "left"],
    [{ right: "rifle" }, "right"],
  ] as const)
    assert.equal(read(motionActionContext(body, {}, { holds }), rule), side);
  // Both hands without another rule take the left.
  assert.equal(
    read(
      motionActionContext(body, {}, { holds: { left: "rifle", right: "rifle" } }),
      { type: "holder", prop: "rifle" },
    ),
    "left",
  );
});

describe("the side another action strikes", () => {
  test("is the struck region's own, or the one the acting limb comes in on", () => {
    const cases: readonly [string, string, AutoMovieHumanSide][] = [
      ["cheekLeft", "leftHand", "left"],
      ["cheekRight", "leftHand", "right"],
      ["chin", "leftHand", "right"],
      ["chin", "rightFoot", "left"],
    ];
    for (const [region, bone, side] of cases) {
      const context: IAutoMovieMotionHumanActionContext = struck("a", region, bone);
      assert.equal(read(context, { type: "incoming", against: "jab" }), side);
      assert.equal(read(context, { type: "incoming", against: "jab", other: true }), across(side));
    }
  });

  test("is refused when the action is aimed at somebody else", () => {
    const result: ReturnType<typeof readHumanSide> = readHumanSide(
      struck("b", "chin", "leftHand"), { type: "incoming", against: "jab" }, "by",
    );
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.axis, "by.against");
  });
});

test("a place decides by the side of the body it lies on, not of the world", () => {
  const rule = (x: number, z: number): IAutoMovieMotionHumanSideRule => ({
    type: "toward",
    target: {
      type: "world",
      transform: {
        position: { x, y: 1, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  });
  // Facing +Z the body's left is +X. Facing +X it is -Z.
  const ahead: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  assert.equal(read(ahead, rule(1, 1)), "left");
  assert.equal(read(ahead, rule(-1, 1)), "right");
  const turned: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { yaw: 90 });
  assert.equal(read(turned, rule(1, -1)), "left");
  assert.equal(read(turned, rule(1, 1)), "right");
});

/** Stand with one foot a stride ahead of the other on a heading. */
function stand(
  lead: AutoMovieHumanSide,
  yaw: number,
): IAutoMovieMotionHumanActionContext {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { yaw });
  const r: number = (yaw * Math.PI) / 180;
  const { ankle }: typeof context.entry.feet.left = context.entry.feet[lead];
  context.entry.feet[lead] = {
    ...context.entry.feet[lead],
    ankle: {
      x: ankle.x + 0.4 * Math.sin(r),
      y: ankle.y,
      z: ankle.z + 0.4 * Math.cos(r),
    },
  };
  return context;
}

/** Enter against one placed action that strikes a region with a limb. */
function struck(
  subject: string,
  region: string,
  bone: string,
): IAutoMovieMotionHumanActionContext {
  return motionActionContext(body, {}, {
    actions: {
      jab: {
        params: { at: { kind: "person", subject, region } },
        motion: { weapons: [{ bone }] },
      } as unknown as IAutoMovieMotionHumanPlacedAction,
    },
  });
}

function read(
  context: IAutoMovieMotionHumanActionContext,
  rule: IAutoMovieMotionHumanSideRule,
): AutoMovieHumanSide {
  return requireMotionValue(readHumanSide(context, rule, "by"));
}

function across(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}
