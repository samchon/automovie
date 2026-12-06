import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBase } from "./AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The base commands hold the base an act was entered on for the act's
 * phases, and refuse an act whose entry is on another base.
 *
 * Scenarios, on the average man and the smallest woman:
 *
 * 1. `entered` lasts the phases' duration, returns the entry posture itself
 *    at every second and reports the entry's supports over the whole act.
 * 2. `stand` lasts the phases' duration, keeps the entry heading, plants
 *    both feet over the whole act, and moves with the performer: standing
 *    1 m left and 2 m ahead moves its root by exactly that.
 * 3. Reads repeated, out of order and shuffled give the same posture at the
 *    same second.
 * 4. Each of `stand`, `seat`, `kneel` and `lie` on an entry of another base
 *    is refused as `base` on axis `base`, with the one base it accepts as the
 *    alternative and a one-sentence fix; each accepts its own base.
 * 5. `settle` holds the entry until it opens, reaches the posture placed by
 *    its frame (a quarter turn and a translation, computed by hand) when it
 *    closes, passes its one via point at the window's middle, leaves the
 *    entry at rest, and refuses a window that closes before it opens.
 * 6. `settle` preserves its incoming world velocity at the opening, and a
 *    moving platform carries the reached posture without pulling a body at
 *    rest when the window opens.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each held property and each refused entry.
 * @evidence contracts/development/testing.md#behavioral-verification Builds bases on typed synthetic contexts and reads the plans and refusals.
 * @evidence contracts/development/testing.md#independent-expectations Durations come from the phases, the translation from the two stand points, and the accepted base from the command called.
 */
