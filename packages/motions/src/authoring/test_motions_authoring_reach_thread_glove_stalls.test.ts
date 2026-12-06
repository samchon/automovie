import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../test/src/features/internal/motionActionContext";

type Digit = keyof IAutoMovieMotionHumanReach.IThreadGloveStalls;
type Distal = `left${Capitalize<Digit>}Distal`;
const LANES: readonly ILane[] = [
  { digit: "thumb", bone: "leftThumbDistal", x: -0.075 },
  { digit: "index", bone: "leftIndexDistal", x: -0.0375 },
  { digit: "middle", bone: "leftMiddleDistal", x: 0 },
  { digit: "ring", bone: "leftRingDistal", x: 0.0375 },
  { digit: "little", bone: "leftLittleDistal", x: 0.075 },
];
const BALL: number = 0.002;
const WIDTH: number = 0.015;
const HEIGHT: number = 0.025;
const MOUTH: number = 0.115;
const END: number = 0.175;
const STEP: number = 0.04;
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieRigidTransform = {
  position: ZERO,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const v: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;

/**
 * A patterned glove admits its own displayed tips through five separate mouths.
 *
 * Scenarios:
 * 1. Each distal solid settles in its own open-ended passage's closed tip.
 * 2. Substituting another digit's entrance is refused.
 * 3. A cloth wall crossing a settled tip between authored cues is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the actual tip, swapped opening and moving wall outcomes.
 * @evidence contracts/development/testing.md#behavioral-verification Threads through the public action, evaluates the displayed joints and exercises two typed refusals.
 * @evidence contracts/development/testing.md#independent-expectations Known rectangular walls and sphere bounds determine each settled tip's location without reading the passage's measurements.
 */
export async function test_motions_authoring_reach_thread_glove_stalls(): Promise<void> {
  const canonical: IAutoMovieMotionHumanBody = await humanFixtureBody(
    "m-average",
  );
  const entry = motionActionContext(canonical, {});
  const hand = canonical.surfaces.sockets.palmLeft.point;
  const body: IAutoMovieMotionHumanBody = withSmallColliders(
    canonical,
    entry.entry.posture,
    hand,
  );
  const shoulder = canonical.poseResolution.resolveMap(entry.entry.pose)[
    AutoMovieEngineBoneIndex.leftUpperArm
  ]!.worldPosition;
  const centre: IAutoMovieVector3 = {
    x: shoulder.x + 0.09,
    y: shoulder.y - 0.30,
    z: shoulder.z + 0.34,
  };
  const fabric: IFabric = fixture(centre);
  const context = motionActionContext(
    body,
    {},
    {
      posture: entry.entry.posture,
      pose: entry.entry.pose,
      props: [fabric.prop],
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 0.70, fixed: true, event: false },
      { name: "ready", length: 0.40, fixed: true, event: false },
      { name: "opening", length: 0.45, fixed: true, event: false },
      { name: "clear", length: 0.22, fixed: true, event: false },
    ],
  });
  function thread(
    stalls: IAutoMovieMotionHumanReach.IThreadGloveStalls,
    particles: (t: number) => readonly number[],
  ): IAutoMovieMotionHumanPreparedPart {
    return AutoMovieMotionHumanReach.thread(context, {
      phases,
      times: { opening: "opening", clear: "clear" },
      limb: "leftArm",
      garment: fabric.prop.subject,
      opening: "cuff",
      material: {
        ready: "ready",
        end: phases.end,
        glove: { particles, stalls },
      },
    });
  }
  const prepared = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [thread(fabric.stalls, fabric.particles)],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, prepared);
  const display = motionActionContext.prepareDisplay(body);
  for (const time of [phases.time("clear"), phases.end]) {
    const { bones } = display(read(time, [], undefined, entry.entry.posture));
    for (const lane of LANES) {
      const definition = body.colliders.segments.find(
        ({ bone }): boolean => bone === lane.bone,
      )!;
      const frame = AutoMovieEngineRigidTransform.bone(
        bones[AutoMovieEngineBoneIndex[lane.bone]]!,
      );
      const point = AutoMovieEngineRigidTransform.preparePoint(frame)(
        definition.offset,
      );
      assert.ok(
        Math.abs(point.x - centre.x - lane.x) + BALL < WIDTH,
        `${lane.digit} crosses a lateral wall`,
      );
      assert.ok(
        Math.abs(point.y - centre.y) + BALL < HEIGHT,
        `${lane.digit} crosses a vertical wall`,
      );
      assert.ok(
        point.z - BALL > centre.z + MOUTH,
        `${lane.digit} did not pass its mouth`,
      );
      assert.ok(
        point.z + BALL < centre.z + END,
        `${lane.digit} reaches its tip wall`,
      );
    }
  }
  const refuses = (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === "affordance" && error.axis === "opening";
  assert.throws(
    () =>
      thread(
        {
          ...fabric.stalls,
          index: fabric.stalls.ring,
          ring: fabric.stalls.index,
        },
        fabric.particles,
      ),
    refuses,
  );
  assert.throws(
    () =>
      thread(fabric.stalls, (t): readonly number[] => {
        const drop: number = Math.max(0, 1 - Math.abs(t - 41 * STEP) / STEP);
        const positions: number[] = [...fabric.particles(t)];
        for (const vertex of fabric.middleTip) {
          const z: number = 3 * vertex + 2;
          positions[z] = positions[z]! - (END - MOUTH) * drop;
        }
        return positions;
      }),
    refuses,
  );
}

