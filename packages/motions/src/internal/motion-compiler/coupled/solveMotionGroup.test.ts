import {
  AutoMovieCorePhysicalRotationVector,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMotionGroupMember } from "./IMotionGroupMember";
import type { IMotionGroupSolution } from "./IMotionGroupSolution";
import type { IMotionGroupTerm } from "./IMotionGroupTerm";
import { linearisePoseError } from "./linearisePoseError";
import { solveMotionGroup } from "./solveMotionGroup";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const WHOLE: readonly number[] = [1, 1, 1, 1, 1, 1];
const PLACE: readonly number[] = [1, 1, 1, 0, 0, 0];

describe("linearisePoseError", () => {
  for (const [name, turn] of [
    ["small", { x: 0.1, y: -0.2, z: 0.05 }],
    ["wide", { x: 1.2, y: 0.9, z: -1.4 }],
    ["nearly half a turn", { x: 0, y: 3.1, z: 0.1 }],
  ] as const)
    test(`predicts the error after both frames move, ${name} apart`, () => {
      const target: IAutoMovieRigidTransform = frame(
        { x: 0.4, y: 1.1, z: -0.3 },
        { x: 0.3, y: -0.7, z: 0.2 },
      );
      const source: IAutoMovieRigidTransform =
        AutoMovieCoreRigidTransform.prepareCompose(target)(
          frame({ x: 0.2, y: -0.1, z: 0.35 }, turn),
        );
      const twists: readonly [
        IMotionGroupMember.ITwist,
        IMotionGroupMember.ITwist,
      ] = [
        {
          angular: { x: 0.5, y: -0.3, z: 0.8 },
          linear: { x: 0.2, y: 0.1, z: -0.4 },
        },
        {
          angular: { x: -0.6, y: 0.4, z: 0.1 },
          linear: { x: -0.1, y: 0.3, z: 0.7 },
        },
      ];
      const rates: readonly number[] = linearisePoseError(target, source).rate(
        ...twists,
      );
      const read = (seconds: number): readonly number[] =>
        linearisePoseError(
          moved(target, twists[0], seconds),
          moved(source, twists[1], seconds),
        ).error;
      const after: readonly number[] = read(STEP);
      const before: readonly number[] = read(-STEP);
      rates.forEach((rate: number, axis: number): void =>
        near(rate, (after[axis]! - before[axis]!) / (2 * STEP), 1e-5),
      );
    });
});

