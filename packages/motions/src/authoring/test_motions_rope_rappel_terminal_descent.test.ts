import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRopeDescend,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanRopeRope } from "../internal/locomotion/traversal/humanRopeRope";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A held braking grip carries a simulated rope descent into a floor landing.
 *
 * Scenarios:
 * 1. An already held single-hand mount lowers each locked foot onto the floor.
 * 2. The grip stays on its material station until both floor plants take over.
 * 3. The following action enters standing with the same displayed feet.
 * 4. A zero lowering speed or using the single-hand entry for a fast-rope slide is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the entry, material grip and standing handoff.
 * @evidence contracts/development/testing.md#behavioral-verification Places real mounting and rope actions through Chain and Performance and reads the displayed sockets and ground contacts.
 * @evidence contracts/development/testing.md#independent-expectations Uses an authored line and horizontal floor, the actual entering station and measured floor bearing at the next action.
 */
export async function test_motions_rope_rappel_terminal_descent(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const line: IAutoMovieVector3 = { x: 0, y: 1.7, z: 0.28 };
  const rope: IAutoMovieMotionHumanProp = {
    subject: "rope",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    fixed: true,
    affordances: [
      testAffordance(
        "line",
        "bar",
        line,
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
        { length: 3.4 },
      ),
    ],
  };
  const subject: string = "climber";
  const params: IAutoMovieMotionHumanRopeDescend = {
    kind: "descend",
    rope: rope.subject,
    line: "line",
    style: "rappel",
    speed: 0.35,
  };
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "terminal-rope-descent",
    performers: [{
      subject, body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [rope],
    composition: AutoMovieMotionHumanChain.subject(subject).play({
      name: "mount", params: {},
      template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "course", length: 7, fixed: true, event: false }],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: AutoMovieMotionHumanBase.climb(context, {
            route: {
              type: "rope", line: { type: "site", entity: rope.subject, site: "line" },
              rise: 0.04,
            },
            phases, start: "start", end: "end", hands: ["right"],
          }),
          parts: [],
        });
      },
    }).play({ name: "rappel", params, template: humanRopeRope }).play({
      name: "stand", params: {},
      template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "stand", length: 0.3, fixed: true, event: false }],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases, base: AutoMovieMotionHumanBase.entered(context, { phases }), parts: [],
        });
      },
    }).node,
  });
  const [, descent, next] = take.segments(subject);
  assert.ok(descent !== undefined && next !== undefined);
  assert.equal(descent.context.entry.base.kind, "hanging");
  assert.equal(next.context.entry.base.kind, "standing");
  assert.ok(
    next.context.entry.feet.left.planted && next.context.entry.feet.right.planted,
  );

  const pose: (t: number) => IAutoMovieResolvedBones = take.bones(subject);
  const grip = AutoMovieMotionHumanObject.prepareGrip(body, { side: "right" });
  const start: IAutoMovieResolvedBones = pose(descent.offset);
  const held: IAutoMovieVector3 = grip(start).position;
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  assert.ok(Math.hypot(held.x - line.x, held.z - line.z) <= tolerance);
  assert.ok(
    vclose(grip(pose(descent.offset - 0.02)).position, held, tolerance),
  );

  const { contacts, end } = descent.motion;
  const braking = contacts.filter(({ kind }) => kind === "grip");
  assert.equal(braking.length, 1);
  const brake = braking[0]!;
  assert.equal(brake.part, "rightHand");
  assert.equal(brake.start, 0);
  assert.ok(brake.end < 1);
  const release: number = brake.end * end;
  for (const ratio of [0.8, 0.2, 0.6, 0])
    assert.ok(vclose(grip(pose(descent.offset + ratio * release)).position, held, tolerance));

  const left = ground("left");
  const right = ground("right");
  assert.ok(
    0 < left.start && left.start < right.start && right.start < brake.end,
  );
  const failures: string[] = [];
  for (const side of ["left", "right"] as const) {
    const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
    const readers = (["heel", "toe"] as const).map(readSocket);
    const planted: IAutoMovieMotionHumanPreparedContact = side === "left"
      ? left
      : right;
    assert.ok(planted.socket === "heel" || planted.socket === "ball");
    const pivot = readSocket(planted.socket);
    const earlier: IAutoMovieResolvedBones = pose(descent.offset - 0.02);
    const bearing: IAutoMovieResolvedBones = pose(
      descent.offset + end * (planted.start + brake.end) / 2,
    );
    const landed: IAutoMovieResolvedBones = pose(next.offset);
    const following: IAutoMovieResolvedBones = pose(next.offset + 0.2);
    const heights: number[] = readers.map((read): number => read(landed).y);
    if (Math.abs(Math.min(...heights)) > tolerance)
      failures.push(`${side} floor soles have heights ${heights.join(", ")} m`);
    for (const read of readers) {
      if (!(read(start).y > tolerance) || !vclose(read(earlier), read(start), tolerance))
        failures.push(`${side} sole changes its held entry: ${JSON.stringify([read(earlier), read(start)])}`);
    }
    const placed: IAutoMovieVector3 = pivot(bearing);
    const final: IAutoMovieVector3 = pivot(landed);
    if (Math.abs(placed.y) > tolerance || !vclose(placed, final, tolerance) || !vclose(pivot(following), final, tolerance))
      failures.push(`${side} bearing ${planted.socket} drifts: ${JSON.stringify([placed, final, pivot(following)])}`);

    function readSocket(part: "heel" | "ball" | "toe"): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
      const socket = body.surfaces.sockets[`${part}${suffix}`];
      const locate = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        socket,
      );
      const index: number = AutoMovieEngineBoneIndex[socket.bone];
      return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => locate(
        bones[index]!,
      );
    }
  }
  assert.deepEqual(failures, []);
  assert.throws(
    () =>
      humanRopeRope({ ...descent.context, params: { ...params, speed: 0 } }),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "speed",
  );
  assert.throws(
    () =>
      humanRopeRope({
        ...descent.context,
        params: { ...params, style: "fastRope", distance: 0.04 },
      }),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "hands",
  );

  function ground(side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedContact {
    const window = contacts.find(({ part, support }) =>
      part === `${side}Foot` && support.kind === "ground");
    assert.ok(window !== undefined && window.end === 1);
    return window;
  }
}
