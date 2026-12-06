import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSlot,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareHumanSlotClaim } from "./prepareHumanSlotClaim";

describe("prepareHumanSlotClaim", () => {
  test("claims the site over its phases with the performer's named hand as holder", () => {
    const part = prepareHumanSlotClaim(CONTEXT, { ...CLAIM, side: "left", end: "release" });
    assert.deepEqual(part.claims, [
      {
        entity: "ladder",
        site: "foot",
        role: "stand",
        holder: { entity: "a", effector: "leftHand" },
        start: 1.5,
        end: 3,
      },
    ]);
  });

  test("holds a claim with no end after its start, by the whole body when no side is named", () => {
    const part = prepareHumanSlotClaim(CONTEXT, { ...CLAIM, end: "after" });
    assert.equal(part.claims.length, 1);
    assert.equal(part.claims[0]!.end, Infinity);
    assert.deepEqual(part.claims[0]!.holder, { entity: "a" });
  });
});

const CONTEXT = { subject: "a" } as IAutoMovieMotionHumanActionContext;

/** Phases opening at 0 s, contact at 1.5 s and release at 3 s. */
const CLAIM: IAutoMovieMotionHumanSlot.IClaim<string> = {
  phases: {
    time: (name: string): number => ({ opening: 0, contact: 1.5, release: 3 })[name]!,
  } as IAutoMovieMotionHumanSlot.IClaim<string>["phases"],
  entity: "ladder",
  site: "foot",
  role: "stand",
  start: "contact",
  end: "release",
};
