import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { bindContacts } from "./bindContacts";
import type { IObstacle } from "./IObstacle";

const obstacle = (subject: string, part: string, index: number) => ({ subject, part, index }) as unknown as IObstacle;
const scene = [obstacle("chair", "seat", 0), obstacle("chair", "seat", 1), obstacle("chair", "back", 2)];

test("groups each declared contact once and binds its bones to every collider of the part", () => {
  const held = bindContacts(scene, [
    { subject: "chair", part: "seat", bone: ["hips", "hips", "leftUpperLeg"] },
    { subject: "chair", part: "seat", bone: ["leftUpperLeg", "hips"] },
    { subject: "chair", part: "back", bone: "hips" },
  ] as never);
  assert.deepEqual(held.groups, [
    { subject: "chair", part: "seat", bones: ["hips", "leftUpperLeg"] },
    { subject: "chair", part: "back", bones: ["hips"] },
  ]);
  assert.equal(held.members.length, 5);
  assert.ok(held.members.every((member) => member.groups.length === 1));
});

test("lists every group a shared member belongs to", () => {
  const held = bindContacts(scene, [
    { subject: "chair", part: "seat", bone: "hips" },
    { subject: "chair", part: "seat", bone: ["hips", "spine"] },
  ] as never);
  assert.deepEqual(held.members.find((m) => m.bone === "hips" && m.obstacle === scene[0])?.groups, [0, 1]);
});

test("throws for a declared part without a collider", () => {
  assert.throws(() => bindContacts(scene, [{ subject: "table", part: "top", bone: "leftHand" }] as never), /table\.top has no collider/);
});
