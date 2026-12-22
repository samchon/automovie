import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { test } from "vitest";

import { CLIMB_BODY as BODY } from "../test/human-gait/CLIMB_BODY";
import { standGait } from "../test/human-gait/standGait";
import type { IClimbBar } from "./IClimbBar";
import type { IGaitContact } from "./IGaitContact";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitStance } from "./IGaitStance";
import { planClimb } from "./planClimb";
import { prepareGuide } from "./prepareGuide";

const entry: IGaitStance = standGait();
const UP = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
const FOLD: number = BODY.stand - BODY.crouch;
const rope: IClimbBar = { frame: { position: { x: 0, y: 3, z: 0.3 }, rotation: UP }, length: 6 };
/** A level branch whose middle is off the trunk. */
function branch(y: number, x: number = 0): IClimbBar {
  return { frame: { position: { x, y, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, length: 2 };
}
type Props = Parameters<typeof planClimb>[0];
function climb(props: Pick<Props, "hands" | "feet" | "goal"> & Partial<Props>): ReturnType<typeof planClimb> {
  return planClimb({ entry, held: {}, body: BODY, lead: "right", ...props });
}
function answer(props: Parameters<typeof climb>[0]): IGaitPlan {
  const result = climb(props);
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}
function bearing(contacts: readonly IGaitContact[], second: number): IGaitContact[] {
  return contacts.filter(({ start, end }) => start <= second && second < end);
}
function last(plan: IGaitPlan): IGaitContact[] {
  return plan.contacts.filter(({ end }) => end === plan.seconds);
}
function middle(contacts: readonly IGaitContact[], limb: string): number {
  const ys = contacts.filter(({ effector }) => effector.endsWith(limb)).map(({ place }) => place!.position.y);
  return ys.reduce((sum, y) => sum + y, 0) / ys.length;
}

test("a rope is climbed by the fold of the legs, one limb at a time", () => {
  const plan = answer({ hands: [rope], feet: [rope], goal: 1.8 });
  // Three limbs hold at every instant once both hands are on.
  const on = plan.events.find(({ name }) => name === "move2")!.second;
  for (let k = 0; k < 200; ++k)
    assert.ok(bearing(plan.contacts, on + (plan.seconds - on) * (k + 0.5) / 200).length >= 3);
  const feet = plan.contacts.filter(({ effector, start }) => effector === "leftFoot" && start > 0);
  // The upper foot rises by the fold from the lower one, 0.1 m beneath its last hold.
  assert.ok(nclose(feet[1]!.place!.position.y - feet[0]!.place!.position.y, FOLD - 0.1, 1e-9));
  // Hands and feet each stack about their middle, and the leading limb is on top.
  assert.ok(nclose(middle(last(plan), "Foot"), 1.8, 1e-9));
  assert.ok(nclose(middle(last(plan), "Hand"), 1.75 + BODY.reach - 0.05, 1e-9));
  for (const limb of ["Hand", "Foot"] as const) {
    const [left, right] = (["left", "right"] as const).map((side) =>
      last(plan).find(({ effector }) => effector === `${side}${limb}`)!.place!.position.y);
    assert.ok(nclose(right! - left!, 0.1, 1e-9));
  }
  assert.ok(nclose(plan.end.position.y, 1.75 + BODY.stand, 1e-9));
});

test("the root stays inside what straight legs, folded legs and straight arms allow", () => {
  const plan = answer({ hands: [rope], feet: [rope], goal: 2.4 });
  for (const { second } of plan.events.filter(({ name }) => name.startsWith("move"))) {
    const { y } = prepareGuide(plan.guide)(second).position;
    for (const { effector, place } of bearing(plan.contacts, second)) {
      const { y: hold } = place!.position;
      if (effector.endsWith("Hand")) assert.ok(y >= hold - (BODY.reach - BODY.stand) - 1e-9);
      else assert.ok(y <= hold + BODY.stand + 1e-9 && y >= hold + BODY.crouch - 1e-9);
    }
  }
});

test("a descent is the ascent backwards, and the ground frees the hands", () => {
  const up = answer({ hands: [rope], feet: [rope], goal: 1.8 });
  const top = Object.fromEntries(last(up).map(({ effector, place }) => [effector, place!])) as
    Record<IGaitContact["effector"], IAutoMovieRigidTransform>;
  const high = { root: up.end, feet: { left: top.leftFoot, right: top.rightFoot } };
  const held = { left: top.leftHand, right: top.rightHand };
  const down = answer({ entry: high, held, hands: [rope], feet: [rope], goal: entry.feet });
  assert.deepEqual(last(down).map(({ effector }) => effector).sort((a, b) => a.localeCompare(b)), ["leftFoot", "rightFoot"]);
  for (const side of ["left", "right"] as const) assert.ok(vclose(
    last(down).find(({ effector }) => effector === `${side}Foot`)!.place!.position, entry.feet[side].position, 1e-9));
  assert.ok(vclose(down.end.position, entry.root.position, 1e-9));
  // Control: a descent to a lock on the rope keeps all four limbs on it.
  const lock = answer({ entry: high, held, hands: [rope], feet: [rope], goal: 0.6 });
  assert.equal(last(lock).length, 4);
  assert.ok(nclose(middle(last(lock), "Foot"), 0.6, 1e-9));
});

test("a tree is climbed by its bole to the branch that both feet end on", () => {
  const bole: IClimbBar = { frame: { position: { x: 0, y: 1.5, z: 0.3 }, rotation: UP }, length: 3 };
  const branches = [branch(1.8), branch(2.55, 0.7)];
  const plan = answer({ hands: branches, feet: [...branches.slice(0, 1), bole], goal: 1.8, seconds: 12 });
  assert.equal(plan.seconds, 12);
  const grips = plan.contacts.filter(({ effector }) => effector === "rightHand").map(({ place }) => place!.position.y);
  assert.deepEqual(grips, [1.8, 2.55]);
  const feet = last(plan).filter(({ effector }) => effector.endsWith("Foot"));
  assert.deepEqual(feet.map(({ place }) => place!.position.y), [1.8, 1.8]);
  // The feet stand side by side, the left one on the body's left.
  const [left, right] = (["leftFoot", "rightFoot"] as const).map((part) => feet.find(({ effector }) => effector === part)!);
  assert.ok(nclose(left!.place!.position.x - right!.place!.position.x, 0.2, 1e-9));
  assert.ok(nclose(plan.end.position.y, 1.8 + BODY.stand, 1e-9));
});

test("a climb without a hold in reach names the height it stops at", () => {
  const high = climb({ hands: [branch(2.3)], feet: [branch(0.5)], goal: 0.5 });
  assert.ok(!high.success);
  assert.match(high.errors[0]!.reason, /No handhold/);
  const wide = climb({ hands: [branch(1.8)], feet: [branch(0.7)], goal: 0.7 });
  assert.ok(!wide.success);
  assert.match(wide.errors[0]!.reason, /No foothold/);
  assert.ok(!climb({ hands: [rope], feet: [rope], goal: 7 }).success);
  // Control: the same two branches a little nearer.
  assert.ok(climb({ hands: [branch(2)], feet: [branch(0.5)], goal: 0.5 }).success);
});
