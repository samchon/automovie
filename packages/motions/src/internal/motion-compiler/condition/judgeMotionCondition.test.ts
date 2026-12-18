import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionCondition,
  IAutoMovieMotionConditionClear,
  IAutoMovieMotionConditionVerdict,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { MovementResult } from "../movement/MovementResult";
import { refuseMovement } from "../movement/refuseMovement";
import type { IMotionConditionReads } from "./IMotionConditionReads";
import { judgeMotionCondition } from "./judgeMotionCondition";

describe("judgeMotionCondition", () => {
  const target = (entity: string): IAutoMovieMotionFrameTarget => ({
    type: "root",
    entity,
  });

  describe("facing", () => {
    // One turn a second about a point: +X is 90 degrees to the left of +Z.
    const spinning: IBodies = {
      body: at(0, 0, (t) => 360 * t),
      mark: at(1, 0),
    };
    const facing: IAutoMovieMotionCondition = {
      type: "facing",
      body: target("body"),
      toward: target("mark"),
      aim: 30,
      half: 30,
      from: 0,
      to: 2,
    };

    test("holds once a turn at the same headings", () => {
      const { holds, breaches } = judge(facing, spinning);
      assert.equal(holds.length, 2);
      for (const [turn, window] of holds.entries()) {
        close(window.from, turn + 1 / 12);
        close(window.to, turn + 1 / 4);
      }
      assert.equal(breaches.length, 3);
      assert.equal(breaches[1]!.subject, "body");
      assert.equal(breaches[1]!.required, 30);
      close(breaches[1]!.measured, 180, 1e-4);
      // Opposite the aim, half a turn after the middle of the window.
      close(breaches[1]!.seconds, 2 / 3, 1e-6);
    });

    test("does not read height", () => {
      assert.deepEqual(
        judge(
          { ...facing, aim: 0, half: 1 },
          { body: at(0, 0), mark: at(0, 3, () => 0, 40) },
        ).breaches,
        [],
      );
    });
  });

  describe("clear", () => {
    const disc = (radius: number) => ({
      outline: [{ x: 0, y: 0, z: 0 }],
      radius,
    });
    const passing: IBodies = { moving: along(-2, 0, 1), resting: at(0, 0) };
    const mover: IAutoMovieMotionConditionClear.IMover = {
      subject: "moving",
      margin: 0.125,
      footprint: disc(0.25),
    };
    const resting: IAutoMovieMotionConditionClear.IMover = {
      subject: "resting",
      margin: 0.5,
      footprint: disc(0.25),
    };

    test("breaks while two discs are nearer than the larger margin", () => {
      // The centres need one metre, so a pass at 1 m/s breaks it for two.
      const { holds, breaches } = judge(
        { type: "clear", movers: [mover, resting], to: 4 },
        passing,
      );
      assert.equal(breaches.length, 1);
      const [breach] = breaches;
      assert.deepEqual(
        [breach!.subject, breach!.other, breach!.required],
        ["moving", "resting", 0.5],
      );
      close(breach!.from, 1);
      close(breach!.to, 3);
      close(breach!.seconds, 2);
      close(breach!.measured, -0.5);
      assert.equal(holds.length, 2);
    });

    test("finds a pass between two readings", () => {
      // The centres need 0.7 m. At 16 m/s that breaks for 0.0875 s, inside one
      // reading step of 0.125 s.
      const { breaches } = judge(
        { type: "clear", movers: [mover, { ...resting, margin: 0.2 }], to: 4 },
        { ...passing, moving: along(-17, 0, 16) },
      );
      assert.equal(breaches.length, 1);
      close(breaches[0]!.from, (17 - 0.7) / 16);
      close(breaches[0]!.to, (17 + 0.7) / 16);
      close(breaches[0]!.seconds, 17 / 16, 1e-6);
    });

    test("holds at exactly the margin", () => {
      assert.deepEqual(
        judge(
          { type: "clear", movers: [mover, resting], to: 4 },
          { ...passing, moving: along(-2, 1, 1) },
        ),
        { holds: [{ from: 0, to: 4 }], breaches: [] },
      );
    });

    test("judges fixed bodies against movers alone, in film order", () => {
      const post = (
        subject: string,
        x: number,
      ): IAutoMovieMotionConditionClear.IFixed => ({
        subject,
        margin: 0.5,
        footprint: { outline: [{ x, y: 0, z: 0 }], radius: 0.25 },
      });
      const { breaches } = judge(
        {
          type: "clear",
          movers: [mover],
          fixed: [post("further", 1), post("nearer", -1), post("twin", -1)],
        },
        passing,
      );
      assert.deepEqual(
        breaches.map(({ other }) => other),
        ["nearer", "twin", "further"],
      );
    });

    test("carries an outline by heading, without a lean", () => {
      // A two-metre bar turned a quarter points along +X and reaches 1 m.
      const bar: IAutoMovieMotionConditionClear.IMover = {
        subject: "moving",
        margin: 0,
        footprint: {
          outline: [
            { x: 0, y: 0, z: -1 },
            { x: 0, y: 0, z: 1 },
          ],
          radius: 0,
        },
      };
      const leaning = (heading: number): IBodies => ({
        moving: () => ({
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieCoreQuaternion.multiply(
            turned(heading),
            AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(60),
          ),
        }),
      });
      const wall: IAutoMovieMotionConditionClear.IFixed = {
        subject: "wall",
        margin: 0,
        footprint: { outline: [{ x: 1.5, y: 0, z: 0 }], radius: 0.6 },
      };
      const condition: IAutoMovieMotionCondition = {
        type: "clear",
        movers: [bar],
        fixed: [wall],
        to: 1,
      };
      assert.equal(judge(condition, leaning(0)).breaches.length, 0);
      close(judge(condition, leaning(90)).breaches[0]!.measured, -0.1);
    });

    test("measures an absent footprint from what is drawn over the window", () => {
      // An arm swings out to 0.8 m to the left of a body heading along +X.
      const condition: IAutoMovieMotionCondition = {
        type: "clear",
        movers: [{ subject: "moving", margin: 0 }],
        fixed: [
          {
            subject: "rail",
            margin: 0,
            footprint: {
              outline: [
                { x: -9, y: 0, z: -1 },
                { x: 9, y: 0, z: -1 },
              ],
              radius: 0.25,
            },
          },
        ],
        to: 4,
      };
      const extent = (t: number): IAutoMovieVector3[] => {
        const x: number = -2 + t;
        return [
          { x, y: 1, z: 0.1 },
          { x, y: 1, z: t === 2 ? -0.8 : -0.1 },
        ];
      };
      const { breaches } = judge(condition, passing, extent);
      assert.equal(breaches.length, 1);
      close(breaches[0]!.measured, -0.05);
      assert.equal(
        refusal(condition, passing, () => []),
        "$input.movers[0].footprint",
      );
    });

    test("refuses what is not a passage", () => {
      const condition = { type: "clear", to: 4 } as const;
      for (const [movers, path] of [
        [[], "$input.movers"],
        [[mover, mover], "$input.movers[1].subject"],
        [[{ ...mover, margin: -1 }], "$input.movers[0].margin"],
        [
          [{ ...mover, footprint: disc(-1) }],
          "$input.movers[0].footprint.radius",
        ],
        [
          [{ ...mover, footprint: { outline: [], radius: 1 } }],
          "$input.movers[0].footprint.outline",
        ],
        [[{ ...mover, subject: "nobody" }], "$input.movers[0].subject"],
      ] as const)
        assert.equal(refusal({ ...condition, movers }, passing), path);
      assert.equal(
        refusal({ type: "clear", movers: [mover], from: 4, to: 4 }, passing),
        "$input.to",
      );
    });
  });

  describe("standing", () => {
    // A door slides open from 1 s to 2 s and shut from 5 s to 6 s.
    const door: IBodies = { lift: at(0, 0) };
    const opened = (t: number): number =>
      0.8 * Math.max(0, Math.min(1, t - 1, 6 - t));
    const open: IAutoMovieMotionCondition = {
      type: "standing",
      subject: "lift",
      links: { door: 0.8 },
      from: 2,
      to: 5,
    };

    test("holds from the second the joint arrives to the second it leaves", () => {
      assert.deepEqual(judge(open, door, undefined, opened), {
        holds: [{ from: 2, to: 5 }],
        breaches: [],
      });
    });

    test("breaks while the joint is on its way", () => {
      const { breaches } = judge(
        { ...open, from: 0, to: 3 },
        door,
        undefined,
        opened,
      );
      assert.equal(breaches.length, 1);
      const [breach] = breaches;
      assert.deepEqual(
        [breach!.subject, breach!.other, breach!.required],
        ["lift", "door", 0.8],
      );
      assert.equal(breach!.from, 0);
      close(breach!.to, 2, 2e-3);
      assert.equal(breach!.measured, 0);
    });

    test("refuses a joint without a value of its own", () => {
      for (const [links, path] of [
        [{}, "$input.links"],
        [{ window: 1 }, "$input.links.window"],
        [{ car: 1 }, "$input.links.car"],
        [{ leaf: 1 }, "$input.links.leaf"],
      ] as const)
        assert.equal(refusal({ ...open, links }, door), path);
    });
  });

  describe("with", () => {
    // The steps go 1 m/s toward +X.
    const riding = (speed: number): IBodies => ({
      rider: along(0, 0, speed),
      stairs: along(0, 0, 1),
    });
    const ride: IAutoMovieMotionCondition = {
      type: "with",
      body: target("rider"),
      support: { type: "link", entity: "stairs", link: "step" },
      from: 1,
      to: 3,
    };

    test("holds for a rider who stands or climbs along", () => {
      for (const speed of [1, 1.7])
        assert.deepEqual(judge(ride, riding(speed)).breaches, []);
    });

    test("breaks for one who climbs against it, even when carried along", () => {
      for (const speed of [0.4, -0.5]) {
        const { holds, breaches } = judge(ride, riding(speed));
        assert.deepEqual(holds, []);
        close(breaches[0]!.measured, 2 * (speed - 1));
        assert.deepEqual(
          [breaches[0]!.subject, breaches[0]!.other],
          ["rider", "step"],
        );
      }
    });
  });

  test("has findings and no verdict where a subject is missing", () => {
    assert.equal(
      refusal(
        {
          type: "facing",
          body: target("nobody"),
          toward: target("mark"),
          aim: 0,
          half: 1,
          from: 0,
          to: 1,
        },
        { mark: at(0, 1) },
      ),
      "$input.body",
    );
  });
});

