import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBaseClimbRope,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ropeFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/ropeFixture";

/**
 * A straight, fixed incline is outside the vertical rope course.
 *
 * Scenarios:
 * 1. An entered hanging pose and its fixed bar tip together, carrying the
 *    displayed hand sockets and the opposite sides of the foot lock.
 * 2. A short move in either direction fails at the line's orientation in
 *    both measurement and placement, even with room at each end.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the support state, geometry and rejection boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Stages the displayed hanging entry through Base and reads the same refusal from the public measuring and placing commands.
 * @evidence contracts/development/testing.md#independent-expectations Rotates the fixture's centreline and the displayed entry by a known angle, then measures actual socket positions, the foot straddle and the requested end stations against that line.
 */
export async function test_motions_authoring_base_climb_rope_refuses_incline(): Promise<void> {
  const { at, body, rope, line, route, placed, continued, grip, tolerance } =
    await ropeFixture();
  const { entry }: IAutoMovieMotionHumanActionContext = continued(
    placed(at, route),
  );
  const pitch: number = 4;
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  })(pitch);
  const guide: IAutoMovieVector3 = {
    x: 0,
    y: Math.cos((pitch * Math.PI) / 180),
    z: Math.sin((pitch * Math.PI) / 180),
  };
  const tilted: IAutoMovieMotionHumanProp = {
    ...rope,
    frame: { position: tipped(rope.frame.position), rotation: turn },
  };
  const root: IAutoMoviePose["root"] = entry.pose.root;
  assert.ok(root !== null);
  const pose: IAutoMoviePose = {
    ...entry.pose,
    root: {
      ...root,
      translation: tipped(root.translation),
      rotation: AutoMovieEngineQuaternion.multiply(turn, root.rotation),
    },
  };
  const hanging: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [tilted],
      base: entry.base,
      supports: entry.supports,
      pose,
      posture: {
        ...entry.posture,
        root: tipped(entry.posture.root),
        pitch: entry.posture.pitch + pitch,
        limbs: {},
      },
    },
  );
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    hanging.entry.pose,
  );
  const hands: readonly IAutoMovieVector3[] = [
    grip("left", bones),
    grip("right", bones),
  ];
  const left: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.leftToes]!.worldPosition;
  const right: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightToes]!.worldPosition;
  const lock: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    left, right,
  )(0.5);
  assert.ok(left.x > line.x && right.x < line.x);
  const sockets: readonly IAutoMovieVector3[] = [...hands, lock];
  for (const socket of sockets)
    assert.ok(vclose(
      socket, AutoMovieEngineVector3.addScaled(line, guide, station(socket)),
      tolerance,
    ));
  for (const part of [
    "leftHand",
    "rightHand",
    "leftFoot",
    "rightFoot",
  ] as const) {
    assert.ok(entry.supports.some(
      (contact) => contact.part === part && contact.support.kind === "prop" &&
        contact.support.subject === tilted.subject &&
        contact.support.affordance === route.line.site,
    ));
  }

  const phases = AutoMovieMotionHumanPhases.sequence(hanging, {
    phases: [{ name: "course", length: 7, fixed: true, event: false }],
  });
  const halfLength: number = tilted.affordances![0]!.length! / 2;
  for (const rise of [-route.rise, route.rise]) {
    for (const socket of [...hands, left, right])
      assert.ok(Math.abs(station(socket) + rise / guide.y) < halfLength);
    const climb: IAutoMovieMotionHumanBaseClimbRope = { ...route, rise };
    const measured = AutoMovieMotionHumanBase.measureClimb(hanging, {
      route: climb,
    });
    assert.ok(!measured.success);
    assert.equal(measured.kind, "affordance");
    assert.equal(measured.axis, "route.line");
    assert.equal(measured.reason, "the named bar is not vertical");
    assert.throws(
      () => AutoMovieMotionHumanBase.climb(hanging, {
        route: climb,
        phases,
        start: "start",
        end: "end",
      }),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === measured.kind && error.axis === measured.axis &&
        error.reason === measured.reason,
    );
  }

  function tipped(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      line,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(point, line),
      ),
    );
  }

  function station(point: IAutoMovieVector3): number {
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(point, line),
      guide,
    );
  }
}
