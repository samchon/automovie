import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { syntheticHumanPlan } from "../../../../../test/src/support/motions/synthetic/syntheticHumanPlan";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanMeetingMesh } from "./prepareHumanMeetingMesh";

describe("prepareHumanMeetingMesh", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {}, {
    subject: "alice",
    partners: [
      {
        subject: "bob",
        body,
        plan: syntheticHumanPlan({ duration: 2, posture: motionActionContext(body, {}).entry.posture }),
      },
    ],
  });
  const key = { body, bones: context.body.poseResolution.resolveMap(context.entry.pose) };

  function groupMeeting(
    origin: { x: number; y: number; z: number },
    roles: readonly { name: string; subject: string }[],
  ) {
    return {
      kind: "handshake",
      frame: { origin, yaw: 0 },
      contacts: {},
      instants: { ready: 0.2, stroke: 0.5, relax: 1.5 },
      roles,
      solid: true,
    };
  }

  test("adapts a group meeting mesh across distinct performers and places roles in the meeting frame", () => {
    const meshed = prepareHumanMeetingMesh(context, {
      type: "group",
      roles: ["lead", "follow"],
      meeting: groupMeeting(
        { x: 2, y: 0, z: 3 },
        [
          { name: "lead", subject: "alice" },
          { name: "follow", subject: "bob" },
        ],
      ),
      keys: { lead: key, follow: key },
      contacts: [
        {
          a: { role: "lead", bone: "rightHand" },
          b: { role: "follow", bone: "leftHand" },
        },
      ],
    });

    assert.ok("lead" in meshed.roles && "follow" in meshed.roles);
    assert.ok(
      vclose(
        meshed.roles.lead!.limbs.rightArm!.point,
        meshed.roles.follow!.limbs.leftArm!.point,
        0.02,
      ),
    );
  });

  test("refuses duplicate role names, duplicate group subjects, and self-contacts", () => {
    assert.throws(
      () =>
        prepareHumanMeetingMesh(context, {
          type: "group",
          roles: ["lead", "lead"],
          meeting: groupMeeting({ x: 0, y: 0, z: 0 }, [{ name: "lead", subject: "alice" }]),
          keys: { lead: key },
          contacts: [],
        }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "roles",
    );
    assert.throws(
      () =>
        prepareHumanMeetingMesh(context, {
          type: "group",
          roles: ["lead", "follow"],
          meeting: groupMeeting(
            { x: 0, y: 0, z: 0 },
            [
              { name: "lead", subject: "alice" },
              { name: "follow", subject: "alice" },
            ],
          ),
          keys: { lead: key, follow: key },
          contacts: [],
        }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "roles[1]",
    );
    assert.throws(
      () =>
        prepareHumanMeetingMesh(context, {
          type: "group",
          roles: ["lead", "follow"],
          meeting: groupMeeting(
            { x: 0, y: 0, z: 0 },
            [
              { name: "lead", subject: "alice" },
              { name: "follow", subject: "bob" },
            ],
          ),
          keys: { lead: key, follow: key },
          contacts: [
            {
              a: { role: "lead", bone: "leftHand" },
              b: { role: "lead", bone: "rightHand" },
            },
          ],
        }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "contacts[0]",
    );
  });
});
