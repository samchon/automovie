import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { QUADRUPED_SKELETON_BONES } from "../quadruped-anatomy/QUADRUPED_SKELETON_BONES";
import { QUADRUPED_SKELETON_INDEX } from "../quadruped-anatomy/QUADRUPED_SKELETON_INDEX";
import { prepareEquineExpressionPose } from "./prepareEquineExpressionPose";

describe("prepareEquineExpressionPose", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "saddle" }, 51);
  // A rest whose every bone is turned by its own index, so each carrier's frame is told apart.
  const rest: IAutoMovieTransform[] = QUADRUPED_SKELETON_BONES.map(
    (_bone, index: number): IAutoMovieTransform => ({
      translation: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(index + 1),
      scale: { x: 1, y: 1, z: 1 },
    }),
  );
  const nodding: string[] = horse.parts
    .map((part: IAutoMovieModelPart): string => part.id)
    .filter((id: string): boolean => id === "leftEar" || id === "bridle" || id === "headstall");
  const contact: IAutoMovieAffordance | undefined = horse.affordances[0];
  assert.ok(contact !== undefined);
  // The ears ride the head; the other nodding tack rides the neck.
  const headed: string[] = nodding.filter((id: string): boolean => id === "leftEar");
  const prepared = prepareEquineExpressionPose(horse, { nodding, headed, noddingContacts: [contact.id] }, rest);

  test("reads the trunk's and the head's rest rotations", (): void => {
    assert.deepEqual(prepared.trunk, rest[QUADRUPED_SKELETON_INDEX.trunk]?.rotation);
    assert.deepEqual(prepared.head, rest[QUADRUPED_SKELETON_INDEX.head]?.rotation);
  });

  test("carries a bone part on its own bone, headed tack on the head, other nodding tack on the neck and the rest on the trunk", (): void => {
    assert.equal(prepared.parts.length, horse.parts.length);
    for (const [place, part] of horse.parts.entries()) {
      const carrier = prepared.parts[place]?.carrier;
      const bone = QUADRUPED_SKELETON_BONES.find((each): boolean => each === part.id);
      if (bone !== undefined) assert.equal(carrier, bone, part.id);
      else assert.equal(carrier, headed.includes(part.id) ? "head" : nodding.includes(part.id) ? "neck" : "trunk", part.id);
    }
  });

  test("marks the ears, the jaw and the lip by role", (): void => {
    for (const [place, part] of horse.parts.entries()) {
      const role = prepared.parts[place]?.role;
      if (part.id === "leftEar" || part.id === "rightEar" || part.id === "jaw" || part.id === "lip") assert.equal(role, part.id);
      else assert.equal(role, undefined, part.id);
    }
  });

  test("carries a nodding contact on the neck and the rest on the trunk", (): void => {
    assert.equal(prepared.contacts.length, horse.affordances.length);
    for (const [place, affordance] of horse.affordances.entries())
      assert.equal(prepared.contacts[place], affordance.id === contact.id ? "neck" : "trunk", affordance.id);
  });
});