describe("solveMotionGroup", () => {
  test("brings a six-joint arm's tool to a pose", () => {
    const goal: IAutoMovieRigidTransform = place(arm(), [
      0.4, 0.6, -0.9, 0.5, 0.4, -0.3,
    ]);
    const { status, values, violations }: IMotionGroupSolution =
      solveMotionGroup({
        members: [arm()],
        start: [[[0, 0.2, -0.3, 0, 0.1, 0]]],
        terms: [meet({ target: { type: "given", at: () => goal } })],
      });
    assert.equal(status, "converged");
    assert.deepEqual(violations, []);
    const reached: IAutoMovieRigidTransform = place(arm(), values[0]![0]!);
    near(
      AutoMovieCoreVector3.distance(reached.position, goal.position),
      0,
      1e-3,
    );
    near(
      AutoMovieCoreQuaternion.angle(reached.rotation, goal.rotation),
      0,
      0.1,
    );
  });

  test("meets two bodies at a prop that neither holds still", () => {
    const left: IMotionGroupMember = arm({ x: -0.6, y: 0, z: 0 });
    const right: IMotionGroupMember = arm({ x: 0.6, y: 0, z: 0 });
    const members: readonly IMotionGroupMember[] = [left, right, prop()];
    const bend: readonly number[] = [0, 0.5, 0.6, 0, 0.3, 0];
    const handles: readonly IAutoMovieVector3[] = [
      { x: -0.15, y: 0, z: 0 },
      { x: 0.15, y: 0, z: 0 },
    ];
    const { values, violations }: IMotionGroupSolution = solveMotionGroup({
      members,
      start: [[bend, bend, [0, 1.2, 0.5]]],
      terms: handles.map(
        (handle: IAutoMovieVector3, member: number): IMotionGroupTerm =>
          meet({
            path: `operands[${member}]`,
            source: tool(member),
            target: {
              type: "link",
              member: 2,
              link: "tool",
              offset: frame(handle, ORIGIN),
            },
            weights: PLACE,
          }),
      ),
    });
    assert.deepEqual(violations, []);
    const held: IAutoMovieRigidTransform = place(prop(), values[0]![2]!);
    handles.forEach((handle: IAutoMovieVector3, member: number): void =>
      near(
        AutoMovieCoreVector3.distance(
          place(members[member]!, values[0]![member]!).position,
          AutoMovieCoreRigidTransform.preparePoint(held)(handle),
        ),
        0,
        1e-3,
      ),
    );
  });

  test("keeps two bodies' tools an offset apart", () => {
    const members: readonly IMotionGroupMember[] = [
      arm({ x: -0.6, y: 0, z: 0 }),
      arm({ x: 0.6, y: 0, z: 0 }),
    ];
    const bend: readonly number[] = [0, 0.5, 0.6, 0, 0.3, 0];
    const apart: IAutoMovieVector3 = { x: -0.1, y: 0.05, z: 0.2 };
    const { values, violations }: IMotionGroupSolution = solveMotionGroup({
      members,
      start: [[bend, bend]],
      terms: [
        {
          type: "points",
          role: "constraint",
          path: "contact",
          first: 0,
          last: 0,
          weight: 1,
          rows: [
            {
              entries: [
                { member: 0, link: "tool", weight: 1 },
                { member: 1, link: "tool", weight: -1 },
              ],
              target: apart,
            },
          ],
        },
      ],
    });
    assert.deepEqual(violations, []);
    const [left, right]: readonly IAutoMovieVector3[] = members.map(
      (member: IMotionGroupMember, i: number): IAutoMovieVector3 =>
        place(member, values[0]![i]!).position,
    );
    near(
      AutoMovieCoreVector3.distance(
        AutoMovieCoreVector3.subtract(left!, right!),
        apart,
      ),
      0,
      1e-3,
    );
  });

  test("rests between two costs by their weights", () => {
    const { values }: IMotionGroupSolution = solveMotionGroup({
      members: [prop()],
      start: [[[0.5, 1, 0]]],
      terms: (
        [
          [10, 0],
          [5, 0.3],
        ] as const
      ).map(
        ([weight, x]): IMotionGroupTerm => ({
          type: "points",
          role: "cost",
          path: "cost",
          first: 0,
          last: 0,
          weight,
          rows: [
            {
              entries: [{ member: 0, link: "tool", weight: 1 }],
              target: { x, y: 1, z: 0 },
            },
          ],
        }),
      ),
    });
    near(values[0]![0]![0]!, 0.1, 1e-3);
  });

  test("keeps a joint's bound against a preference beyond it", () => {
    const wrist: number = 0.2;
    const { values, violations }: IMotionGroupSolution = solveMotionGroup({
      members: [arm()],
      start: [[[0, 0.5, 0.6, 0, 0.3, 0]]],
      terms: [
        {
          type: "bound",
          quantity: "value",
          path: "bound",
          first: 0,
          last: 0,
          member: 0,
          bounds: [{ variable: 4, lower: -wrist, upper: wrist }],
        },
        {
          type: "prefer",
          quantity: "value",
          path: "prefer",
          first: 0,
          last: 0,
          member: 0,
          targets: [{ variable: 4, target: 1, weight: 1 }],
        },
      ],
    });
    assert.deepEqual(violations, []);
    near(values[0]![0]![4]!, wrist, 1e-3);
  });

  test("leaves an error within its tolerance alone", () => {
    const start: readonly number[] = [0, 0.5, 0.6, 0, 0.3, 0];
    const at: IAutoMovieRigidTransform = place(arm(), start);
    const { values }: IMotionGroupSolution = solveMotionGroup({
      members: [arm()],
      start: [[start]],
      terms: [
        meet({
          target: {
            type: "given",
            at: () => ({
              ...at,
              position: AutoMovieCoreVector3.add(at.position, {
                x: 0.01,
                y: 0,
                z: 0,
              }),
            }),
          },
          lower: [-0.02, -0.02, -0.02, -0.1, -0.1, -0.1],
          upper: [0.02, 0.02, 0.02, 0.1, 0.1, 0.1],
        }),
      ],
    });
    values[0]![0]!.forEach((value: number, joint: number): void =>
      near(value, start[joint]!, 1e-9),
    );
  });

  test("leads a tool around a ball between two fixed ends", () => {
    const steps: number = 9;
    const radius: number = 0.12;
    const margin: number = 0.02;
    const center: IAutoMovieVector3 = { x: 0, y: 1, z: 0.02 };
    const start: readonly (readonly (readonly number[])[])[] = Array.from(
      { length: steps },
      (_: unknown, step: number): readonly (readonly number[])[] => [
        [-0.5 + step / (steps - 1), 1, 0],
      ],
    );
    const { values, violations }: IMotionGroupSolution = solveMotionGroup({
      members: [prop()],
      start,
      fixed: [0, steps - 1],
      terms: [
        {
          type: "prefer",
          quantity: "rate",
          path: "smooth",
          first: 0,
          last: steps - 1,
          member: 0,
          targets: [0, 1, 2].map((variable: number) => ({
            variable,
            target: 0,
            weight: 1,
          })),
        },
        {
          type: "clear",
          path: "ball",
          first: 0,
          last: steps - 1,
          margin,
          closest: (
            placements: readonly IMotionGroupMember.IPlacement[],
          ): readonly IMotionGroupTerm.IContact[] => [
            ball(placements, center, radius),
          ],
        },
      ],
    });
    assert.deepEqual(violations, []);
    assert.deepEqual(values[0], start[0]);
    assert.deepEqual(values.at(-1), start.at(-1));
    for (const [point] of values)
      assert.ok(
        AutoMovieCoreVector3.distance(
          place(prop(), point!).position,
          center,
        ) >=
          radius + margin - 1e-4,
      );
  });

  test("keeps rates and accelerations across fixed ends", () => {
    const steps: number = 11;
    const seconds: number = 0.1;
    const rate: number = 1.4;
    const acceleration: number = 8;
    // Two steps stand fixed at each end, so the body leaves and enters rest.
    const start: readonly (readonly (readonly number[])[])[] = Array.from(
      { length: steps },
      (_: unknown, step: number): readonly (readonly number[])[] => [
        [step < steps / 2 ? 0 : 0.8, 1, 0],
      ],
    );
    const { values, violations }: IMotionGroupSolution = solveMotionGroup({
      members: [prop()],
      start,
      fixed: [0, 1, steps - 2, steps - 1],
      seconds,
      terms: (
        [
          ["rate", rate],
          ["acceleration", acceleration],
        ] as const
      ).map(
        ([quantity, limit]): IMotionGroupTerm => ({
          type: "bound",
          quantity,
          path: quantity,
          first: 0,
          last: steps - 1,
          member: 0,
          bounds: [{ variable: 0, lower: -limit, upper: limit }],
        }),
      ),
    });
    assert.deepEqual(violations, []);
    const x: readonly number[] = values.map(([point]) => point![0]!);
    const speeds: readonly number[] = x
      .slice(1)
      .map((value: number, i: number): number => (value - x[i]!) / seconds);
    for (const speed of speeds) assert.ok(Math.abs(speed) <= rate + 1e-3);
    speeds
      .slice(1)
      .forEach((speed: number, i: number): void =>
        assert.ok(
          Math.abs(speed - speeds[i]!) / seconds <= acceleration + 2e-2,
        ),
      );
  });

  test("names the terms that contradict each other and their amounts", () => {
    const apart: number = 0.3;
    const { status, violations }: IMotionGroupSolution = solveMotionGroup({
      members: [prop()],
      start: [[[0.1, 1, 0]]],
      terms: [0, apart].map(
        (x: number, i: number): IMotionGroupTerm =>
          meet({
            path: `operands[${i}]`,
            target: { type: "given", at: () => frame({ x, y: 1, z: 0 }, ORIGIN) },
            weights: PLACE,
          }),
      ),
    });
    assert.notEqual(status, "converged");
    assert.ok(violations.length > 0);
    near(
      violations.reduce((sum: number, { amount }): number => sum + amount, 0),
      apart,
      1e-3,
    );
    for (const { path } of violations) assert.match(path, /^operands\[[01]\]$/);
  });
});

