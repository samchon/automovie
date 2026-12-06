import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysicsCache,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPrepared,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A performer binds once to sparse and complete displayed bone reads.
 *
 * Scenarios:
 *
 * 1. A requested hand omits its ancestors and remains fixed after the caller
 *    edits the request. Repeated samples give fresh bones.
 * 2. Baked windows layer in bake order. Playback excludes an intermediate
 *    window's end and includes the final window's end.
 * 3. An unknown performer refuses at binding. Existing pose and bone readers
 *    refuse at sampling. A bake naming an unknown subject refuses its window.
 * 4. Duplicate requests share a display sample, hand-only bones stay private,
 *    and callers can replay the same seconds in any order.
 * 5. Contact membership uses the requested second even beyond the pose clamp.
 *    Boundary ties preserve the ordinary end and the point window's own order.
 * 6. A moving prop and two sites share one authored frame and material sample.
 *    An empty demand exposes empty lists and a missing subject or site refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the bone demand, result ownership, film clock and refusal boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Constructs performances with typed baked windows and reads their public view. The windows record their local samples without starting a solver.
 * @evidence contracts/development/testing.md#independent-expectations The first window shifts the root by one metre plus local seconds. The second doubles the preceding X and adds three metres plus local seconds. The prop's X is its requested second and the slide adds half that second. Geometry comparisons use 1e-8 metres. Only the exact source contact fractions determine membership and events.
 */
