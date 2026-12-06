import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBalanceWalk,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin authored beam and staged line footfalls to their material frame.
 *
 * Scenarios:
 *
 * 1. A beam walk and a staged line walk open on both feet and land at 0.75
 *    and 1.5 seconds. The line row includes a lower second footprint.
 * 2. On the beam both landings remain planted during the terminal hold,
 *    including when sampled in reverse order. The whole take passes the audit.
 * 3. Reversing the two footfalls refuses on the out-of-order landing.
 */
export async function test_motions_exercise_balance_walk_plan(): Promise<void> {
  await checkFootwork();
  await checkSupport();
}

async function checkFootwork(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const [support, dip] of [
    ["beam", 0],
    ["line", 0.01],
  ] as const) {
    const on: IAutoMovieMotionHumanProp = fixture(support);
    const entry = motionActionContext(body, {}, { at: on.frame.position });
    const params: AutoMovieMotionHumanBalanceWalk.IFootwork = steps(
      body,
      entry.entry.pose,
      on,
      dip,
    );
    const context = motionActionContext(body, params, {
      at: on.frame.position,
      props: [on],
    });
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanBalanceWalk.lineWalk(context);
    TestValidator.equals(
      `${support} decisive event`,
      plan.decisive,
      "footfall1",
    );
    TestValidator.predicate(
      `${support} phase clock`,
      nclose(plan.end, 2) &&
        nclose(plan.events.find(({ name }) => name === "footfall1")!.time, 0.75) &&
        nclose(plan.events.find(({ name }) => name === "footfall2")!.time, 1.5),
    );
    TestValidator.equals(
      `${support} support ownership and transfer order`,
      plan.contacts.map(({ part, kind, support: owner }) => ({
        part,
        kind,
        owner,
      })),
      (["leftFoot", "leftFoot", "rightFoot", "rightFoot"] as const).map(
        (part) => ({
          part,
          kind: "plant" as const,
          owner: { kind: "prop" as const, subject: support },
        }),
      ),
    );
    TestValidator.predicate(
      `${support} planted windows`,
      plan.contacts.length === 4 &&
        [[0, 0.25], [0.75, 2], [0, 0.75], [1.5, 2]].every(([start, end], i) =>
          nclose(plan.contacts[i]!.start * plan.end, start!) &&
          nclose(plan.contacts[i]!.end * plan.end, end!),
        ),
    );
    TestValidator.equals(
      `${support} reversed landing`,
      refusal(() =>
        AutoMovieMotionHumanBalanceWalk.lineWalk({
          ...context,
          params: { ...params, steps: [params.steps[1]!, params.steps[0]] },
        }),
      ),
      ["parameter", "steps[1].time"],
    );
    const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
      seed: "balance-walk",
      performers: [
        {
          subject: "walker",
          body,
          at: on.frame.position,
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [on],
      composition: AutoMovieMotionHumanChain.subject("walker").play({
        name: "balanceWalk",
        anchor: "crossing",
        template: AutoMovieMotionHumanBalanceWalk.lineWalk,
        params,
      }).node,
    });
    const pose: (t: number) => IAutoMoviePose = take.pose("walker");
    for (const [i, time] of [
      [1, 1.5],
      [0, 0.75],
    ] as const) {
      const step: AutoMovieMotionHumanBalanceWalk.IFootfall = params.steps[i]!;
      const mark: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        on.frame.position,
        step.target.position,
      );
      TestValidator.predicate(
        `${support} footprint ${i + 1} lands and holds`,
        nclose(take.time({ of: "crossing", event: `footfall${i + 1}` }), time) &&
          vclose(ball(body, pose(1.75), step.side), mark, AutoMovieEngineFilmTolerance.SITE) &&
          vclose(ball(body, pose(time), step.side), mark, AutoMovieEngineFilmTolerance.SITE),
      );
    }
    if (support === "beam") assertTakeClean("raised beam crossing", take);
  }
}

/**
 * Pin the keyed stance and the pole's bilateral entry custody.
 *
 * Scenarios:
 *
 * 1. A keyed pause retains both beam contacts and the named correction.
 * 2. A pause with both contacts ending before the action ends refuses.
 * 3. A pole in both entry hands stays held through the walk. A pole in only
 *    one hand refuses before the template returns a plan.
 */
