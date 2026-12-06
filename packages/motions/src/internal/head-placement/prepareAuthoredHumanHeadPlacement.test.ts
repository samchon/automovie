import type {
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWork,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanHeadPlacement } from "./prepareAuthoredHumanHeadPlacement";

test("tries each tip attitude once on an overlapping key and never solves its free fit twice", async () => {
  // Two performers with the same rigid trunk, neck and head stand on the
  // same spot, so the forehead reaches the partner's forehead with no motion
  // but the two skulls overlap. The free fit is exact; the overlap sends the
  // key to its two attitude trials, which the locked joints cannot clear.
  const body = await humanFixtureBody("m-average");
  const fixed: IAutoMovieMotionHumanLimits.IRange = { minimum: 0, maximum: 0 };
  const locked: IAutoMovieMotionHumanLimits.IJoint = { flexion: fixed, abduction: fixed, twist: fixed };
  const rigid = AutoMovieMotionHumanBody.narrow(body, {
    spine: locked,
    chest: locked,
    upperChest: locked,
    neck: locked,
    head: locked,
  });
  const entry: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const rest: readonly [number, number, number] = [0, 0, 0];
  const posture: IAutoMovieMotionHumanPosture = {
    ...entry,
    joints: { ...entry.joints, spine: rest, chest: rest, upperChest: rest, neck: rest, head: rest },
  };
  const work: IAutoMovieMotionHumanWork[] = [];
  const context = {
    ...motionActionContext(rigid, {}, {
      posture,
      partners: [
        {
          subject: "partner",
          body: rigid,
          plan: { end: 2, events: [], contacts: [], posture: () => posture },
        },
      ],
    }),
    work: (item: IAutoMovieMotionHumanWork): void => {
      work.push(item);
    },
  };
  const phases = AutoMovieMotionHumanPhases.of(context, { approach: 0.4, hold: 0.4, release: 0.4 });
  assert.throws(
    () =>
      prepareAuthoredHumanHeadPlacement(context, {
        phases,
        start: "start",
        time: "contact",
        holdEnd: "release",
        end: "end",
        goal: {
          effector: { type: "head", point: "forehead" },
          target: { type: "site", entity: "partner", site: "forehead" },
          align: "contact",
        },
      }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.axis === "goal.target" &&
      error.message.includes("the head colliders still overlap"),
  );
  const solves: string[] = work
    .filter(({ operation }) => operation.startsWith("AutoMovieEngineMotionChain."))
    .map(({ operation }) => operation);
  // One free fit for the contact key, then one solve per attitude. No free
  // fit follows a missed attitude.
  assert.deepEqual(solves, [
    "AutoMovieEngineMotionChain.reach",
    "AutoMovieEngineMotionChain.reachAttitude",
    "AutoMovieEngineMotionChain.reachAttitude",
  ]);
});