/** Small, separated spheres make the independent rectangular oracle exact. */
function withSmallColliders(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  palm: IAutoMovieVector3,
): IAutoMovieMotionHumanBody {
  const joints: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
  for (const { bone } of LANES) {
    joints[bone] = [0, 0, 0];
    if (bone === "leftThumbDistal") {
      joints.leftThumbMetacarpal = [-25, 0, 0];
      joints.leftThumbProximal = [0, 0, 0];
    } else {
      const digit = bone.slice(
        4,
        -"Distal".length,
      ) as "Index" | "Middle" | "Ring" | "Little";
      joints[`left${digit}Proximal`] = [0, 0, 0];
      joints[`left${digit}Intermediate`] = [0, 0, 0];
    }
  }
  const { bones: map } = motionActionContext.prepareDisplay(body)({
    ...posture,
    joints,
  });
  const wrist = AutoMovieEngineRigidTransform.bone(
    map[AutoMovieEngineBoneIndex.leftHand]!,
  );
  const point = AutoMovieEngineRigidTransform.preparePoint(wrist);
  const segments: IAutoMovieMotionHumanColliders.ISegment[] = [
    sphere("leftHand", palm, 0.012),
    sphere("leftLowerArm", ZERO, 0.012),
  ];
  for (const { bone, x } of LANES) {
    const frame = AutoMovieEngineRigidTransform.bone(
      map[AutoMovieEngineBoneIndex[bone]]!,
    );
    const world = point(v.add(palm, { x: 0.095, y: 0, z: -x }));
    const local = AutoMovieEngineRigidTransform.prepareRelative(frame)({
      ...IDENTITY,
      position: world,
    });
    segments.push(sphere(bone, local.position, BALL));
  }
  return {
    ...body,
    colliders: {
      bones: [...body.colliders.bones],
      segments: [
        ...body.colliders.segments.filter(({ bone }): boolean =>
          !/^left(?:Hand|LowerArm|Thumb|Index|Middle|Ring|Little)/.test(bone)),
        ...segments,
      ],
    },
  };
}

function sphere(
  bone: AutoMovieHumanoidBone,
  offset: IAutoMovieVector3,
  radius: number,
): IAutoMovieMotionHumanColliders.ISegment {
  return {
    bone,
    offset,
    rotation: IDENTITY.rotation,
    shapes: [
      {
        kind: "sphere",
        id: bone,
        material: "skin",
        transform: IDENTITY,
        radius,
      },
    ],
  };
}

