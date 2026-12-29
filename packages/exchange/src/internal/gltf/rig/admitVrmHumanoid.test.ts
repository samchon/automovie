import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { createMotionFixture } from "../../test/ingest/createMotionFixture";
import type { IHumanoidSlot } from "./IHumanoidSlot";
import { admitVrmHumanoid } from "./admitVrmHumanoid";

/** The fixture body, one node per bone, with a static node 17 available. */
function body(): { slots: IHumanoidSlot[]; parents: (number | undefined)[] } {
  const names: string[] = createMotionFixture.BONES.map(([bone]) => bone);
  return {
    slots: names.map((bone: string, node: number): IHumanoidSlot => ({ bone, node })),
    parents: createMotionFixture.BONES.map(([, parent]): number | undefined =>
      parent === null ? undefined : names.indexOf(parent),
    ),
  };
}

function admit(slots: IHumanoidSlot[], parents: (number | undefined)[]): { kept: IHumanoidSlot[]; reasons: string[] } {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const kept: IHumanoidSlot[] = admitVrmHumanoid(slots, parents, "rig", findings);
  for (const { path } of findings) assert.equal(path, "rig");
  return { kept, reasons: findings.map(({ reason }): string => reason) };
}

describe("admitVrmHumanoid", (): void => {
  test("admits the required bones, skipped optional ones and nodes in between", (): void => {
    const { slots, parents }: ReturnType<typeof body> = body();
    assert.deepEqual(admit(slots, parents), { kept: slots, reasons: [] });
    // `chest` and `neck` are optional, so their children fall to the spine.
    assert.deepEqual(admit(slots.filter(({ bone }): boolean => bone !== "chest" && bone !== "neck"), parents).reasons, []);
    const foot: number = slots.findIndex(({ bone }): boolean => bone === "leftFoot");
    const between: (number | undefined)[] = [...parents, parents[foot]];
    between[foot] = parents.length;
    assert.deepEqual(admit(slots, between).reasons, []);
  });

  test("names missing bones in one finding", (): void => {
    const { slots, parents }: ReturnType<typeof body> = body();
    const { kept, reasons } = admit(slots.filter(({ bone }): boolean => bone !== "head" && bone !== "leftHand"), parents);
    assert.equal(kept.length, slots.length - 2);
    assert.equal(reasons.length, 1);
    assert.match(reasons[0]!, /head/u);
    assert.match(reasons[0]!, /leftHand/u);
  });

  test("keeps the first bone of a shared node", (): void => {
    const { slots, parents }: ReturnType<typeof body> = body();
    const head: number = slots.findIndex(({ bone }): boolean => bone === "head");
    const { kept, reasons } = admit(slots.map((slot): IHumanoidSlot => (slot.bone === "neck" ? { ...slot, node: head } : slot)), parents);
    assert.deepEqual(kept.filter(({ node }): boolean => node === head), [{ bone: "neck", node: head }]);
    assert.match(reasons[0]!, /serves both "neck" and "head"/u);
    // The head is one of the bones that VRM requires.
    assert.match(reasons[1]!, /missing: head\./u);
    assert.equal(reasons.length, 2);
  });

  test("keeps a bone below the wrong one and names both", (): void => {
    const { slots, parents }: ReturnType<typeof body> = body();
    const loose: (number | undefined)[] = [...parents];
    loose[slots.findIndex(({ bone }): boolean => bone === "leftLowerLeg")] = 0;
    const { kept, reasons } = admit(slots, loose);
    assert.deepEqual(kept, slots);
    assert.deepEqual(reasons, ['"leftLowerLeg" lies below "hips", where VRM asks for "leftUpperLeg". It was kept.']);
  });

  test("distinguishes VRM 0.x required chest from VRM 1.0 mandatory parents", (): void => {
    const { slots, parents }: ReturnType<typeof body> = body();
    const withoutChest: IHumanoidSlot[] = slots.filter(
      ({ bone }): boolean => bone !== "chest",
    );

    // VRM 0.x requires `chest` (16 required bones).
    const vrm0Findings: IAutoMovieGltfInspection.IFinding[] = [];
    const vrm0Kept: IHumanoidSlot[] = admitVrmHumanoid(
      withoutChest,
      parents,
      "rig",
      vrm0Findings,
      "0.x",
    );
    assert.equal(vrm0Kept.length, withoutChest.length);
    assert.equal(vrm0Findings.length, 1);
    assert.match(vrm0Findings[0]!.reason, /missing: chest\./u);

    // VRM 1.0 forbids `upperChest` without `chest` and finger child without its parent,
    // while keeping usable source slots.
    const spineNode: number = slots.findIndex(({ bone }): boolean => bone === "spine");
    const handNode: number = slots.findIndex(({ bone }): boolean => bone === "leftHand");
    const upperNode: number = parents.length;
    const fingerNode: number = parents.length + 1;
    const extendedParents: (number | undefined)[] = [...parents, spineNode, handNode];
    const vrm1Invalid: IHumanoidSlot[] = [
      ...withoutChest,
      { bone: "upperChest", node: upperNode },
      { bone: "leftIndexDistal", node: fingerNode },
    ];
    const vrm1Findings: IAutoMovieGltfInspection.IFinding[] = [];
    const vrm1Kept: IHumanoidSlot[] = admitVrmHumanoid(
      vrm1Invalid,
      extendedParents,
      "rig",
      vrm1Findings,
      "1.0",
    );
    assert.equal(vrm1Kept.length, vrm1Invalid.length);
    assert.ok(
      vrm1Findings.some(({ reason }): boolean =>
        reason.includes('"upperChest" requires "chest"'),
      ),
      JSON.stringify(vrm1Findings),
    );
    assert.ok(
      vrm1Findings.some(({ reason }): boolean =>
        reason.includes('"leftIndexDistal" requires "leftIndexIntermediate"'),
      ),
      JSON.stringify(vrm1Findings),
    );
  });
});
