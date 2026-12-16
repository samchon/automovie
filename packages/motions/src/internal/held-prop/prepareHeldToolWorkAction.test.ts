import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import type { AutoMovieMotionHumanHeldTool } from "../../templates/interaction/handling/AutoMovieMotionHumanHeldTool";
import { HeldToolPlan } from "../test/motions/handling/HeldToolPlan";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { testAffordance } from "../test/motions/testAffordance";
import { prepareHeldToolWorkAction } from "./prepareHeldToolWorkAction";

/**
 * The digit drive runs only after the tool's custody succeeds.
 *
 * Scenarios:
 * 1. A held clamp carried in place drives its pad, and so does a clamp moved
 *    to a reachable working pose. Each reads the driven site.
 * 2. A clamp the hand does not hold refuses on custody alone. The drive never
 *    reads its site, so the refusal carries no second finding.
 * 3. A working pose beyond reach with no recourse refuses on the move alone,
 *    again without reading the driven site.
 */
test("The digit drive runs only after the tool's custody succeeds", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { posture, wrist }: HeldToolPlan.IHeldEntry = HeldToolPlan.heldEntry(body);
  const { IDENTITY, ZERO }: typeof HeldToolPlan = HeldToolPlan;
  const clamp: IAutoMovieMotionHumanProp = {
    subject: "clamp",
    frame: wrist,
    points: {},
    affordances: [
      testAffordance("slide", "slider", ZERO, IDENTITY, { travel: 0.003 }),
      testAffordance("pad", "button", { x: 0.04, y: 0, z: 0 }, IDENTITY, { rides: "slide" }),
    ],
  };
  let reads: number = 0;
  const by: IAutoMovieMotionHumanHeldWork.IDigit = {
    digit: "index",
    get site(): string {
      ++reads;
      return "pad";
    },
  };
  const params: AutoMovieMotionHumanHeldTool.IWorkHeld = {
    tool: clamp.subject,
    side: "right",
    by,
    squeeze: 0.25,
    dwell: 0.125,
    release: 0.25,
  };
  const position: AutoMovieMotionHumanHeldTool.IWorkPosition = {
    frame: { type: "world", transform: wrist },
    pose: { position: { x: 0.008, y: 0, z: 0 }, rotation: IDENTITY },
    seconds: 0.25,
    recourse: [],
  };
  const held: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWorkHeld> =
    motionActionContext(body, params, { posture, props: [clamp], holds: { right: clamp.subject } });
  const contexts: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWorkHeld>[] = [
    held,
    { ...held, params: { ...params, position } },
  ];
  for (const context of contexts) {
    reads = 0;
    const done: ReturnType<typeof prepareHeldToolWorkAction> = prepareHeldToolWorkAction(context);
    assert.ok(done.success, JSON.stringify(done.success ? [] : done.errors));
    assert.equal(done.value.drives.length, 1, "the pad drive is published");
    assert.equal(done.value.decisive, "actuated", "the policy names actuation decisive");
    assert.ok(reads > 0, "the drive reads its site");
  }

  const refusals: readonly [string, IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWorkHeld>][] = [
    ["custody", motionActionContext(body, params, { posture, props: [clamp] })],
    ["reach", {
      ...held,
      params: {
        ...params,
        position: { ...position, pose: { ...position.pose, position: { x: 2, y: 0, z: 0 } } },
      },
    }],
  ];
  for (const [label, context] of refusals) {
    reads = 0;
    const refused: ReturnType<typeof prepareHeldToolWorkAction> = prepareHeldToolWorkAction(context);
    assert.ok(!refused.success, `${label}: the custody refusal fails the action`);
    assert.equal(refused.errors.length, 1, `${label}: only the custody finding is reported`);
    assert.equal(reads, 0, `${label}: the drive is skipped`);
  }
});
