import { AutoMovieArchetypeLadder } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBaseClimbLadder,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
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

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Descend from the displayed holds of a fixed ladder without an upper landing.
 *
 * Scenarios:
 * 1. Each grip mode ascends one rung, then descends using the same entry bars.
 *    Each transfer leaves three contacts, and both feet settle on the floor.
 * 2. Measurement and placement agree on the minimum seconds. A shorter
 *    window, an extra rung or a missing entered grip refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the grip modes, physical handoff, terminal stance and refusal boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Places two public Base.climb commands in one performance and checks displayed bones, contact windows and public refusals.
 * @evidence contracts/development/testing.md#independent-expectations The ladder's lower foothold has one rung beneath it, the four-beat pattern preserves three contacts, and the floor fixes the terminal sole heights.
 */
export async function test_motions_authoring_base_climb_descent(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const subject: string = "climber";
  const ladder: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "ladder",
    AutoMovieArchetypeLadder.create({
      kind: "fixed",
      rungs: 5,
      spacing: 0.3,
      width: 0.41,
      rungDiameter: 0.03,
    }),
    { at: { x: 0, y: 0, z: 0.35 }, yaw: 180, fixed: true },
  );
  for (const grips of ["rungs", "rails"] as const) {
    const down: IAutoMovieMotionHumanBaseClimbLadder = {
      type: "ladder",
      ladder: ladder.subject,
      grips,
      rungs: -1,
    };
    const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
      seed: "ladder-descent",
      performers: [
        {
          subject,
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [ladder],
      composition: AutoMovieMotionHumanChain.subject(subject)
        .play({ name: "ascend", params: { ...down, rungs: 1 }, template: climb })
        .play({ name: "descend", params: down, template: climb }).node,
    });
    const [up, descent]: readonly IAutoMovieMotionHumanSegment[] = take.segments(
      subject,
    );
    assert.ok(up && descent);
    const { context, motion }: IAutoMovieMotionHumanSegment = descent;
    const initial: readonly IAutoMovieMotionHumanPreparedContact[] = motion.contacts.filter(
      ({ start }): boolean => start === 0,
    );
    assert.equal(initial.length, 4);
    for (const { part, support } of initial) {
      const inherited: IAutoMovieMotionHumanPreparedContact | undefined = up.motion.contacts.find(
        (hold): boolean => hold.part === part && hold.end === 1,
      );
      assert.deepEqual(support, inherited?.support);
    }

    const shown: ReturnType<typeof take.bones> = take.bones(subject);
    for (const part of [
      "leftFoot",
      "rightFoot",
      "leftHand",
      "rightHand",
    ] as const) {
      const index: number = AutoMovieEngineBoneIndex[part];
      assert.ok(AutoMovieEngineVector3.distance(
        shown(up.end - 1e-5)[index]!.worldPosition,
        shown(up.end + 1e-5)[index]!.worldPosition,
      ) <= AutoMovieEngineFilmTolerance.JUMP, part);
      const release: number = cue(motion, `${part}Release1`);
      const placed: number = cue(motion, `${part}Contact1`);
      assert.ok(release < placed);
      const middle: number = (release + placed) / (2 * motion.end);
      const support: readonly IAutoMovieMotionHumanPreparedContact[] = motion.contacts.filter(
        ({ start, end }): boolean => start <= middle && middle < end,
      );
      assert.equal(support.length, 3);
      assert.ok(support.every((one): boolean => one.part !== part));
    }
    assert.equal(motion.ends?.kind, "standing");
    const terminal: readonly IAutoMovieMotionHumanPreparedContact[] = motion.contacts.filter(
      ({ end }): boolean => end === 1,
    );
    assert.deepEqual(
      terminal.map(({ part }) => part).sort((a, b) => a.localeCompare(b)),
      ["leftFoot", "rightFoot"],
    );
    assert.ok(
      terminal.every(({ support }): boolean => support.kind === "ground"),
    );
    assert.ok(cue(motion, "ground") <= cue(motion, "handsOff"));
    for (const name of [
      "heelLeft",
      "ballLeft",
      "heelRight",
      "ballRight",
    ] as const) {
      const socket = body.surfaces.sockets[name];
      const at: IAutoMovieVector3 = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
        shown(take.end)[AutoMovieEngineBoneIndex[socket.bone]]!,
      );
      assert.ok(
        Math.abs(at.y) <= AutoMovieEngineFilmTolerance.SITE,
        `${name} stands at ${at.y} m`,
      );
    }

    const measure = AutoMovieMotionHumanBase.measureClimb(context, {
      route: down,
    });
    assert.ok(measure.success, measure.success ? undefined : measure.reason);
    const short = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "short", length: measure.duration / 2, fixed: true }],
    });
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanBase.climb(context, {
          route: down,
          phases: short,
          start: "start",
          end: "end",
        }),
    );
    assert.equal(refusal?.axis, "end");
    assert.ok(refusal.feasible?.kind === "range" &&
      Math.abs((refusal.feasible.minimum ?? 0) - measure.duration) <= 1e-9);
    const beyond = AutoMovieMotionHumanBase.measureClimb(context, {
      route: { ...down, rungs: -2 },
    });
    assert.ok(!beyond.success && beyond.axis === "route.rungs");
    const from = context.entry.from;
    assert.ok(from);
    const missing = AutoMovieMotionHumanBase.measureClimb(
      {
        ...context,
        entry: {
          ...context.entry,
          from: {
            ...from,
            motion: {
              ...from.motion,
              contacts: from.motion.contacts.filter(
                ({ part }): boolean => part !== "leftHand",
              ),
            },
          },
        },
      },
      { route: down },
    );
    assert.ok(!missing.success && missing.axis === "base");

  }
}

/** Place one climb within its measured window and a short terminal hold. */
function climb(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseClimbLadder>,
): IAutoMovieMotionHumanPrepared {
  const route: IAutoMovieMotionHumanBaseClimbLadder = context.params;
  const measure = AutoMovieMotionHumanBase.measureClimb(context, { route });
  assert.ok(measure.success, measure.success ? undefined : measure.reason);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "course", length: measure.duration, fixed: true },
      { name: "settled", length: 0.1, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.climb(context, {
      route,
      phases,
      start: "course",
      end: "settled",
    }),
    parts: [],
  });
}

/** Read the exact second of one declared course event. */
function cue(motion: IAutoMovieMotionHumanPrepared, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = motion.events.find(
    (one): boolean => one.name === name,
  );
  assert.ok(event, name);
  return event.time;
}