export async function test_motions_perform_displayed_performer(): Promise<void> {
  const subject: string = "actor";
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const propFrames: number[] = [];
  const materialReads: number[] = [];
  const travelReads: number[] = [];
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const slide: IAutoMovieAffordance = {
    id: "slide",
    kind: "slider",
    extent: null,
    frame: {
      translation: { x: 2, y: 0, z: 0 },
      rotation: origin.rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const marker: IAutoMovieAffordance = {
    ...slide,
    id: "marker",
    kind: "surface",
    frame: { ...slide.frame, translation: { x: 0, y: 1, z: 0 } },
  };
  const input: IAutoMovieMotionHumanPerformance.IInput = {
    seed: "displayed-performer",
    performers: [
      {
        subject,
        body,
        at: { x: 2, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [
      {
        subject: "prop",
        frame: origin,
        points: {},
        affordances: [slide, marker],
        motion(t): IAutoMovieRigidTransform {
          propFrames.push(t);
          return { ...origin, position: { x: t, y: 0, z: 0 } };
        },
        poseAt(t, state) {
          materialReads.push(t);
          return {
            affordances: [
              {
                ...slide,
                frame: {
                  ...slide.frame,
                  translation: { x: 2 + (state.slide ?? 0), y: 0, z: 0 },
                },
              },
              marker,
            ],
          };
        },
        tracks: [
          {
            articulation: "slide",
            start: 0,
            travel(t): number {
              travelReads.push(t);
              return t / 2;
            },
          },
        ],
      },
    ],
    composition: AutoMovieMotionHumanChain.subject(subject).play({
      name: "stand",
      template: (context): IAutoMovieMotionHumanPrepared => {
        const stand: IAutoMovieMotionHumanPrepared =
          AutoMovieMotionHumanEveryday.stand(context);
        return {
          ...stand,
          contacts: [
            ...stand.contacts,
            {
              kind: "plant",
              part: "leftFoot",
              start: 0.5,
              end: 1,
              support: { kind: "ground" },
            },
            {
              kind: "bear",
              part: "rightHand",
              start: 1,
              end: 1,
              support: { kind: "prop", subject: "prop", point: "slide" },
            },
          ],
        };
      },
      params: { hold: 1.5 },
    }).node,
  };
  const base: IAutoMovieMotionHumanPerformance.IView =
    new AutoMovieMotionHumanPerformance(input);
  const samples: number[] = [];
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance(input, [
      windowOf(false, 0.25, 1, 1, 1),
      windowOf(true, 0.5, 1.5, 2, 3),
    ]);
  const performer: IAutoMovieMotionHumanPerformance.IDisplayedPerformer =
    performance.preparePerformer(subject);
  assert.equal(performer.body, body);
  const requested: AutoMovieHumanoidBone[] = ["rightHand"];
  const sparse: ReturnType<typeof performer.prepareBones> =
    performer.prepareBones(requested);
  const complete: ReturnType<typeof performer.prepareBones> =
    performer.prepareBones();
  const bones: ReturnType<typeof performance.bones> =
    performance.bones(subject);
  requested[0] = "leftHand";
  assert.deepEqual(samples, [], "preparation samples no baked windows");

  const overlap: IAutoMovieResolvedBones = sparse(0.75);
  assert.deepEqual(samples, [0.5, 0.25], "one sample per covering window");
  const hand: number = AutoMovieEngineBoneIndex.rightHand;
  const hips: number = AutoMovieEngineBoneIndex.hips;
  const baseBones: ReturnType<typeof base.bones> = base.bones(subject);
  const basePose: ReturnType<typeof base.pose> = base.pose(subject);
  const cases: ReadonlyArray<readonly [number, number, number]> = [
    [0.75, 2, 6.25],
    [0.125, 1, 0],
    [0.25, 1, 1],
    [0.5, 2, 5.5],
    [1, 2, 3.5],
    [1.5, 2, 4],
    [0.75, 2, 6.25],
  ];
  for (const [t, factor, offset] of cases) {
    const only: IAutoMovieResolvedBones = sparse(t);
    const full: IAutoMovieResolvedBones = complete(t);
    const convenience: IAutoMovieResolvedBones = bones(t);
    assert.deepEqual(
      only.flatMap((bone) => bone?.bone ?? []),
      ["rightHand"],
    );
    assert.ok(full[hips], "complete demand includes the hand's ancestor");
    assert.notEqual(only, overlap, "each read owns its bone array");
    assert.notEqual(only[hand], overlap[hand], "each read owns its hand frame");
    const original: IAutoMovieResolvedBone = baseBones(t)[hand]!;
    const rootX: number = basePose(t).root!.translation.x;
    const x: number = original.worldPosition.x + (factor - 1) * rootX + offset;
    for (const displayed of [only[hand], full[hand], convenience[hand]]) {
      assert.ok(displayed);
      assert.ok(
        vclose(displayed.worldPosition, { ...original.worldPosition, x }),
      );
      assert.ok(qclose(displayed.worldRotation, original.worldRotation));
    }
  }

  const batchBones: AutoMovieHumanoidBone[] = ["hips"];
  const batchSites: string[] = ["marker", "slide"];
  const result = performance.frame({
    people: [
      { subject, pose: true, contacts: true, bones: batchBones },
      {
        subject,
        posture: true,
        handSurfaces: [{ side: "right", surface: "grip" }],
      },
      { subject, handSurfaces: [{ side: "right", surface: "grip" }] },
    ],
    props: [
      { subject: "prop", frame: true, sites: batchSites },
      { subject: "prop", state: true, sites: ["slide"] },
    ],
  });
  assert.ok(result.success);
  const read: IAutoMovieMotionHumanPerformance.IDisplayReader = result.value;
  batchBones[0] = "leftHand";
  batchSites[0] = "changed";
  const [planted, instant] = read.contacts.slice(-2);
  assert.ok(planted && instant);
  assert.equal(planted.start, 0.75);
  assert.equal(instant.start, 1.5);
  const grip = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "grip",
  );
  const before = [
    samples.length,
    propFrames.length,
    materialReads.length,
    travelReads.length,
  ];
  const first = read(0.75);
  const end = read(1.5);
  const outside = read(1.75);
  const replay = read(0.75);
  assert.deepEqual(samples.slice(before[0]), [0.5, 0.25, 1, 1, 0.5, 0.25]);
  for (const [reads, count] of [
    [propFrames, before[1]!],
    [materialReads, before[2]!],
    [travelReads, before[3]!],
  ] as const)
    assert.deepEqual(reads.slice(count), [0.75, 1.5, 1.5, 0.75]);
  const actor = first.people[0]!;
  assert.equal(actor, first.people[1]);
  assert.equal(actor, first.people[2]);
  assert.notEqual(actor, replay.people[0]);
  assert.deepEqual(first, replay);
  assert.ok(actor.posture);
  assert.deepEqual(
    actor.bones?.flatMap((bone) => bone?.bone ?? []),
    ["hips"],
  );
  assert.equal(actor.handSurfaces?.length, 1);
  const displayedGrip = AutoMovieMotionHumanHandFrame.prepareAt(
    performance,
    subject,
    "right",
    "grip",
  );
  assert.deepEqual(displayedGrip(first.time), actor.handSurfaces[0]);
  assert.ok(
    AutoMovieEngineVector3.distance(
      actor.handSurfaces![0]!.point,
      grip(actor.pose!).point,
    ) < 1e-8,
  );
  const plant = actor.contacts?.active.find((pair) => pair.window === planted);
  assert.equal(plant?.effector.geometry.type, "point");
  assert.equal(plant?.support.geometry.type, "unavailable");
  assert.equal(
    actor.contacts?.events.find(
      (event) => event.event.contact.window === planted,
    )?.event.contact,
    plant,
  );
  assert.deepEqual(
    end.people[0]?.contacts?.events
      .filter(
        (event) =>
          event.event.contact.window === planted ||
          event.event.contact.window === instant,
      )
      .map((event) => event.event.type),
    ["end", "start", "end"],
  );
  const pair = end.people[0]?.contacts?.events.find(
    (event) => event.event.contact.window === instant,
  )?.event.contact;
  assert.equal(pair?.support.geometry.type, "frame");
  assert.equal(pair?.supportFrame, end.props[0]?.sites?.[1]);
  assert.equal(outside.time, 1.5);
  assert.equal(outside.requestedTime, 1.75);
  assert.deepEqual(outside.people[0]?.contacts, { active: [], events: [] });
  const prop = first.props[0]!;
  assert.equal(prop, first.props[1]);
  assert.ok(Math.abs(prop.frame!.position.x - 0.75) < 1e-8);
  assert.ok(
    AutoMovieEngineVector3.distance(prop.sites![0]!.position, {
      x: 0.75,
      y: 1,
      z: 0,
    }) < 1e-8,
  );
  assert.ok(
    AutoMovieEngineVector3.distance(prop.sites![1]!.position, {
      x: 3.125,
      y: 0,
      z: 0,
    }) < 1e-8,
  );
  assert.equal(prop.state?.length, 1);
  assert.ok(Math.abs(prop.state![0]! - 0.375) < 1e-8);
  const empty = performance.frame({
    people: [{ subject, bones: [], handSurfaces: [] }],
  });
  assert.ok(empty.success);
  assert.deepEqual(empty.value(0.75).people[0], {
    subject,
    time: 0.75,
    bones: [],
    handSurfaces: [],
  });
  for (const [demand, kind, value] of [
    [{ people: [{ subject: "ghost" }] }, "participant", "ghost"],
    [{ props: [{ subject: "ghost" }] }, "participant", "ghost"],
    [{ props: [{ subject: "prop", sites: ["ghost"] }] }, "affordance", "ghost"],
  ] as const) {
    const refusal = performance.frame(demand);
    assert.equal(refusal.success, false);
    if (!refusal.success)
      assert.deepEqual([refusal.kind, refusal.value], [kind, value]);
  }

  const ghostPose: ReturnType<typeof performance.pose> =
    performance.pose("ghost");
  const ghostBones: ReturnType<typeof performance.bones> =
    performance.bones("ghost");
  for (const read of [
    () => performance.preparePerformer("ghost"),
    () => ghostPose(0.75),
    () => ghostBones(0.75),
  ]) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      read,
    );
    assert.deepEqual(
      [refusal?.kind, refusal?.axis, refusal?.value, refusal?.feasible],
      [
        "participant",
        "performer",
        "ghost",
        { kind: "alternatives", values: [subject] },
      ],
    );
  }
  await assert.rejects(
    () =>
      performance.simulate(
        { start: 0, end: 0.25, subjects: ["ghost"] },
        { kind: "kinematic" },
      ),
    (error: unknown) =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "window.subjects" &&
      error.value === "ghost",
  );

  /** A baked root transform with observable coverage and local seconds. */
  function windowOf(
    last: boolean,
    start: number,
    end: number,
    factor: number,
    offset: number,
  ): BakedWindow {
    const duration: number = end - start;
    const rate: number = 120;
    const steps: number = duration * rate;
    return {
      record: {
        window: { start, end, subjects: [subject] },
        mode: { kind: "simulated" },
        simulation: {
          input: {
            duration,
            rate,
            gravity: { x: 0, y: -9.81, z: 0 },
            floor: 0,
            floorBounds: {
              min: { x: -10, z: -10 },
              max: { x: 10, z: 10 },
              thickness: 1,
            },
            bodies: [],
            impulses: [],
            checkpointEvery: steps,
            yieldEvery: steps,
            maximumSteps: steps,
            maximumSegments: 1,
          },
          cache: new AutoMovieEnginePhysicsCache(
            `window-${start}`,
            rate,
            duration,
          ),
          recomputedSteps: 0,
          tracking: [],
          trackingAt: () => [],
        },
      },
      owned: () => () => "dynamic",
      end,
      last,
      performers: [
        {
          subject,
          profile: body.profile,
          frame(t: number): Record<string, IAutoMoviePhysicalSegmentState> {
            samples.push(t);
            return {
              hips: {
                position: { x: offset + t, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                velocity: { x: 1, y: 0, z: 0 },
                angularVelocity: { x: 0, y: 0, z: 0 },
              },
            };
          },
          read(kinematic, frame): IAutoMoviePose {
            const root: NonNullable<IAutoMoviePose["root"]> = kinematic.root!;
            return {
              ...kinematic,
              root: {
                ...root,
                translation: {
                  ...root.translation,
                  x: factor * root.translation.x + frame.hips!.position.x,
                },
              },
            };
          },
        },
      ],
    };
  }
}

type BakedWindow = NonNullable<
  ConstructorParameters<typeof AutoMovieMotionHumanPerformance>[1]
>[number];
