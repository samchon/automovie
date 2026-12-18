import { nclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceCoupling,
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelPose,
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelJointTravel,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { distance } from "../../vectors/vector3/distance";
import { compileModelDeclaration } from "../compileModelDeclaration";
import { prepareCompiledModel } from "../pose/prepareCompiledModel";

type Declared = Omit<IAutoMovieModelDeclaration, "name" | "dimensions" | "physics">;

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

function run(stated: Declared): ReturnType<typeof compileModelDeclaration> {
  return compileModelDeclaration({
    name: "mechanism",
    dimensions: {
      family: "mechanism",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    physics: null,
    ...stated,
  });
}

function compile(stated: Declared): IAutoMovieCompiledModel {
  const result = run(stated);
  if (!result.success) assert.fail(JSON.stringify(result.errors, null, 2));
  return result.value.model;
}

function refuse(stated: Declared, axis: string, reason: RegExp): void {
  const result = run(stated);
  assert.equal(result.success, false);
  if (result.success) return;
  assert.deepEqual(
    result.errors.map((error) => error.axis),
    [axis],
  );
  assert.match(result.errors[0]!.reason, reason);
}

function pose(
  model: IAutoMovieCompiledModel,
  state: Record<string, number>,
): IAutoMovieCompiledModelPose {
  const result = prepareCompiledModel(model).pose(state);
  if (!result.success) assert.fail(JSON.stringify(result.errors, null, 2));
  return result.value;
}

function contact(
  { affordances }: Pick<IAutoMovieCompiledModel, "affordances">,
  id: string,
): IAutoMovieAffordance {
  return affordances.find((one) => one.id === id)!;
}

function where(
  posed: IAutoMovieCompiledModelPose,
  id: string,
): IAutoMovieVector3 {
  return contact(posed, id).frame.translation;
}

function rowsOf(
  model: IAutoMovieCompiledModel,
  id: string,
): IAutoMovieAffordanceCoupling.IPoint[] {
  return contact(model, id).follows!.table!;
}

function box(
  id: string,
  { x, y, z }: IAutoMovieVector3,
): IAutoMovieModelElement {
  return { id, shape: { type: "box", width: x, height: y, depth: z } };
}

function put(id: string, offset: IAutoMovieVector3): IAutoMovieModelConnection {
  return { parent: { part: null, offset }, child: { part: id } };
}

function mark(id: string, at: IAutoMovieModelAnchor): IAutoMovieModelSite {
  return { id, kind: "socket", at };
}

const CRANK: number = 0.5;
const ROD: number = 0.6;

/** A rib that hangs from the notch and the ring that pushes it open. */
function umbrella(
  stated: Partial<Extract<IAutoMovieModelCoupling, { type: "slider-crank" }>>,
  travel: number | undefined = 75,
): Declared {
  return {
    parts: [
      box("rib", { x: 0.01, y: CRANK, z: 0.01 }),
      box("ring", { x: 0.02, y: 0.02, z: 0.02 }),
    ],
    connections: [
      put("rib", { x: 0, y: 1 - CRANK / 2, z: 0 }),
      put("ring", { x: 0, y: 1 - CRANK - ROD, z: 0 }),
    ],
    joints: [
      {
        id: "rib",
        kind: "hinge",
        at: { part: null, offset: { y: 1 }, facing: { out: Z } },
        carries: ["rib"],
        ...(travel === undefined ? {} : { travel }),
        follows: {
          type: "slider-crank",
          id: "ring",
          crank: CRANK,
          rod: ROD,
          step: 10,
          ...stated,
        },
      },
      {
        id: "ring",
        kind: "slider",
        at: { part: "ring", facing: { out: Z, along: Y } },
        carries: ["ring"],
        rides: null,
      },
    ],
    sites: [
      mark("tip", { part: "rib", align: { y: "min" } }),
      mark("pivot", { part: "ring" }),
    ],
  };
}

/** A tube resting on a screw behind its trunnions. */
function gun(
  stated: Partial<Extract<IAutoMovieModelCoupling, { type: "level" }>> = {},
  rise: Partial<IAutoMovieModelJoint> = {},
): Declared {
  return {
    parts: [
      box("tube", { x: 0.2, y: 0.2, z: 2 }),
      box("screw", { x: 0.05, y: 0.3, z: 0.05 }),
    ],
    connections: [
      put("tube", { x: 0, y: 1, z: 0 }),
      put("screw", { x: 0, y: 0.75, z: -1 }),
    ],
    joints: [
      {
        id: "tube",
        kind: "hinge",
        at: { part: null, offset: { y: 1 }, facing: { out: X, along: Z } },
        carries: ["tube"],
        travel: 8,
        reverse: 3,
        follows: {
          type: "level",
          id: "rise",
          point: { part: "tube", align: { y: "min", z: "min" } },
          against: { part: "screw", align: { y: "max" } },
          step: 1,
          ...stated,
        },
      },
      {
        id: "rise",
        kind: "slider",
        at: { part: "screw", facing: { out: Z, along: Y } },
        carries: ["screw"],
        rides: null,
        follows: { type: "ratio", id: "turn", ratio: 0.007 / 360 },
        ...rise,
      } as IAutoMovieModelJoint,
      {
        id: "turn",
        kind: "knob",
        at: { part: "screw", facing: { out: Y } },
        carries: [],
      },
    ],
    sites: [
      mark("breech", { part: "tube", align: { y: "min", z: "min" } }),
      mark("head", { part: "screw", align: { y: "max" } }),
    ],
  };
}

/** A limb drawn over by its string. */
function bow(travel: number | undefined, line: string = "cord"): Declared {
  return {
    parts: [
      box("limb", { x: 0.02, y: 0.8, z: 0.02 }),
      box("nock", { x: 0.01, y: 0.01, z: 0.01 }),
    ],
    connections: [
      put("limb", { x: 0, y: 0.4, z: 0 }),
      put("nock", { x: 0, y: 0, z: 0.2 }),
    ],
    joints: [
      {
        id: "limb",
        kind: "hinge",
        at: { part: null, facing: { out: X, along: Z } },
        carries: ["limb"],
        follows: { type: "line", id: "draw", line },
      },
      {
        id: "draw",
        kind: "slider",
        at: { part: "nock", facing: { out: Y, along: Z } },
        carries: ["nock"],
        rides: null,
        ...(travel === undefined ? {} : { travel }),
      },
    ],
    lines: [
      {
        id: "cord",
        radius: 0.002,
        from: { part: "nock" },
        to: { part: "limb", align: { y: "max" } },
      },
    ],
    sites: [
      mark("tip", { part: "limb", align: { y: "max" } }),
      mark("loop", { part: "nock" }),
    ],
  };
}

/** A lip 0.1 m long that opens once the slider behind it has passed its end. */
function zipper(
  stated: Partial<Extract<IAutoMovieModelCoupling, { type: "passing" }>> = {},
  travel: number = 0.3,
): Declared {
  return {
    parts: [
      box("lip", { x: 0.1, y: 0.002, z: 0.05 }),
      box("slider", { x: 0.02, y: 0.01, z: 0.01 }),
    ],
    connections: [
      put("lip", { x: 0.05, y: 0, z: 0 }),
      put("slider", { x: 0, y: 0.01, z: 0 }),
    ],
    joints: [
      {
        id: "lip",
        kind: "hinge",
        at: { part: "lip", align: { z: "max" }, turn: { z: -90 } },
        carries: ["lip"],
        rides: null,
        travel: 80,
        follows: {
          type: "passing",
          id: "zip",
          point: { part: "slider", align: { x: "min" } },
          plane: { part: "lip", align: { x: "max" }, turn: { z: -90 } },
          over: 0.02,
          ...stated,
        },
      },
      {
        id: "zip",
        kind: "slider",
        at: { part: "slider" },
        carries: ["slider"],
        rides: null,
        travel,
      },
    ],
    sites: [mark("heel", { part: "slider", align: { x: "min" } })],
  };
}

describe("coupleModelJoints", () => {
  it("holds a lip shut until the slider is past its end", () => {
    const model: IAutoMovieCompiledModel = compile(zipper());
    for (const [heel, angle] of [
      [0.05, 0],
      [0.1, 0],
      [0.11, 40],
      [0.12, 80],
      [0.2, 80],
    ] as const) {
      // The heel starts half the slider's length behind the origin.
      const posed = pose(model, { zip: heel + 0.01 });
      assert.ok(nclose(where(posed, "heel").x, heel, 1e-12));
      assert.ok(nclose(posed.travels.get("lip")!, angle, 1e-6));
    }
    // A slider that stops on its way has the lip open where it stops.
    const short: IAutoMovieCompiledModel = compile(zipper({}, 0.12));
    assert.ok(nclose(pose(short, { zip: 0.12 }).travels.get("lip")!, 80, 1e-9));
  });

  it("refuses a slider that never passes the plane", () => {
    refuse(zipper({}, 0.1), "lip", /lies outside/);
    refuse(zipper({ over: 0 }), "lip", /cannot open/);
    refuse(zipper({ point: { part: "lip" } }), "lip", /carries no point/);
    refuse(
      zipper({ plane: { part: "lip", align: { x: "max" } } }),
      "lip",
      /along its plane/,
    );
  });

  it("keeps the rod's length while the slider turns the crank", () => {
    const model: IAutoMovieCompiledModel = compile(umbrella({}));
    const rows = rowsOf(model, "rib");
    assert.deepEqual(
      rows.map(({ follower }) => follower),
      [0, 10, 20, 30, 40, 50, 60, 70, 75],
    );
    for (const { leader } of rows) {
      const posed = pose(model, { ring: leader });
      assert.ok(
        nclose(distance(where(posed, "tip"), where(posed, "pivot")), ROD, 1e-12),
      );
    }
    // The runner states no travel, so it takes what opens the rib.
    assert.equal(contact(model, "ring").travel, rows.at(-1)!.leader);
    assert.equal(contact(model, "ring").reverse, undefined);
  });

  it("rolls both steered wheels about one centre on the rear axle's line", () => {
    const wheelbase: number = 2.6;
    const offset: number = 0.75;
    const wheel = (id: string, side: number): IAutoMovieModelJoint => ({
      id,
      kind: "wheel",
      at: { part: null, offset: { x: side * offset } },
      carries: [],
      follows: {
        type: "ackermann",
        id: "steering",
        ratio: 15,
        wheelbase,
        offset: side * offset,
        step: 2,
      },
    });
    const model: IAutoMovieCompiledModel = compile({
      parts: [box("body", { x: 1, y: 1, z: 1 })],
      joints: [
        wheel("left", 1),
        wheel("right", -1),
        {
          id: "steering",
          kind: "wheel",
          at: { part: "body" },
          carries: [],
          travel: 500,
        },
      ],
    });
    const left = rowsOf(model, "left");
    const right = rowsOf(model, "right");
    assert.equal(left[0]!.leader, -500);
    assert.equal(left.at(-1)!.leader, 500);
    const centre = (degrees: number): number =>
      wheelbase / Math.tan((degrees * Math.PI) / 180);
    left.forEach(({ leader, follower }, i) => {
      if (i > 0) assert.ok((leader - left[i - 1]!.leader) / 15 <= 2);
      if (leader === 0) return assert.equal(follower, 0);
      const middle: number = centre(leader / 15);
      assert.ok(nclose(offset + centre(follower), middle, 1e-9));
      assert.ok(nclose(centre(right[i]!.follower) - offset, middle, 1e-9));
    });
    // The inner wheel turns farther, and the same on either side.
    assert.equal(contact(model, "left").travel, left.at(-1)!.follower);
    assert.equal(contact(model, "right").travel, left.at(-1)!.follower);
  });

  it("holds a turning point level with the one that raises it", () => {
    const model: IAutoMovieCompiledModel = compile(gun());
    const turn: IAutoMovieAffordance = contact(model, "turn");
    for (const [value, angle] of [
      [turn.travel!, 8],
      [0, 0],
      [-turn.reverse!, -3],
    ] as const) {
      const posed = pose(model, { turn: value });
      assert.ok(nclose(posed.travels.get("tube")!, angle, 1e-9));
      assert.ok(
        nclose(where(posed, "breech").y, where(posed, "head").y, 1e-12),
      );
    }
    const rows = rowsOf(model, "tube");
    assert.equal(rows.length, 12);
    for (const { leader } of rows) {
      const posed = pose(model, { turn: (leader / 0.007) * 360 * (1 - 1e-15) });
      assert.ok(
        nclose(where(posed, "breech").y, where(posed, "head").y, 1e-12),
      );
    }
  });

  it("turns a limb so that its string keeps its length", () => {
    const model: IAutoMovieCompiledModel = compile(bow(0.4));
    const length: number = Math.hypot(0.8, 0.2);
    const span = (draw: number): number => {
      const posed = pose(model, { draw });
      return distance(where(posed, "tip"), where(posed, "loop"));
    };
    const rows = rowsOf(model, "limb");
    assert.deepEqual(rows[0], { leader: 0, follower: 0 });
    assert.equal(rows.at(-1)!.leader, 0.4);
    assert.equal(contact(model, "limb").travel, rows.at(-1)!.follower);
    rows.forEach(({ leader }, i) => {
      assert.ok(nclose(span(leader), length, 1e-12));
      if (i === 0) return;
      const middle: number = (leader + rows[i - 1]!.leader) / 2;
      assert.ok(Math.abs(span(middle) - length) <= 0.002);
    });
  });

  it("refuses a mechanism that cannot move as stated", () => {
    refuse(umbrella({ rod: 0.2 }), "rib", /does not reach/);
    refuse(umbrella({ step: 0 }), "rib", /cannot step/);
    refuse(umbrella({ id: "runner" }), "rib", /no joint/);
    refuse(
      gun({ against: { part: "screw" } }),
      "tube",
      /keep level/,
    );
    refuse(
      gun({}, { at: { part: "screw", facing: { out: Y, along: Z } } }),
      "tube",
      /moves level/,
    );
    refuse(bow(2), "limb", /cannot reach/);
    refuse(bow(0.4, "rope"), "limb", /no line/);
  });

  it("refuses a pair that states no range, and joints on different ones", () => {
    const { joints, ...loose } = umbrella({});
    const [{ travel: _, ...rib }, ring] = joints as [
      IAutoMovieModelJointTravel,
      IAutoMovieModelJoint,
    ];
    refuse({ ...loose, joints: [rib, ring] }, "rib", /states no travel/);
    refuse(bow(undefined), "limb", /states no travel/);
    refuse(gun({}, { rides: "tube" }), "tube", /different joints/);
  });
});
