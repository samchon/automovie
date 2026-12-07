import type { IAutoMovieMotionMeetingRole } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_MEETING_KINDS } from "./HUMAN_MEETING_KINDS";
import { motionHumanMeetingKind } from "./motionHumanMeetingKind";

describe("motionHumanMeetingKind", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);

  function roleAt(
    name: string,
    subject: string,
    z: number,
    yaw: number,
  ): IAutoMovieMotionMeetingRole {
    const posture = {
      ...context.entry.posture,
      root: { x: 0, y: context.entry.posture.root.y, z },
      yaw,
    };
    const pose = display(posture);
    const bones = body.poseResolution.resolveMap(pose);
    return {
      name,
      subject,
      body,
      posture: { root: posture.root, yaw },
      bones,
      entry: { posture, pose },
    };
  }

  test("places symmetric hand meetings midway between equal bodies, enforces same-side handshakes, and refuses out-of-reach gaps", () => {
    const kind = motionHumanMeetingKind(context, HUMAN_MEETING_KINDS.lowFive, {
      kind: "lowFive",
      hold: 0.4,
      roles: [
        { name: "initiator", subject: "alice", side: "right" },
        { name: "responder", subject: "bob", side: "left" },
      ],
    });
    assert.equal(kind.name, "lowFive:initiator=right,responder=left:0.4");

    const alice = roleAt("initiator", "alice", 0, 0);
    const bob = roleAt("responder", "bob", 0.7, 180);
    assert.ok(kind.surfaces !== undefined);
    const surfaces = kind.surfaces([alice, bob]);
    assert.ok(vclose(surfaces.initiator!.point, surfaces.responder!.point, 1e-12));
    assert.ok(nclose(surfaces.initiator!.point.z, 0.35, 1e-6));
    assert.deepEqual(surfaces.initiator!.normal, { x: 0, y: 1, z: 0 });
    assert.deepEqual(surfaces.responder!.normal, { x: 0, y: -1, z: 0 });

    const timing = kind.timing(alice, { initiator: surfaces.initiator!.point });
    assert.ok(timing.ready > 0);
    assert.equal(timing.stroke, timing.ready);
    assert.ok(nclose(timing.relax - timing.stroke, 0.4, 1e-12));

    // Handshake refuses mismatched left/right hand sides.
    const mismatchedShake = motionHumanMeetingKind(
      context,
      HUMAN_MEETING_KINDS.handshake,
      {
        kind: "handshake",
        roles: [
          { name: "initiator", subject: "alice", side: "right" },
          { name: "responder", subject: "bob", side: "left" },
        ],
      },
    );
    assert.ok(mismatchedShake.surfaces !== undefined);
    assert.throws(
      () => mismatchedShake.surfaces!([alice, bob]),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "roles",
    );

    // Out-of-reach separation refuses with kind "reach".
    assert.throws(
      () => kind.surfaces!([alice, roleAt("responder", "bob", 3.5, 180)]),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.kind === "reach",
    );
  });
});
