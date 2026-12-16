import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreTransform,
} from "@automovie/core";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBindPartner,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDressPartner,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropWear,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieMotionHumanPosture } from "../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { bindPartner } from "./bindPartner";
import { dressPartner } from "./dressPartner";

/** The tolerance of a published second against the clock's event. */
const CLOCK_ERROR: number = 1e-9;
describe("dressPartner", (): void => {
  let dresser: <P extends object>(params: P) => IAutoMovieMotionHumanActionContext<P>;
  beforeAll(async (): Promise<void> => {
    dresser = await prepareDresser();
  });

  test("wears the held item on the partner's region from the stroke, with fresh cuts per occurrence", (): void => {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDressPartner> =
      dresser<IAutoMovieMotionHumanDressPartner>({ partner: "b", region: "sternum", prop: "item" });
    const dressed: IAutoMovieMotionHumanPrepared = requireMotionValue(dressPartner(context));
    assert.equal(dressed.family, "dressPartner");
    assert.equal(dressed.decisive, "stroke");
    assert.deepEqual(dressed.interrupts, {});
    const stroke: number = instant(dressed, "stroke");
    assert.ok(0 < stroke && stroke < instant(dressed, "relax") && instant(dressed, "relax") < dressed.end);
    const wear: IAutoMovieMotionPropWear = only(dressed);
    assert.equal(wear.wearer, "b");
    assert.equal(wear.bone, context.performer("b").body.surfaces.regions.sternum.bone);
    assert.equal(wear.link, undefined);
    assert.ok(nclose(wear.start * dressed.end, stroke, CLOCK_ERROR), "custody passes to the partner at the stroke");
    const again: IAutoMovieMotionHumanPrepared = requireMotionValue(dressPartner(context));
    assert.notEqual(again.interrupts, dressed.interrupts);
  });

  test("ties the worn restraint to the partner's other wrist within its slack", (): void => {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBindPartner> =
      dresser<IAutoMovieMotionHumanBindPartner>({
        partner: "b",
        region: "wristLeft",
        prop: "item",
        link: { type: "region", region: "wristRight", slack: 0.2 },
      });
    const bound: IAutoMovieMotionHumanPrepared = requireMotionValue(bindPartner(context));
    assert.equal(bound.family, "bindPartner");
    assert.equal(bound.decisive, "stroke");
    const regions: IAutoMovieMotionHumanBody["surfaces"]["regions"] = context.performer("b").body.surfaces.regions;
    const wear: IAutoMovieMotionPropWear = only(bound);
    assert.equal(wear.wearer, "b");
    assert.equal(wear.bone, regions.wristLeft.bone);
    assert.ok(nclose(wear.start * bound.end, instant(bound, "stroke"), CLOCK_ERROR));
    const link: IAutoMovieMotionPropWear["link"] = wear.link;
    assert.ok(link !== undefined && "bone" in link);
    assert.equal(link.bone, regions.wristRight.bone);
    assert.equal(link.slack, 0.2);
  });
});

/** The second of the plan's named event. */
function instant(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const found: IAutoMovieMotionEvent | undefined = plan.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === name,
  );
  assert.ok(found !== undefined, `the plan names ${name}`);
  return found.time;
}

/** The plan's one worn item. */
function only(plan: IAutoMovieMotionHumanPrepared): IAutoMovieMotionPropWear {
  assert.equal(plan.wears.length, 1);
  const wear: IAutoMovieMotionPropWear = plan.wears[0]!;
  assert.equal(wear.prop, "item");
  return wear;
}
/**
 * A dresser holding a small item in the right hand before the chest, facing
 * a standing partner `b` half a metre ahead.
 */
async function prepareDresser(): Promise<<P extends object>(params: P) => IAutoMovieMotionHumanActionContext<P>> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...rest,
    joints: { ...rest.joints, rightUpperArm: [30, 8, 0], rightLowerArm: [85, 0, 0] },
  };
  const wrist: IAutoMovieResolvedBone = body.poseResolution
    .prepareBones(["rightHand"])
    .map(AutoMovieMotionHumanPosture.prepareDisplay(body)(posture))[AutoMovieCoreBoneIndex.rightHand]!;
  const carried: IAutoMovieRigidTransform = {
    position: { x: 0, y: -0.025, z: 0 },
    rotation: AutoMovieCoreQuaternion.identity(),
  };
  const item: IAutoMovieMotionHumanProp = {
    subject: "item",
    frame: AutoMovieCoreRigidTransform.prepareCompose({
      position: wrist.worldPosition,
      rotation: wrist.worldRotation,
    })(carried),
    points: {},
    affordances: [{ id: "grip", kind: "socket", frame: AutoMovieCoreTransform.identity(), extent: null }],
  };
  const partner: IAutoMovieMotionHumanPosture = motionActionContext(body, {}, {
    at: { x: 0, y: 0, z: 0.5 },
    yaw: 180,
  }).entry.posture;
  return <P extends object>(params: P): IAutoMovieMotionHumanActionContext<P> =>
    motionActionContext(body, params, {
      posture,
      props: [item],
      holds: { right: item.subject },
      carried: { right: carried },
      partners: [{ subject: "b", body, plan: { end: 4, events: [], contacts: [], posture: (): IAutoMovieMotionHumanPosture => partner } }],
    });
}
