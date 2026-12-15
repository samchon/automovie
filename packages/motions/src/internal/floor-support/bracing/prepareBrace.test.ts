import { nclose } from "@automovie/config";
import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { prepareHumanFootSockets } from "../../foot-support/prepareHumanFootSockets";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareBrace } from "./prepareBrace";

test("a brace lands on the ball before settling into a fixed stagger", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const set: number = 0.8;
  const plan: IHumanPlan = requireMotionValue(
    prepareBrace(motionActionContext(body, {}), {
      set,
      end: 1.5,
      kind: "impact",
      toward: undefined,
    }),
  );
  const pivot: IAutoMovieMotionHumanContactWindow | undefined =
    plan.contacts.find(
      (contact: IAutoMovieMotionHumanContactWindow): boolean =>
        contact.kind === "pivot" && contact.socket === "ball",
    );
  assert.ok(pivot);
  assert.ok(pivot.part === "leftFoot" || pivot.part === "rightFoot");
  assert.equal(pivot.support.kind, "ground");
  const landing: number = pivot.start * plan.end;
  assert.ok(landing > 0 && landing < set);
  assert.ok(nclose(pivot.end * plan.end, set));
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const sockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, pivot.part === "leftFoot" ? "left" : "right");
  function sole(t: number): IAutoMovieMotionHumanFoot.ISocket[] {
    return sockets(body.poseResolution.resolveMap(display(plan.posture(t))));
  }
  const planted: IAutoMovieMotionHumanFoot.ISocket[] = sole(set);
  const ball: IAutoMovieVector3 = planted[1]!.point;
  // At a stop the first-order term vanishes. Halving the time to
  // touchdown leaves at most a quarter of the vertical distance.
  const height: number = sole(landing)[1]!.point.y;
  const frame: number = 1 / 240;
  const above: number = sole(landing - frame)[1]!.point.y - height;
  const nearer: number = sole(landing - frame / 2)[1]!.point.y - height;
  assert.ok(above > 0 && nearer <= above / 4, `landing: ${nearer} of ${above}`);
  assert.ok(
    sole(set / 2).every(
      (socket: IAutoMovieMotionHumanFoot.ISocket): boolean =>
        socket.point.y > ball.y + AutoMovieCoreFilmTolerance.SITE,
    ),
  );
  // The ball stays fixed while the heel comes down. Read backwards through
  // touchdown and revisit the hold on either side of a possible cut.
  for (let i: number = 0; i <= 24; ++i) {
    const t: number = set - (set - landing) * i / 24;
    assert.ok(
      AutoMovieCoreVector3.distance(sole(t)[1]!.point, ball) <=
        AutoMovieCoreFilmTolerance.SLIP,
      `ball slipped at ${t} s`,
    );
  }
  for (const t of [plan.end, 1 - frame, 1, 1 + frame, set]) {
    const held: IAutoMovieMotionHumanFoot.ISocket[] = sole(t);
    for (const [i, socket] of held.entries())
      assert.ok(
        AutoMovieCoreVector3.distance(socket.point, planted[i]!.point) <=
          AutoMovieCoreFilmTolerance.SLIP,
        `${socket.socket} slipped at ${t} s`,
      );
  }
});
