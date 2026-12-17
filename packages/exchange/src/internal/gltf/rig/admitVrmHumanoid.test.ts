import type { AutoMovieHumanoidBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MOTION_FIXTURE_BONES } from "../../test/ingest/createMotionFixture";
import type { IHumanoidSlot } from "./IHumanoidSlot";
import { admitVrmHumanoid } from "./admitVrmHumanoid";

/** The fixture body, one node per bone, with a static node 17 available. */
function body(): { slots: IHumanoidSlot[]; parents: (number | undefined)[] } {
  const names: AutoMovieHumanoidBone[] = MOTION_FIXTURE_BONES.map(([bone]) => bone);
  return {
    slots: names.map((bone: AutoMovieHumanoidBone, node: number): IHumanoidSlot => ({ bone, node })),
    parents: MOTION_FIXTURE_BONES.map(([, parent]): number | undefined =>
      parent === null ? undefined : names.indexOf(parent),
    ),
  };
}

describe("admitVrmHumanoid", (): void => {
  test("admits the required bones, skipped optional ones and nodes in between", (): void => {
    const { slots, parents }: ReturnType<typeof body> = body();
    admitVrmHumanoid(slots, parents, "rig");
    // `chest` and `neck` are optional, so their children fall to the spine.
    admitVrmHumanoid(slots.filter(({ bone }): boolean => bone !== "chest" && bone !== "neck"), parents, "rig");
    const foot: number = slots.findIndex(({ bone }): boolean => bone === "leftFoot");
    const between: (number | undefined)[] = [...parents, parents[foot]];
    between[foot] = parents.length;
    admitVrmHumanoid(slots, between, "rig");
  });

  test("refuses missing bones, a shared node and a broken order", (): void => {
    const { slots, parents }: ReturnType<typeof body> = body();
    assert.throws(
      (): void => admitVrmHumanoid(slots.filter(({ bone }): boolean => bone !== "head" && bone !== "leftHand"), parents, "rig"),
      (error: unknown): boolean => error instanceof Error && /missing required humanoid bones: /u.test(error.message) && error.message.includes("head") && error.message.includes("leftHand"),
    );
    assert.throws(
      (): void => admitVrmHumanoid(slots.map((slot): IHumanoidSlot => (slot.bone === "neck" ? { ...slot, node: 4 } : slot)), parents, "rig"),
      { message: 'rig assigns nodes[4] to both "neck" and "head".' },
    );
    const loose: (number | undefined)[] = [...parents];
    loose[slots.findIndex(({ bone }): boolean => bone === "leftLowerLeg")] = 0;
    assert.throws((): void => admitVrmHumanoid(slots, loose, "rig"), {
      message: 'rig bone "leftLowerLeg" must lie below "leftUpperLeg", not "hips".',
    });
  });
});