type Root = (t: number) => IAutoMovieRigidTransform;
type IBodies = Readonly<Record<string, Root>>;

function turned(heading: number): IAutoMovieRigidTransform["rotation"] {
  return AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(heading);
}

function at(
  x: number,
  z: number,
  heading: (t: number) => number = () => 0,
  y: number = 0,
): Root {
  return (t) => ({ position: { x, y, z }, rotation: turned(heading(t)) });
}

/** Heading along +X at a steady speed. */
function along(x: number, z: number, speed: number): Root {
  return (t) => ({
    position: { x: x + speed * t, y: 0, z },
    rotation: turned(90),
  });
}

function reads(
  bodies: IBodies,
  extent: (t: number) => readonly IAutoMovieVector3[] = () => [],
  door: (t: number) => number = () => 0,
): IMotionConditionReads {
  const find = <T>(
    subject: string,
    path: string,
    map: (root: Root) => T,
  ): MovementResult<T> => {
    const root: Root | undefined = bodies[subject];
    return root === undefined
      ? refuseMovement<T | null>(
          {
            kind: "type",
            path,
            value: subject,
            expected: "a subject of the film",
            reason: "There is no such subject.",
            fix: "Name a subject.",
          },
          null,
        )
      : { success: true, value: map(root) };
  };
  return {
    step: 1 / 8,
    instant: (second) => ({ success: true, value: second as number }),
    frame: (target, path) =>
      find(
        (target as { entity: string }).entity,
        path,
        (root: Root): Root => root,
      ),
    body: (subject, path) =>
      find(subject, path, (root: Root) => ({
        end: 4,
        entity: LIFT,
        pose: (t: number): IAutoMovieMotionPose => ({
          root: root(t),
          links: {},
          travels: { door: door(t) },
        }),
      })),
    extent: () => ({ success: true, value: extent }),
  };
}