async function checkSupport(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const on: IAutoMovieMotionHumanProp = fixture("beam");
  const pole: IAutoMovieMotionHumanProp = { ...fixture("pole"), fixed: false };
  const entry = motionActionContext(body, {}, { at: on.frame.position });
  const keyed: AutoMovieMotionHumanBalanceWalk.IKeyed = {
    type: "keyed",
    on: on.subject,
    phases: PHASES,
    contacts: (["left", "right"] as const).map((side) => ({
      effector: { type: "foot", side, point: "ball" },
      target: landing(body, entry.entry.pose, on, side, 0, 0),
    })),
    keys: [
      {
        time: "firstLift",
        posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} },
        stop: true,
      },
    ],
  };
  const braced = motionActionContext(body, keyed, {
    at: on.frame.position,
    props: [on],
  });
  const plan: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanBalanceWalk.lineWalk(braced);
  TestValidator.equals(
    "two retained contacts on the beam and a standing exit",
    { contacts: plan.contacts, ends: plan.ends },
    {
      contacts: (["leftFoot", "rightFoot"] as const).map((part) => ({
        part,
        kind: "plant" as const,
        socket: "ball" as const,
        start: 0,
        end: 1,
        support: { kind: "prop" as const, subject: "beam" },
      })),
      ends: { kind: "standing" },
    },
  );
  TestValidator.predicate(
    "keyed support publishes the silent phase's correction at 0.25 s",
    nclose(plan.events.find(({ name }) => name === "firstLift")!.time, 0.25),
  );
  TestValidator.equals(
    "a gap in support refuses",
    refusal(() =>
      AutoMovieMotionHumanBalanceWalk.lineWalk({
        ...braced,
        params: {
          ...keyed,
          contacts: keyed.contacts.map((contact) => ({
            ...contact,
            end: "firstLand",
          })),
        },
      }),
    ),
    ["parameter", "contacts"],
  );

  const params: AutoMovieMotionHumanBalanceWalk.IFootwork = {
    ...steps(body, entry.entry.pose, on, 0),
    pole: pole.subject,
  };
  const options = { at: on.frame.position, props: [on, pole] };
  const held: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanBalanceWalk.lineWalk(
      motionActionContext(body, params, {
        ...options,
        holds: { left: pole.subject, right: pole.subject },
      }),
    );
  TestValidator.equals(
    "both pole grips remain active throughout",
    held.contacts.filter(({ kind }) => kind === "grip"),
    (["leftHand", "rightHand"] as const).map((part) => ({
      part,
      kind: "grip" as const,
      start: 0,
      end: 1,
      support: { kind: "prop" as const, subject: "pole" },
    })),
  );
  TestValidator.equals(
    "pole custody and stance are retained at the terminal cut",
    {
      hands: held.holds.map(({ prop, side, start }) => [prop, side, start]),
      cut: held.interrupts.balanceWalk,
    },
    {
      hands: [
        ["pole", "left", 0],
        ["pole", "right", 0],
      ],
      cut: [
        {
          window: { start: 1, end: 1 },
          kind: "inertialize",
          entry: 0,
          keep: ["stanceFoot", "grip"],
        },
      ],
    },
  );
  TestValidator.equals(
    "one hand cannot supply the bilateral pole grip",
    refusal(() =>
      AutoMovieMotionHumanBalanceWalk.lineWalk(
        motionActionContext(body, params, {
          ...options,
          holds: { left: pole.subject },
        }),
      ),
    ),
    ["affordance", "prop"],
  );
}

function steps(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  prop: IAutoMovieMotionHumanProp,
  dip: number,
): AutoMovieMotionHumanBalanceWalk.IFootwork {
  return {
    type: "footwork",
    on: prop.subject,
    phases: PHASES,
    lift: 0.035,
    steps: [
      {
        side: "left",
        leave: "firstLift",
        time: "firstLand",
        target: landing(body, pose, prop, "left", 0.08, 0),
      },
      {
        side: "right",
        time: "secondLand",
        target: landing(body, pose, prop, "right", 0.08, dip),
      },
    ],
  };
}

function landing(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  prop: IAutoMovieMotionHumanProp,
  side: AutoMovieHumanSide,
  forward: number,
  dip: number,
): IAutoMovieRigidTransform {
  const local: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    ball(body, pose, side),
    prop.frame.position,
  );
  return {
    position: { ...local, y: local.y - dip, z: local.z + forward },
    rotation: prop.frame.rotation,
  };
}

function ball(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const socket = body.surfaces.sockets[side === "left"
    ? "ballLeft"
    : "ballRight"];
  const bone: IAutoMovieResolvedBone =
    body.poseResolution.resolveMap(
      pose,
    )[AutoMovieEngineBoneIndex[socket.bone]]!;
  return AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, socket.point),
  );
}

function fixture(subject: string): IAutoMovieMotionHumanProp {
  return {
    subject,
    frame: {
      position: { x: 0.6, y: 0.18, z: 0.4 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    fixed: true,
  };
}

function refusal(run: () => unknown): readonly (string | undefined)[] {
  const error: AutoMovieMotionHumanRefusal | null =
    captureRefusal(AutoMovieMotionHumanRefusal, run);
  return [error?.kind, error?.axis];
}

const PHASES: readonly IAutoMovieMotionHumanPhases.IPhase[] = [
  { name: "ready", length: 0.25, still: true, event: false },
  { name: "firstLift", length: 0.5, fixed: true, event: false },
  { name: "firstLand", length: 0.75, fixed: true },
  { name: "secondLand", length: 0.5, still: true },
];
