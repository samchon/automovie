import {
  AutoMovieCoreBoneIndex,
  AutoMovieCorePhysics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartKeepClear,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanJointRom } from "../../body-kinematics/prepareHumanJointRom";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareKeepClear } from "./prepareKeepClear";

describe("prepareKeepClear", async () => {
  const bodies: readonly IAutoMovieMotionHumanBody[] = await Promise.all([
    humanFixtureBody("m-average"),
    humanFixtureBody("f-small"),
  ]);

  test("a head that clears an edge stays, and one that lacks a millimetre gives little", () => {
    for (const body of bodies) {
      const context: IAutoMovieMotionHumanActionContext = motionActionContext(
        body,
        {},
      );
      const before: IShown = show(context)(1);
      const passed: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
        prepareKeepClear(
          context,
          clock(context),
          under(before.crown + GAP + 1e-9),
          "operands[0]",
        ),
      );
      assert.deepEqual(passed.tracks, []);
      const lower: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
        prepareKeepClear(
          context,
          clock(context),
          under(before.crown + GAP - 1e-3),
          "operands[0]",
        ),
      );
      assert.ok(lower.tracks.length !== 0);
      for (const [bone, angles] of joints(show(context, lower)(1).posture))
        angles.forEach((angle: number, axis: number): void =>
          assert.ok(
            Math.abs(angle - (before.posture.joints[bone]?.[axis] ?? 0)) < 2,
            `${bone} turns for a millimetre`,
          ),
        );
    }
  });

  test("the head stays the gap below a low edge from its coming to its passing", () => {
    for (const body of bodies) {
      const context: IAutoMovieMotionHumanActionContext = motionActionContext(
        body,
        {},
      );
      const phases: IAutoMovieMotionHumanPhases<Instant> = clock(context);
      const still: number = show(context)(0).crown;
      const edge: number = still - 0.35;
      const read: ReturnType<typeof show> = show(
        context,
        requireMotionValue(
          prepareKeepClear(context, phases, under(edge), "operands[0]"),
        ),
      );
      for (const t of frames(phases.time("pass"), phases.time("rise")))
        assert.ok(edge - read(t).crown > GAP - TOLERANCE, `at ${t} s`);
      assert.ok(Math.abs(read(0).crown - still) < TOLERANCE);
      assert.ok(Math.abs(read(phases.end).crown - still) < TOLERANCE);
    }
  });

  test("the feet hold their frames and no joint leaves its range while the body goes down", () => {
    for (const body of bodies) {
      const context: IAutoMovieMotionHumanActionContext = motionActionContext(
        body,
        {},
      );
      const phases: IAutoMovieMotionHumanPhases<Instant> = clock(context);
      const before: IShown = show(context)(0);
      const read: ReturnType<typeof show> = show(
        context,
        requireMotionValue(
          prepareKeepClear(
            context,
            phases,
            under(before.crown - 0.35),
            "operands[0]",
          ),
        ),
      );
      const rom: ReturnType<typeof prepareHumanJointRom> =
        prepareHumanJointRom(body);
      for (const t of frames(0, phases.end)) {
        const { bones, posture }: IShown = read(t);
        for (const foot of ["leftFoot", "rightFoot"] as const) {
          const slip: number = AutoMovieCoreVector3.distance(
            place(bones, foot),
            place(before.bones, foot),
          );
          assert.ok(slip < TOLERANCE, `${foot} slips ${slip} m at ${t} s`);
        }
        for (const [bone, angles] of joints(posture))
          assert.ok(
            rom(bone)(angles) <=
              rom(bone)(before.posture.joints[bone] ?? [0, 0, 0]) + 0.05,
            `${bone} at ${t} s`,
          );
      }
    }
  });

  test("an edge no posture passes under is refused by what it lacks", () => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      bodies[0]!,
      {},
    );
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(
      prepareKeepClear(context, clock(context), under(0.05), "operands[3]"),
    );
    assert.equal(finding.kind, "reach");
    assert.equal(finding.axis, "operands[3]");
    assert.ok(
      (finding.value as readonly { path: string; amount: number }[]).some(
        ({ path, amount }): boolean =>
          path === "operands[3].props.obstacle" && amount > 0,
      ),
    );
  });

  test("a gap that is negative or no number is refused", () => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      bodies[0]!,
      {},
    );
    for (const gap of [-0.01, NaN, Infinity])
      assert.equal(
        readMotionFinding(
          prepareKeepClear(
            context,
            clock(context),
            { ...under(2), gap },
            "operands[3]",
          ),
        ).axis,
        "operands[3].props.gap",
      );
  });

  test("an opening whose height is negative or no number is refused", () => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      bodies[0]!,
      {},
    );
    for (const height of [-0.01, NaN, Infinity])
      assert.equal(
        readMotionFinding(
          prepareKeepClear(
            context,
            clock(context),
            {
              ...under(2),
              obstacle: {
                type: "opening",
                opening: {
                  id: "door",
                  at: { x: 0, y: 0, z: 0 },
                  across: { x: 1, y: 0, z: 0 },
                  width: 1,
                  height,
                },
              },
            },
            "operands[3]",
          ),
        ).axis,
        "operands[3].props.obstacle.opening.height",
      );
  });

  test("a bar across the forehead is passed without a touch", () => {
    const body: IAutoMovieMotionHumanBody = bodies[0]!;
    const head: IAutoMovieVector3 = place(
      show(motionActionContext(body, {}))(0).bones,
      "head",
    );
    const bar: IAutoMoviePhysicalShape = {
      id: "bar",
      material: "metal",
      kind: "box",
      halfExtents: { x: 1, y: 0.015, z: 0.015 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const prop: IAutoMovieMotionHumanProp = {
      subject: "bar",
      frame: {
        position: { x: 0, y: head.y + 0.1, z: head.z + 0.08 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      shapes: [bar],
    };
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { props: [prop] },
    );
    const phases: IAutoMovieMotionHumanPhases<Instant> = clock(context);
    const gap: number = 0.02;
    const read: ReturnType<typeof show> = show(
      context,
      requireMotionValue(
        prepareKeepClear(
          context,
          phases,
          {
            regions: ["forehead", "crown"],
            obstacle: { type: "entity", entity: "bar" },
            gap,
            start: "pass",
            end: "rise",
          },
          "operands[0]",
        ),
      ),
    );
    const placed = prepareHumanCollidersPlaced(body, ["head"], ({ shapes }) =>
      shapes.map((shape: IAutoMoviePhysicalShape) =>
        AutoMovieCorePhysics.prepareShapePairContact(shape, bar),
      ),
    );
    function nearest(bones: IAutoMovieResolvedBones): number {
      return Math.min(
        ...placed(bones).flatMap(({ pose, prepared }): number[] =>
          prepared.map((measure): number => measure(pose, prop.frame).distance),
        ),
      );
    }
    assert.ok(nearest(show(context)(0).bones) < 0);
    for (const t of frames(phases.time("pass"), phases.time("rise")))
      assert.ok(nearest(read(t).bones) > gap - TOLERANCE, `at ${t} s`);
  });

  test("a body that its feet do not bear keeps its pelvis where it is", () => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      bodies[0]!,
      {},
      {
        supports: [{ part: "seat", kind: "seat", support: { kind: "ground" } }],
      },
    );
    const { tracks }: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
      prepareKeepClear(
        context,
        clock(context),
        under(show(context)(0).crown + GAP - 0.03),
        "operands[0]",
      ),
    );
    assert.ok(tracks.some(({ type }): boolean => type === "joint"));
    assert.ok(tracks.every(({ type }): boolean => type !== "root"));
  });
});