function judge(
  condition: IAutoMovieMotionCondition,
  ...film: Parameters<typeof reads>
): IAutoMovieMotionConditionVerdict {
  const result = judgeMotionCondition(condition, reads(...film), "$input");
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function refusal(
  condition: IAutoMovieMotionCondition,
  ...film: Parameters<typeof reads>
): string {
  const result = judgeMotionCondition(condition, reads(...film), "$input");
  assert.ok(!result.success);
  assert.equal(result.value, null);
  return result.errors[0]!.path;
}

function close(value: number, expected: number, within: number = 1e-9): void {
  assert.ok(Math.abs(value - expected) <= within, `${value} is not ${expected}`);
}

const SLIDE: IAutoMovieJoint = {
  type: "prismatic",
  axis: { x: 1, y: 0, z: 0 },
  limit: { type: "range", min: 0, max: 1 },
};

const LIFT: IAutoMovieEntity = {
  id: "lift",
  profile: null,
  rig: {
    id: "lift",
    bones: (
      [
        ["car", null, { type: "fixed" }],
        ["door", "car", SLIDE],
        [
          "leaf",
          "car",
          { ...SLIDE, coupling: { type: "ratio", leader: "door", ratio: 1 } },
        ],
      ] as const
    ).map(([bone, parent, joint]) => ({
      bone,
      parent,
      joint,
      rest: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    })),
  },
  bodies: [],
  sites: [],
  slots: [],
  effectors: [],
};
