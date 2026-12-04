import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieJoint,
  IAutoMovieJointSpherical,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineKinematics } from "../index";

type Link = IAutoMovieArticulatedRig.IBone<string>;
type Demand = IAutoMovieArticulatedRigReader.IDemand;

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

function frame(x = 0, y = 0, z = 0): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function link(
  bone: string,
  parent: string | null,
  joint: IAutoMovieJoint = { type: "fixed" },
  rest = frame(),
): Link {
  return { bone, parent, joint, rest };
}

function spherical(
  limit: IAutoMovieJointSpherical["limit"] = { type: "free" },
): IAutoMovieJointSpherical {
  return {
    type: "spherical",
    axes: { flexion: { ...X }, abduction: { ...Z }, twist: { ...Y } },
    limit,
  };
}

function prepare(...bones: Link[]): IAutoMovieArticulatedRigReader<string> {
  return AutoMovieEngineKinematics.prepareArticulatedRig({
    id: "links",
    bones,
  });
}

function position(
  actual: IAutoMovieTransform | undefined,
  x: number,
  y: number,
  z: number,
): void {
  assert.ok(actual, "expected a frame");
  for (const [axis, value] of [
    ["x", x],
    ["y", y],
    ["z", z],
  ] as const)
    assert.ok(
      Math.abs(actual.translation[axis] - value) <= 1e-12,
      `${axis}: received ${actual.translation[axis]}, expected ${value}`,
    );
}

function slide(
  axis: IAutoMovieVector3,
  min: number,
  max: number,
): Extract<IAutoMovieJoint, { type: "prismatic" }> {
  return { type: "prismatic", axis, limit: { type: "range", min, max } };
}

function hinge(
  axis: IAutoMovieVector3,
  min: number,
  max: number,
): Extract<IAutoMovieJoint, { type: "revolute" }> {
  return { type: "revolute", axis, limit: { type: "range", min, max } };
}