/** Build a chamber with oriented rectangular pocket seams on its front face. */
function fixture(centre: IAutoMovieVector3): IFabric {
  const x: number[] = [
    -0.12,
    ...LANES.flatMap((lane): number[] => [lane.x - WIDTH, lane.x + WIDTH]),
    0.12,
  ];
  const y: readonly number[] = [-0.09, -HEIGHT, HEIGHT, 0.09];
  const points: IAutoMovieVector3[] = [];
  const indices: number[] = [];
  function point(column: number, row: number, depth: number): number {
    return points.push({ x: centre.x + x[column]!, y: centre.y + y[row]!, z: centre.z + depth }) - 1;
  }
  function face(a: number, b: number, c: number, d: number): void {
    indices.push(a, b, c, a, c, d);
  }
  const edge: [number, number][] = [];
  const right: number = x.length - 1;
  const top: number = y.length - 1;
  for (let i: number = 0; i < right; ++i) edge.push([i, 0]);
  for (let i: number = 0; i < top; ++i) edge.push([right, i]);
  for (let i: number = right; i > 0; --i) edge.push([i, top]);
  for (let i: number = top; i > 0; --i) edge.push([0, i]);
  const cuff: number[] = edge.map(([i, j]): number => point(i, j, 0));
  const front: number[][] = y.map((_, j): number[] =>
    x.map((_, i): number => point(i, j, MOUTH)),
  );
  const outline: number[] = edge.map(([i, j]): number => front[j]![i]!);
  for (let i: number = 0; i < cuff.length; ++i) {
    const next: number = (i + 1) % cuff.length;
    face(cuff[i]!, cuff[next]!, outline[next]!, outline[i]!);
  }
  const stalls: Record<Digit, readonly number[]> = {
    thumb: [],
    index: [],
    middle: [],
    ring: [],
    little: [],
  };
  let middleTip: readonly number[] = [];
  for (let j: number = 0; j < top; ++j)
    for (let i: number = 0; i < right; ++i) {
      const ring: number[] = [
        front[j]![i]!,
        front[j]![i + 1]!,
        front[j + 1]![i + 1]!,
        front[j + 1]![i]!,
      ];
      const lane: ILane | undefined = j === 1 && i % 2 === 1
        ? LANES[(i - 1) / 2]
        : undefined;
      if (lane === undefined) {
        face(ring[0]!, ring[1]!, ring[2]!, ring[3]!);
        continue;
      }
      stalls[lane.digit] = ring;
      const tip: number[] = [
        point(i, j, END),
        point(i + 1, j, END),
        point(i + 1, j + 1, END),
        point(i, j + 1, END),
      ];
      if (lane.digit === "middle") middleTip = tip;
      for (let at: number = 0; at < 4; ++at) {
        const next: number = (at + 1) % 4;
        face(ring[at]!, ring[next]!, tip[next]!, tip[at]!);
      }
      face(tip[0]!, tip[1]!, tip[2]!, tip[3]!);
    }
  const rest: number[] = points.flatMap(({ x, y, z }): number[] => [x, y, z]);
  const marker: number = cuff[0]!;
  return {
    stalls,
    middleTip,
    particles: (): readonly number[] => rest,
    prop: {
      subject: "glove",
      frame: IDENTITY,
      points: {},
      soft: {
        type: "indexed-cloth",
        version: 1,
        id: "five-stalls",
        units: "meter",
        rest,
        mass: points.map((): number => 0.004),
        indices,
        rims: { cuff: marker },
        anchors: [
          {
            id: "holder",
            particle: marker,
            position: null,
            binding: {
              kind: "actor-bone",
              actor: "holder",
              bone: "rightHand",
              offset: ZERO,
            },
          },
        ],
        states: [],
        colliders: [],
        wind: null,
        selfCollision: false,
        solver: {
          fixedStepDuration: STEP,
          gravity: ZERO,
          drag: 0.06,
          iterations: 4,
          stretchCompliance: 0.004,
          referenceSpeed: 0.025,
          maxSteps: 64,
        },
      },
    },
  };
}

interface ILane {
  digit: Digit;
  bone: Distal;
  x: number;
}

interface IFabric {
  prop: IAutoMovieMotionHumanProp;
  stalls: IAutoMovieMotionHumanReach.IThreadGloveStalls;
  middleTip: readonly number[];
  particles: (t: number) => readonly number[];
}