export async function test_motions_authoring_base(): Promise<void> {
  for (const name of ["m-average", "f-small"] as const) {
    const body = await humanFixtureBody(name);
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { yaw: 30 },
    );
    const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
      context,
      { approach: 0.5, hold: 0.3 },
    );

    function observe(
      base: IAutoMovieMotionHumanPreparedPart,
      owner = context,
      supplied?: (time: number) => IAutoMovieMotionFrameSample,
    ) {
      const motion = AutoMovieMotionHumanAuthoring.prepare(owner, {
        phases,
        base,
        parts: [],
      });
      const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
      const frames = motion.inputs.map(({ target, delay }) =>
        supplied ?? AutoMovieMotionHumanFrame.prepareSample(owner, { target, ...(delay === undefined ? {} : { delay }) }));
      return {
        end: motion.end,
        contacts: motion.contacts,
        posture: (time: number) =>
          read(
            time,
            frames.map((frame) => frame(time)),
            undefined,
            owner.entry.posture,
          ),
      };
    }

    // 1. The entered base.
    const entered = observe(
      AutoMovieMotionHumanBase.entered(context, { phases }),
    );
    TestValidator.predicate(
      `${name}: the entered base lasts the phases`,
      nclose(entered.end, phases.end),
    );
    TestValidator.predicate(
      `${name}: the entered base holds the entry posture`,
      [0, phases.end / 2, phases.end].every(
        (s: number): boolean => vclose(entered.posture(s).root, context.entry.posture.root) && nclose(entered.posture(s).yaw, context.entry.posture.yaw),
      ),
    );
    TestValidator.equals(
      `${name}: the entered base stands on the entry's supports`,
      entered.contacts.map((c) => [c.part, c.start, c.end]),
      context.entry.supports.map((s) => [s.part, 0, 1]),
    );

    // 2. The standing base.
    const stood = observe(AutoMovieMotionHumanBase.stand(context, { phases }));
    TestValidator.predicate(
      `${name}: the standing base lasts the phases`,
      nclose(stood.end, phases.end),
    );
    TestValidator.predicate(
      `${name}: the standing base keeps the entry heading`,
      nclose(stood.posture(0).yaw, 30),
    );
    TestValidator.equals(
      `${name}: the standing base plants both feet throughout`,
      stood.contacts.map((c) => [c.part, c.kind, c.start, c.end]),
      [
        ["leftFoot", "plant", 0, 1],
        ["rightFoot", "plant", 0, 1],
      ],
    );
    const offset: IAutoMovieVector3 = { x: 1, y: 0, z: 2 };
    const translated = motionActionContext(body, {}, { yaw: 30, at: offset });
    const moved = observe(
      AutoMovieMotionHumanBase.stand(translated, { phases }),
      translated,
    );
    const here: IAutoMovieVector3 = stood.posture(0).root;
    TestValidator.predicate(
      `${name}: the standing base moves with the performer`,
      vclose(moved.posture(0).root, {
        x: here.x + offset.x,
        y: here.y + offset.y,
        z: here.z + offset.z,
      }),
    );

    // 3. Pure sampling.
    const seconds: number[] = [0.7, 0.1, 0.4, 0.1, 0.7];
    const reads: IAutoMovieMotionHumanPosture[] = seconds.map((s: number) =>
      stood.posture(s),
    );
    TestValidator.predicate(
      `${name}: repeated and shuffled reads agree`,
      JSON.stringify(reads[0]) === JSON.stringify(reads[4]) &&
        JSON.stringify(reads[1]) === JSON.stringify(reads[3]),
    );

    // 4. Refusals and acceptance.
    function on(kind: IAutoMovieMotionHumanBase.Kind): IAutoMovieMotionHumanActionContext {
      const base: IAutoMovieMotionHumanBase =
        kind === "seated" ? { kind: "seated" } : { kind };
      return { ...context, entry: { ...context.entry, base } };
    }
    function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
      return captureRefusal(AutoMovieMotionHumanRefusal, run);
    }
    const commands = [
      ["stand", "standing", AutoMovieMotionHumanBase.stand],
      ["seat", "seated", AutoMovieMotionHumanBase.seat],
      ["kneel", "kneeling", AutoMovieMotionHumanBase.kneel],
      ["lie", "lying", AutoMovieMotionHumanBase.lie],
    ] as const;
    // 5. Settling into a posture expressed in a frame.
    const frame: IAutoMovieRigidTransform = {
      position: { x: 2, y: 0.5, z: -1 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    };
    const posture: IAutoMovieMotionHumanPosture = {
      ...context.entry.posture,
      root: { x: 0.1, y: 0.9, z: 0.2 },
      yaw: 10,
      pitch: 0,
      roll: 0,
    };
    const over: IAutoMovieVector3 = { x: 1, y: 2.5, z: 0 };
    const settling = AutoMovieMotionHumanBase.settle(context, {
      phases,
      posture,
      frame: { type: "world", transform: frame },
      via: [
        {
          type: "world",
          transform: { position: over, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
      start: "start",
      end: "contact",
    });
    const settled = observe(settling);
    const opening: number = phases.time("start");
    const closing: number = phases.time("contact");
    TestValidator.predicate(
      `${name}: settle holds the entry before it opens`,
      vclose(settled.posture(opening).root, context.entry.posture.root),
    );
    // A quarter turn about +Y carries the local root (0.1, 0.9, 0.2) to
    // (0.2, 0.9, -0.1); the frame then adds its position, and the heading
    // adds 90 degrees to the posture's 10.
    const landed: IAutoMovieMotionHumanPosture = settled.posture(closing);
    TestValidator.predicate(
      `${name}: settle reaches the posture in its frame`,
      vclose(landed.root, { x: 2.2, y: 1.4, z: -1.1 }) &&
        nclose(landed.yaw, 100, 1e-6),
    );
    TestValidator.predicate(
      `${name}: settle passes the via point at its knot`,
      vclose(settled.posture((opening + closing) / 2).root, over),
    );
    const path = settling.tracks.find(
      (track) => track.type === "root" && track.input === "settle",
    );
    TestValidator.predicate(
      `${name}: settle leaves the entry at rest`,
      path?.type === "root" && path.position.degree > 0 &&
        [0, 1, 2].every((axis) =>
          nclose(path.position.coefficients[axis * (path.position.degree + 1) + 1]!, 0, 1e-12),
        ),
    );
    const backwards: IAutoMovieMotionHumanRefusal | null = refusal(() =>
      AutoMovieMotionHumanBase.settle(context, {
        phases,
        posture,
        frame: { type: "world", transform: frame },
        start: "contact",
        end: "start",
      }),
    );
    TestValidator.predicate(
      `${name}: settle refuses a window that closes before it opens`,
      backwards !== null &&
        backwards.kind === "parameter" &&
        backwards.axis === "to" &&
        !backwards.fix.includes(". "),
    );

    // The first coefficient after the constant is the root's exact entry
    // derivative. The unit world frame makes the track axes the world axes.
    const velocity = 0.8;
    const carried = motionActionContext(
      body,
      {},
      {
        yaw: 30,
        velocity: { x: velocity, y: 0, z: 0 },
      },
    );
    const incoming = AutoMovieMotionHumanBase.settle(carried, {
      phases,
      posture,
      frame: {
        type: "world",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      start: "start",
      end: "contact",
    });
    const root = incoming.tracks.find(
      (track) => track.type === "root" && track.input !== undefined,
    );
    TestValidator.predicate(
      `${name}: the set-down inherits the incoming world velocity`,
      root?.type === "root" && root.position.degree > 0 &&
        nclose(root.position.coefficients[1]!, velocity, 1e-9),
    );

    // The platform translates at constant speed in world X. Its analytical
    // frame and rates are the same ones supplied to the prepared evaluator.
    const still = { x: 0, y: 0, z: 0 };
    const platformFrame = (time: number): IAutoMovieRigidTransform => ({
      ...frame,
      position: { ...frame.position, x: frame.position.x + velocity * time },
    });
    const sample = (time: number): IAutoMovieMotionFrameSample => ({
      transform: platformFrame(time),
      velocity: { x: velocity, y: 0, z: 0 },
      angularVelocity: still,
      acceleration: still,
    });
    const platform = motionActionContext(
      body,
      {},
      {
        yaw: 30,
        props: [
          { subject: "platform", points: {}, frame, motion: platformFrame },
        ],
      },
    );
    const setDown = observe(
      AutoMovieMotionHumanBase.settle(platform, {
        phases,
        posture,
        frame: { type: "root", entity: "platform" },
        start: "start",
        end: "contact",
      }),
      platform,
      sample,
    );
    TestValidator.predicate(
      `${name}: the moving platform does not pull the root at the opening`,
      vclose(setDown.posture(1e-5).root, platform.entry.posture.root, 1e-7),
    );
    for (const time of [closing, phases.end - 1 / 120])
      TestValidator.predicate(
        `${name}: the landed posture rides the moving platform at ${time} s`,
        vclose(setDown.posture(time).root, { x: 2.2 + velocity * time, y: 1.4, z: -1.1 }),
      );

    for (const [command, accepted, build] of commands) {
      const other: IAutoMovieMotionHumanBase.Kind =
        accepted === "standing" ? "seated" : "standing";
      const found: IAutoMovieMotionHumanRefusal | null = refusal(() =>
        build(on(other), { phases }),
      );
      TestValidator.predicate(
        `${name}: ${command} refuses an entry ${other}`,
        found !== null &&
          found.kind === "base" &&
          found.axis === "base" &&
          found.value === other &&
          JSON.stringify(found.feasible) ===
            JSON.stringify({ kind: "alternatives", values: [accepted] }) &&
          found.fix.length > 0 &&
          !found.fix.includes(". "),
      );
      TestValidator.predicate(
        `${name}: ${command} accepts an entry ${accepted}`,
        nclose(
          observe(build(on(accepted), { phases }), on(accepted)).end,
          phases.end,
        ),
      );
    }
  }
}
