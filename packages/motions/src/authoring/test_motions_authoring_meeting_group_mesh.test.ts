import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { syntheticHumanPlan } from "../../../../tooling/test-runner/src/support/motions/synthetic/syntheticHumanPlan";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Preserve a closed contact graph when adapting three performers' key pose.
 *
 * Scenarios:
 *
 * 1. Replace the middle reference body with a different body. Match its
 *    spine length and keep all three joint offsets in a rotated meeting.
 * 2. Refuse a contact on a role outside the cast on its endpoint's role axis.
 * 3. Refuse a contact that joins a performer to itself on the edge's axis.
 * 4. Hold two hips at fixed places and form new offsets in the three-role
 *    contact cycle without moving the anchored joints off those places.
 * 5. Refuse more than one anchor for the same joint.
 */
export function test_motions_authoring_meeting_group_mesh(): void {
  const reference: IAutoMovieMotionHumanBody = motionHumanBody("f-average");
  const target: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const roles: IAutoMovieMotionHumanMeeting.IGroupMesh["roles"] = [
    "lead",
    "middle",
    "outside",
  ];
  const hip: number = AutoMovieEngineBoneIndex.hips;
  const spine: number = AutoMovieEngineBoneIndex.spine;
  const filmTolerance: number = 1e-3;
  const drawKey = reference.poseResolution.prepareBones(["hips", "spine"]);
  const pose: IAutoMovieMotionHumanMeeting.IGroupMesh["pose"] = {
    lead: refAt({ x: -0.61, y: 0, z: -0.42 }),
    middle: refAt({ x: 0.52, y: 0.03, z: -0.35 }),
    outside: refAt({ x: 0.06, y: 0.01, z: 0.65 }),
  };
  const contacts: readonly IAutoMovieMotionHumanMeeting.IGroupMeshContact[] = [
    { a: { role: "lead", bone: "hips" }, b: { role: "middle", bone: "hips" } },
    {
      a: { role: "middle", bone: "hips" },
      b: { role: "outside", bone: "hips" },
    },
    { a: { role: "outside", bone: "hips" }, b: { role: "lead", bone: "hips" } },
  ];
  const input: IAutoMovieMotionHumanMeeting.IGroupMesh = {
    type: "group",
    meeting: {
      kind: "hold",
      frame: { origin: { x: 2, y: 0, z: 1 }, yaw: 90 },
      contacts: {},
      instants: { ready: 0, stroke: 0, relax: 0 },
      roles: roles.map((role) => ({ name: role, subject: role })),
      solid: true,
    },
    roles,
    pose,
    contacts,
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    reference,
    {},
    {
      subject: "lead",
      partners: [
        {
          subject: "middle",
          body: target,
          plan: syntheticHumanPlan({ duration: 1 }),
        },
        {
          subject: "outside",
          body: reference,
          plan: syntheticHumanPlan({ duration: 1 }),
        },
      ],
    },
  );
  const result: IAutoMovieMotionHumanMeeting.IMeshed =
    AutoMovieMotionHumanMeeting.mesh(context, input);
  const expectedLength: number = AutoMovieEngineVector3.distance(
    target.rest[hip]!,
    target.rest[spine]!,
  );
  TestValidator.predicate(
    "the middle spine length changes to the target body's rest length",
    nclose(
      AutoMovieEngineVector3.distance(
        result.roles.middle!.joints[hip]!,
        result.roles.middle!.joints[spine]!,
      ),
      expectedLength,
      filmTolerance,
    ) &&
      !nclose(
        AutoMovieEngineVector3.distance(
          reference.rest[hip]!,
          reference.rest[spine]!,
        ),
        expectedLength,
        filmTolerance,
      ),
  );
  for (const { a, b } of contacts) {
    const expected: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      pose[a.role]!.bones[hip]!.worldPosition,
      pose[b.role]!.bones[hip]!.worldPosition,
    );
    TestValidator.predicate(
      `${a.role} and ${b.role} keep their key offset under the 90 degree turn`,
      vclose(
        AutoMovieEngineVector3.subtract(
          result.roles[a.role]!.joints[hip]!,
          result.roles[b.role]!.joints[hip]!,
        ),
        { x: expected.z, y: expected.y, z: -expected.x },
        filmTolerance,
      ),
    );
  }
  assertRefusal("absent", "contacts[0].b.role");
  assertRefusal("lead", "contacts[0]");

  const placed: Readonly<Record<string, IAutoMovieVector3>> = {
    lead: pose.lead!.bones[hip]!.worldPosition,
    middle: AutoMovieEngineVector3.add(pose.middle!.bones[hip]!.worldPosition, {
      x: 0.035,
      y: 0,
      z: 0,
    }),
    outside: AutoMovieEngineVector3.add(
      pose.outside!.bones[hip]!.worldPosition,
      {
        x: 0,
        y: 0,
        z: -0.02,
      },
    ),
  };
  const anchors: readonly IAutoMovieMotionHumanMeeting.IGroupMeshAnchor[] = [
    { role: "lead", bone: "hips", point: placed.lead! },
    { role: "middle", bone: "hips", point: placed.middle! },
  ];
  const fitted: IAutoMovieMotionHumanMeeting.IMeshed =
    AutoMovieMotionHumanMeeting.mesh(context, {
      ...input,
      anchors,
      contacts: contacts.map(({ a, b }) => ({
        a,
        b,
        offset: AutoMovieEngineVector3.subtract(
          placed[a.role]!,
          placed[b.role]!,
        ),
      })),
    });
  for (const role of roles) {
    const expected: IAutoMovieVector3 = placed[role]!;
    TestValidator.predicate(
      `${role} reaches its place in the new contact cycle`,
      vclose(
        fitted.roles[role]!.joints[hip]!,
        { x: 2 + expected.z, y: expected.y, z: 1 - expected.x },
        2 * filmTolerance,
      ),
    );
  }
  assertParameter("anchors[1]", () =>
    AutoMovieMotionHumanMeeting.mesh(context, {
      ...input,
      anchors: [anchors[0]!, anchors[0]!],
    }),
  );

  function refAt(at: IAutoMovieVector3): IAutoMovieMotionHumanMeeting.IMeshKey {
    return {
      body: reference,
      bones: drawKey.map({
        skeleton: reference.skeleton.id,
        root: {
          translation: at,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        joints: [],
      }),
    };
  }

  function assertRefusal(role: string, axis: string): void {
    assertParameter(axis, () =>
      AutoMovieMotionHumanMeeting.mesh(context, {
        ...input,
        contacts: [{ a: contacts[0]!.a, b: { role, bone: "hips" } }],
      }),
    );
  }

  function assertParameter(axis: string, run: () => unknown): void {
    let failure: unknown = undefined;
    try {
      run();
    } catch (error) {
      failure = error;
    }
    TestValidator.predicate(
      `refuse malformed geometry on ${axis}`,
      failure instanceof AutoMovieMotionHumanRefusal &&
        failure.kind === "parameter" &&
        failure.axis === axis,
    );
  }
}