/** The gap every edge asks for, metres. */
const GAP: number = 0.05;

/** The contact tolerance, metres. */
const TOLERANCE: number = 1e-3;

type Instant = "start" | "end" | "stand" | "pass" | "rise";

/** Stand, pass for half a second and rise. */
function clock(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPhases<Instant> {
  return requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "stand", length: 0.8, fixed: true, event: false },
        { name: "pass", length: 0.5, fixed: true, event: false },
        { name: "rise", length: 0.6, fixed: true, event: false },
      ],
    }),
  );
}

/** Every thirtieth of a second of a span. */
function frames(start: number, end: number): readonly number[] {
  return Array.from(
    { length: Math.floor((end - start) * 30 + 1e-9) + 1 },
    (_: unknown, i: number): number => start + i / 30,
  );
}

/** The head under a level edge, whose +Y points down at it. */
function under(
  height: number,
): IAutoMovieMotionHumanPartKeepClear<Instant>["props"] {
  return {
    regions: ["crown", "forehead", "headBack"],
    obstacle: {
      type: "surface",
      frame: {
        type: "world",
        transform: {
          position: { x: 0, y: height, z: 0 },
          rotation: { x: 1, y: 0, z: 0, w: 0 },
        },
      },
    },
    gap: GAP,
    start: "pass",
    end: "rise",
  };
}

/** What is displayed with a part over the stance. */
function show(
  context: IAutoMovieMotionHumanActionContext,
  ...beneath: readonly IAutoMovieMotionHumanPreparedPart[]
): (t: number) => IShown {
  const observe: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation({ ...context, beneath }, END);
  const display: ReturnType<typeof motionActionContext.prepareDisplay> =
    motionActionContext.prepareDisplay(context.body);
  const placed = prepareHumanCollidersPlaced(
    context.body,
    ["head"],
    ({ shapes }) =>
      shapes.map((shape: IAutoMoviePhysicalShape) =>
        AutoMovieCorePhysics.preparePhysicalShapeSpan(shape),
      ),
  );
  return (t: number): IShown => {
    const posture: IAutoMovieMotionHumanPosture = requireMotionValue(
      observe(t),
    );
    const { bones }: motionActionContext.IDisplay = display(posture);
    return {
      posture,
      bones,
      crown: Math.max(
        ...placed(bones).flatMap(({ pose, prepared }): number[] =>
          prepared.map(
            (span): number => span(pose, { x: 0, y: 1, z: 0 })[1],
          ),
        ),
      ),
    };
  };
}

/** The clock's last second. */
const END: number = 0.8 + 0.5 + 0.6;

/** A second as displayed. */
interface IShown {
  readonly posture: IAutoMovieMotionHumanPosture;
  readonly bones: IAutoMovieResolvedBones;

  /** The highest point of the head's shapes, world metres. */
  readonly crown: number;
}

/** A bone's joint, world metres. */
function place(
  bones: IAutoMovieResolvedBones,
  bone: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  return bones[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
}

/** A posture's written joints. */
function joints(
  posture: IAutoMovieMotionHumanPosture,
): readonly [AutoMovieHumanoidBone, readonly [number, number, number]][] {
  return Object.entries(posture.joints) as [
    AutoMovieHumanoidBone,
    readonly [number, number, number],
  ][];
}