describe("prepareArticulatedRig", () => {
  test("composes demanded ancestors in parent-first slots and owns the rest frames", () => {
    const upper = spherical();
    const base = link("base", null, upper);
    const middle = link("middle", "base", spherical(), frame(1));
    const tip = link("tip", "middle", undefined, frame(1));
    const rig = prepare(tip, base, middle);
    const full = rig.demand();
    assert.deepEqual(rig.bones, ["base", "middle", "tip"]);
    assert.throws(() => rig.demand(["missing"]), /No articulated bone missing/);
    const turn = { flexion: null, abduction: 90, twist: null };
    const parent = full.read([turn]);
    position(parent[1], 0, 1, 0);
    position(parent[2], 0, 2, 0);
    position(full.read([undefined, turn], frame(2, 3))[2], 3, 4, 0);
    const demanded = rig.demand(["middle"]).read([turn]);
    position(demanded[0], 0, 0, 0);
    position(demanded[1], 0, 1, 0);
    assert.equal(demanded[2], undefined);
    upper.axes.abduction.z = 0;
    tip.rest.translation.x = 99;
    parent[2]!.translation.x = 100;
    position(full.read([turn])[2], 0, 2, 0);
    position(full.read()[2], 2, 0, 0);
  });

  test("reports malformed topology, rest transforms, and spherical conventions", () => {
    const limits = {
      type: "clinical",
      constraint: { flexion: { min: 2, max: 1 }, abduction: null, twist: null },
    } as const;
    const cases: readonly [Link[], RegExp][] = [
      [[], /needs bones/],
      [[link("base", null), link("base", "base")], /names must be unique/],
      [[link("base", null), link("tip", null)], /needs one root/],
      [
        [link("base", null), link("tip", "missing")],
        /Missing articulated parent missing/,
      ],
      [[link("base", null), link("tip", "tip")], /connected and acyclic/],
      [
        [
          link("base", null, undefined, {
            ...frame(),
            scale: { x: 2, y: 1, z: 1 },
          }),
        ],
        /unit scale/,
      ],
      [
        [
          link("base", null, undefined, {
            ...frame(),
            rotation: { x: 0, y: 0, z: 0, w: 0 },
          }),
        ],
        /nonzero quaternion/,
      ],
      [[link("base", null, spherical(limits))], /ordered endpoints/],
      [
        [
          link("base", null, {
            ...spherical(),
            axes: { flexion: X, abduction: { x: 1, y: 0, z: 1 }, twist: Y },
          }),
        ],
        /links\/base\.axes\.abduction.*orthogonal/,
      ],
    ];
    for (const [bones, message] of cases)
      assert.throws(() => prepare(...bones), { name: "RangeError", message });
  });

  test("reads bounded and continuous hinges and prismatic travel in their own channels", () => {
    const limited = prepare(
      link("pivot", null, hinge(Z, -90, 90)),
      link("tip", "pivot", undefined, frame(1)),
    ).demand();
    const continuous = prepare(
      link("pivot", null, { type: "continuous", axis: Z }),
      link("tip", "pivot", undefined, frame(1)),
    ).demand();
    const drawer = prepare(
      link("base", null),
      link("slide", "base", slide(X, 0, 0.5)),
    ).demand();
    position(limited.read()[1], 1, 0, 0);
    position(limited.read(undefined, undefined, [90], [0])[1], 0, 1, 0);
    position(continuous.read(undefined, undefined, [450], [0])[1], 0, 1, 0);
    position(
      drawer.read(undefined, undefined, [undefined, 0.5], [1])[1],
      0.5,
      0,
      0,
    );
    assert.throws(
      () => limited.read(undefined, undefined, [90.01], [0]),
      /pivot.*declared range/,
    );
    assert.throws(
      () => drawer.read(undefined, undefined, [undefined, 0.501], [1]),
      /slide.*declared range/,
    );
    assert.throws(
      () => drawer.read(undefined, undefined, [1], [0]),
      /No one-axis articulated bone base/,
    );
    assert.throws(
      () => limited.read([{ flexion: 0, abduction: 0, twist: 0 }]),
      /No spherical articulated bone pivot/,
    );
  });

  test("admits clinical box endpoints and rejects immobile spherical channels", () => {
    const joint = spherical({
      type: "clinical",
      constraint: {
        flexion: { min: -45, max: 45 },
        abduction: { min: 0, max: 90 },
        twist: null,
      },
    });
    const demand = prepare(
      link("pivot", null, joint),
      link("tip", "pivot", undefined, frame(1)),
    ).demand();
    position(
      demand.read([{ flexion: null, abduction: 90, twist: null }])[1],
      0,
      1,
      0,
    );
    assert.throws(
      () => demand.read([{ flexion: null, abduction: 90.001, twist: null }]),
      /pivot\.abduction/,
    );
    assert.throws(
      () => demand.read([{ flexion: null, abduction: null, twist: 1 }]),
      /pivot\.twist/,
    );
  });

  test("distinguishes physical cone, twist and explicit lock refusals", () => {
    const joint: IAutoMovieJointSpherical = {
      ...spherical({ type: "cone", swing: 45, twist: { min: -10, max: 10 } }),
      locked: ["abduction"],
    };
    const demand = prepare(
      link("ball", null, joint),
      link("tip", "ball", undefined, frame(1, 1)),
    ).demand();
    position(
      demand.read([{ flexion: 30, abduction: 0, twist: 0 }])[1],
      1,
      Math.sqrt(3) / 2,
      0.5,
    );
    const visit = (
      twist: number,
    ): readonly (IAutoMovieTransform | undefined)[] =>
      demand.read([{ flexion: 0, abduction: 0, twist }]);
    const radians = (9.999 * Math.PI) / 180;
    position(visit(9.999)[1], Math.cos(radians), 1, -Math.sin(radians));
    assert.throws(() => visit(10.001), RangeError);
    assert.throws(
      () => demand.read([{ flexion: 60, abduction: 0, twist: 0 }]),
      RangeError,
    );
    assert.throws(
      () => demand.read([{ flexion: 0, abduction: 5, twist: 0 }]),
      /ball\.abduction is locked/,
    );
    assert.throws(
      () => demand.read(undefined, undefined, [1], [0]),
      /No one-axis articulated bone ball/,
    );
  });
});