/** A spatial arm of six revolute joints and a tool, standing on +Y. */
function arm(base: IAutoMovieVector3 = ORIGIN): IMotionGroupMember {
  const joints: readonly { axis: IAutoMovieVector3; rise: number }[] = [
    { axis: Y, rise: 0.4 },
    { axis: X, rise: 0.1 },
    { axis: X, rise: 0.5 },
    { axis: Y, rise: 0.2 },
    { axis: X, rise: 0.2 },
    { axis: Z, rise: 0.05 },
  ];
  return {
    low: joints.map((): number => -2.6),
    high: joints.map((): number => 2.6),
    place: (values: readonly number[]): IMotionGroupMember.IPlacement => {
      let at: IAutoMovieRigidTransform = frame(base, ORIGIN);
      const twists: IMotionGroupMember.ITwist[] = joints.map(
        ({ axis, rise }, joint: number): IMotionGroupMember.ITwist => {
          at = AutoMovieCoreRigidTransform.prepareCompose(at)(
            frame(
              AutoMovieCoreVector3.scale(Y, rise),
              AutoMovieCoreVector3.scale(axis, values[joint]!),
            ),
          );
          const angular: IAutoMovieVector3 =
            AutoMovieCoreRigidTransform.prepareDirection(at)(axis);
          return {
            angular,
            linear: AutoMovieCoreVector3.cross(at.position, angular),
          };
        },
      );
      const end: IAutoMovieRigidTransform =
        AutoMovieCoreRigidTransform.prepareCompose(at)(
          frame(AutoMovieCoreVector3.scale(Y, 0.1), ORIGIN),
        );
      return { frame: () => end, twists: () => twists };
    },
  };
}

