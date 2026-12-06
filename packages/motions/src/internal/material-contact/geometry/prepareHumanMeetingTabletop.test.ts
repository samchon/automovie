import type { IAutoMovieMotionMeetingKind } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanMeetingTabletop } from "./prepareHumanMeetingTabletop";

describe("prepareHumanMeetingTabletop", () => {
  const baseKind: IAutoMovieMotionMeetingKind = {
    name: "armWrestle",
    roles: ["first", "second"],
    contacts: () => [],
  };

  test("canonicalizes antipodal clasp quaternions to the same key, opposes palm normals, and refuses unseated participants", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const roles = [
      {
        role: "first" as const,
        subject: "a",
        side: "right" as const,
        elbow: { prop: "table", point: "padA" },
      },
      {
        role: "second" as const,
        subject: "b",
        side: "right" as const,
        elbow: { prop: "table", point: "padB" },
      },
    ];

    const posClasp = prepareHumanMeetingTabletop(
      ctx,
      {
        kind: "armWrestle",
        roles,
        clasp: {
          type: "world",
          transform: {
            position: { x: 0, y: 0.78, z: 0 },
            rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
          },
        },
      },
      baseKind,
    );
    const negClasp = prepareHumanMeetingTabletop(
      ctx,
      {
        kind: "armWrestle",
        roles,
        clasp: {
          type: "world",
          transform: {
            position: { x: 0, y: 0.78, z: 0 },
            rotation: { x: 0, y: -Math.SQRT1_2, z: 0, w: -Math.SQRT1_2 },
          },
        },
      },
      baseKind,
    );
    assert.equal(posClasp.name, negClasp.name);

    const surfaces = posClasp.surfaces!();
    assert.ok(
      vclose(
        surfaces.first!.normal,
        {
          x: -surfaces.second!.normal.x,
          y: -surfaces.second!.normal.y,
          z: -surfaces.second!.normal.z,
        },
        1e-12,
      ),
    );

    assert.throws(
      () =>
        posClasp.tabletop!(
          [
            { name: "first", subject: "a", body, seated: false },
            { name: "second", subject: "b", body, seated: true },
          ],
          { start: 0, ready: 0.3, stroke: 0.8, relax: 1.4, end: 2.0 },
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "roles.first",
    );
  });
});