function coupled(): Demand {
  return prepare(
    link("lead", null, slide(X, -2, 2)),
    link("ratio", "lead", {
      ...slide(Y, -10, 10),
      coupling: {
        type: "ratio",
        leader: "lead",
        ratio: -2,
        offset: 0.5,
        reversible: true,
      },
    }),
    link("table", "lead", {
      ...slide(Z, -10, 10),
      coupling: {
        type: "table",
        leader: "lead",
        reversible: true,
        points: [
          { leader: -1, follower: 3 },
          { leader: 0, follower: 1 },
          { leader: 1, follower: 0 },
        ],
      },
    }),
  ).demand();
}

describe("articulated rig coupling", () => {
  test("applies a signed ratio and interpolates and clamps a table", () => {
    const demand = coupled();
    const middle = demand.read(undefined, undefined, [0.5], [0]);
    position(middle[1], 0.5, -0.5, 0);
    position(middle[2], 0.5, 0, 0.5);
    position(demand.read(undefined, undefined, [-2], [0])[2], -2, 0, 3);
    position(demand.read(undefined, undefined, [2], [0])[2], 2, 0, 0);
  });

  test("derives the leader from the last reversible follower and rejects an explicit conflict", () => {
    const demand = coupled();
    const travel = [undefined, -1.5, 2];
    position(demand.read(undefined, undefined, travel, [1])[0], 1, 0, 0);
    position(demand.read(undefined, undefined, travel, [2])[0], -0.5, 0, 0);
    position(demand.read(undefined, undefined, travel, [1, 2])[0], -0.5, 0, 0);
    position(demand.read(undefined, undefined, travel, [2, 1])[0], 1, 0, 0);
    assert.throws(
      () => demand.read(undefined, undefined, [0, -1.5], [0, 1]),
      /ratio and its leader lead conflict/,
    );
  });

  test("refuses invalid coupling dependencies and writes to one-way followers", () => {
    const follows = (
      leader: string,
      ratio = 1,
      reversible?: boolean,
    ): IAutoMovieJoint => ({
      ...slide(X, -1, 1),
      coupling: { type: "ratio", leader, ratio, reversible },
    });
    assert.throws(
      () =>
        prepare(link("a", null, follows("b")), link("b", "a", follows("a"))),
      /coupling cycle/,
    );
    assert.throws(
      () => prepare(link("a", null), link("b", "a", follows("a"))),
      /follows a, no one-axis joint/,
    );
    assert.throws(
      () =>
        prepare(
          link("a", null, slide(X, -1, 1)),
          link("b", "a", follows("a", 0, true)),
        ),
      /reverses a zero ratio/,
    );
    const oneWay = prepare(
      link("lead", null, slide(X, -1, 1)),
      link("follow", "lead", follows("lead")),
    ).demand();
    assert.throws(
      () => oneWay.read(undefined, undefined, [undefined, 0.2], [1]),
      /cannot be set directly/,
    );
  });

  test("checks a lock against resolved follower travel", () => {
    const held = {
      ...hinge(Y, 0, 90),
      interlock: { by: "bolt", free: { type: "range", min: 0.5, max: 1 } },
    } as const;
    const demand = prepare(
      link("frame", null),
      link("lever", "frame", hinge(Z, 0, 90)),
      link("bolt", "frame", {
        ...slide(X, 0, 1),
        coupling: { type: "ratio", leader: "lever", ratio: 1 / 90 },
      }),
      link("door", "frame", held),
      link("handle", "door", undefined, frame(1)),
    ).demand();
    position(demand.read()[4], 1, 0, 0);
    assert.throws(
      () =>
        demand.read(
          undefined,
          undefined,
          [undefined, 40, undefined, 90],
          [1, 3],
        ),
      /door is locked/,
    );
    position(
      demand.read(
        undefined,
        undefined,
        [undefined, 45, undefined, 90],
        [1, 3],
      )[4],
      0,
      0,
      -1,
    );
    assert.throws(
      () => prepare(link("frame", null), link("door", "frame", held)),
      /interlocked by bolt, no one-axis joint/,
    );
  });
});