/** A prop that slides along the world's axes. */
function prop(): IMotionGroupMember {
  return {
    low: [-3, -3, -3],
    high: [3, 3, 3],
    place: ([x, y, z]: readonly number[]): IMotionGroupMember.IPlacement => ({
      frame: () => frame({ x: x!, y: y!, z: z! }, ORIGIN),
      twists: () =>
        [X, Y, Z].map(
          (linear: IAutoMovieVector3): IMotionGroupMember.ITwist => ({
            angular: ORIGIN,
            linear,
          }),
        ),
    }),
  };
}

/** The closest points of the first member's tool point and a ball at rest. */
function ball(
  placements: readonly IMotionGroupMember.IPlacement[],
  center: IAutoMovieVector3,
  radius: number,
): IMotionGroupTerm.IContact {
  const point: IAutoMovieVector3 = placements[0]!.frame("tool").position;
  const toward: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    center,
    point,
  );
  return {
    distance: AutoMovieCoreVector3.length(toward) - radius,
    normal: AutoMovieCoreVector3.normalize(toward),
    points: [{ member: 0, link: "tool", point }, null],
  };
}

function tool(member: number): IMotionGroupTerm.ILink {
  return { type: "link", member, link: "tool", offset: frame(ORIGIN, ORIGIN) };
}

function meet(
  term: Pick<IMotionGroupTerm.IPose, "target"> &
    Partial<IMotionGroupTerm.IPose>,
): IMotionGroupTerm {
  return {
    type: "pose",
    role: "constraint",
    path: "operands[0]",
    first: 0,
    last: 0,
    source: tool(0),
    weights: WHOLE,
    ...term,
  };
}

function place(
  member: IMotionGroupMember,
  values: readonly number[],
): IAutoMovieRigidTransform {
  return member.place(values).frame("tool");
}

function frame(
  position: IAutoMovieVector3,
  turn: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  return { position, rotation: AutoMovieCorePhysicalRotationVector.exp(turn) };
}

/** A rigid frame after it followed a constant world twist. */
function moved(
  { position, rotation }: IAutoMovieRigidTransform,
  { angular, linear }: IMotionGroupMember.ITwist,
  seconds: number,
): IAutoMovieRigidTransform {
  const velocity: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    AutoMovieCoreVector3.cross(angular, position),
    linear,
  );
  return {
    position: AutoMovieCoreVector3.addScaled(position, velocity, seconds),
    rotation: AutoMovieCoreQuaternion.multiply(
      AutoMovieCorePhysicalRotationVector.exp(
        AutoMovieCoreVector3.scale(angular, seconds),
      ),
      rotation,
    ),
  };
}

function near(actual: number, expected: number, tolerance: number): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} is not within ${tolerance} of ${expected}`,
  );
}

const STEP: number = 1e-4;
