import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelCavity,
  IAutoMovieCompiledModelReader,
  IAutoMovieCompiledModelSweep,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieCoreCompiledModel } from "../../../model/AutoMovieCoreCompiledModel";
import { compileModelDeclaration } from "../compileModelDeclaration";

/** Outer size of the case without its lid, metres. */
const WIDTH: number = 0.5;
const DEPTH: number = 0.36;
const HEIGHT: number = 0.25;
const LID: number = 0.02;

/** A step shorter than this share of the run ends in contact. */
const STEP: number = 1e-4;

/** A wooden case: five boards, and a lid hinged along the top of its back. */
function caseOf(wall: number): IAutoMovieCompiledModel {
  const inner: { width: number; depth: number; height: number } = {
    width: WIDTH - 2 * wall,
    depth: DEPTH - 2 * wall,
    height: HEIGHT - wall,
  };
  const side = (x: "min" | "max"): object => ({
    parent: { part: "floor", align: { x, y: "max" } },
    child: { part: x, align: { x, y: "min" } },
  });
  const end = (z: "min" | "max", part: string): object => ({
    parent: { part: "floor", align: { z, y: "max" } },
    child: { part, align: { z, y: "min" } },
  });
  const result = compileModelDeclaration({
    name: "case",
    dimensions: {
      family: "case", values: {}, choices: {}, bands: {}, figures: {}, units: {},
    },
    parts: [
      { id: "floor", shape: { type: "box", width: WIDTH, height: wall, depth: DEPTH } },
      { id: "min", shape: { type: "box", width: wall, height: inner.height, depth: DEPTH } },
      { id: "max", shape: { type: "box", width: wall, height: inner.height, depth: DEPTH } },
      { id: "back", shape: { type: "box", width: inner.width, height: inner.height, depth: wall } },
      { id: "front", shape: { type: "box", width: inner.width, height: inner.height, depth: wall } },
      { id: "lid", shape: { type: "box", width: WIDTH, height: LID, depth: DEPTH } },
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      side("min"),
      side("max"),
      end("min", "back"),
      end("max", "front"),
      {
        parent: { part: null, offset: { y: HEIGHT } },
        child: { part: "lid", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: HEIGHT, z: -DEPTH / 2 },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["lid"],
        travel: 120,
      },
    ],
    sites: [
      {
        id: "inside",
        kind: "cavity",
        at: { part: null, offset: { y: wall } },
        ...inner,
        gate: "hinge",
        retention: "lid-closed",
        rides: null,
      },
      {
        id: "top",
        kind: "stack-top",
        at: { part: "lid", align: { y: "max" } },
      },
      {
        id: "label",
        kind: "surface",
        at: { part: "lid", align: { y: "max" }, offset: { x: 0.1, z: 0.05 } },
        width: 0.12,
        depth: 0.06,
      },
      {
        id: "pull",
        kind: "handle",
        at: {
          part: "lid",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        length: 0.1,
        symmetry: "half",
      },
    ],
    physics: { mass: 4, material: "wood" },
  } as IAutoMovieModelDeclaration);
  assert.ok(result.success, JSON.stringify(result.success || result.errors));
  return result.value.model;
}

const CASE: IAutoMovieCompiledModel = caseOf(0.015);

const IDENTITY: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };

function block(x: number, y: number, z: number): IAutoMoviePhysicalShape {
  return {
    id: "block",
    material: "paper",
    kind: "box",
    halfExtents: { x: x / 2, y: y / 2, z: z / 2 },
    transform: { position: { x: 0, y: y / 2, z: 0 }, rotation: IDENTITY },
  };
}

/** A book lying on the cavity's floor, whose cover is `height` up. */
function book(height: number, at: Partial<IAutoMovieVector3> = {}): IAutoMovieCompiledModelCavity.ILoad {
  return {
    id: "book",
    pose: { position: { x: 0, y: 0, z: 0, ...at }, rotation: IDENTITY },
    shapes: [block(0.2, height, 0.15)],
  };
}

function cavityOf(
  model: IAutoMovieCompiledModel,
  reader?: IAutoMovieCompiledModelReader,
): IAutoMovieCompiledModelCavity {
  const result = AutoMovieCoreCompiledModel.prepareCavity(model, "inside", reader);
  assert.ok(result.success);
  return result.value;
}

function run(sweep: IAutoMovieCompiledModelSweep): IAutoMovieCompiledModelSweep.IBlock | null {
  const joint = AutoMovieCoreCompiledModel.prepareSweep(CASE, "hinge");
  assert.ok(joint.success);
  const result = joint.value(sweep);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

/** An obstacle box standing at a point, its frame at the middle of its base. */
function obstacle(size: IAutoMovieVector3, at: IAutoMovieVector3): IAutoMovieCompiledModelSweep.IObstacle {
  return {
    id: "thing",
    pose: { position: at, rotation: IDENTITY },
    shapes: [block(size.x, size.y, size.z)],
  };
}

describe("prepareModelCavity", () => {
  it("measures the room a load leaves, from the cavity alone", () => {
    let poses: number = 0;
    const reader: IAutoMovieCompiledModelReader = AutoMovieCoreCompiledModel.prepare(CASE);
    const result = cavityOf(CASE, {
      ...reader,
      pose: (state) => {
        ++poses;
        return reader.pose(state);
      },
    }).admit(book(0.03, { x: 0.05, z: -0.02 }));
    assert.ok(result.success);
    assert.ok(nclose(result.value.width, 0.47 / 2 - 0.15, 1e-12));
    assert.ok(nclose(result.value.depth, 0.33 / 2 - 0.095, 1e-12));
    assert.ok(nclose(result.value.height, 0.235 - 0.03, 1e-12));
    assert.equal(poses, 0);
  });

  it("refuses a load by the dimension that thicker walls take away", () => {
    const wide: IAutoMovieCompiledModelCavity.ILoad = {
      id: "tray",
      pose: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      shapes: [block(0.46, 0.05, 0.2)],
    };
    assert.ok(cavityOf(CASE).admit(wide).success);
    const result = cavityOf(caseOf(0.03)).admit(wide);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ axis, value }) => [axis, value]), [["width", 0.46]]);
    assert.ok(result.errors[0]!.feasible?.kind === "range");
    assert.ok(nclose(result.errors[0]!.feasible.maximum!, 0.44, 1e-12));
  });

  it("tells a load that is too big from one that stands through a side", () => {
    const aside = cavityOf(CASE).admit(book(0.03, { z: 0.15, y: -0.01 }));
    assert.ok(!aside.success);
    assert.deepEqual(aside.errors.map(({ axis }) => axis), ["depth", "floor"]);
    assert.match(aside.errors[0]!.reason, /past a side/u);
    const tall = cavityOf(CASE).admit(book(0.3));
    assert.ok(!tall.success);
    assert.deepEqual(tall.errors.map(({ axis }) => axis), ["height"]);
    // An open tray lets it stand out.
    const open: IAutoMovieCompiledModel = {
      ...CASE,
      affordances: CASE.affordances.map((contact: IAutoMovieAffordance) =>
        contact.kind === "cavity" ? { ...contact, retention: "open" as const } : contact,
      ),
    };
    const free = cavityOf(open).admit(book(0.3));
    assert.ok(free.success && free.value.height < 0);
  });

  it("lets nothing out through a closed lid", () => {
    const load: IAutoMovieCompiledModelCavity.ILoad = book(0.03);
    const up: IAutoMovieVector3 = { x: 0, y: 0.4, z: 0 };
    const shut = cavityOf(CASE).transfer(load, up, {});
    assert.ok(!shut.success);
    assert.deepEqual([shut.errors[0]!.axis, shut.errors[0]!.value], ["hinge", 0]);
    assert.ok(!cavityOf(CASE).transfer(load, up, { hinge: 30 }).success);
    assert.ok(cavityOf(CASE).transfer(load, up, { hinge: 100 }).success);
    // It may still shift under the lid.
    assert.ok(cavityOf(CASE).transfer(load, { x: 0.1, y: 0, z: 0 }, {}).success);
  });

  it("refuses a name that is no cavity", () => {
    const result = AutoMovieCoreCompiledModel.prepareCavity(CASE, "top");
    assert.ok(!result.success);
    assert.ok(result.errors[0]!.feasible?.kind === "alternatives");
    assert.deepEqual(result.errors[0]!.feasible.values, ["inside"]);
  });
});

describe("prepareModelSweep", () => {
  it("stops a closing lid where its underside meets a load's back edge", () => {
    // 50 mm over the rim, 140 mm before the hinge at the near edge.
    const size: IAutoMovieVector3 = { x: 0.2, y: 0.285, z: 0.1 };
    const met = run({
      from: 110,
      to: 0,
      obstacles: [obstacle(size, { x: 0, y: 0.015, z: -0.18 + 0.14 + 0.05 })],
    });
    const exact: number = (Math.atan2(0.05, 0.14) * 180) / Math.PI;
    // The lid's far edge outruns the place of contact by this much.
    const slack: number = (STEP * 110 * Math.hypot(DEPTH, LID, WIDTH / 2)) / Math.hypot(0.05, 0.14);
    assert.ok(met !== null && met.part === "lid" && met.obstacle === "thing" && met.shape === "block");
    // It stops on the near side of the contact, within the last step.
    assert.ok(met.travel >= exact && met.travel <= exact + slack * 1.001, `${met.travel} ${exact}`);
  });

  it("finds a shelf that only the middle of the run meets, from either way", () => {
    // A rail 0.2 m over the rim, 0.15 to 0.17 m before the hinge.
    const rail = obstacle({ x: 0.5, y: 0.02, z: 0.02 }, { x: 0, y: 0.45, z: -0.18 + 0.16 });
    const opening = run({ from: 0, to: 110, obstacles: [rail] });
    const closing = run({ from: 110, to: 0, obstacles: [rail] });
    // Rising, the lid's top face meets the rail's lower front edge, and
    // falling, its underside meets the upper back edge.
    const radius: number = Math.hypot(0.2, 0.17);
    const rising: number = ((Math.atan2(0.2, 0.17) - Math.asin(LID / radius)) * 180) / Math.PI;
    const falling: number = (Math.atan2(0.22, 0.15) * 180) / Math.PI;
    assert.ok(opening !== null && closing !== null);
    assert.ok(nclose(opening.travel, rising, 0.03) && opening.travel <= rising, `${opening.travel} ${rising}`);
    assert.ok(nclose(closing.travel, falling, 0.03) && closing.travel >= falling, `${closing.travel} ${falling}`);
    // Short of it the run is clear both times.
    assert.equal(run({ from: 0, to: rising - 1, obstacles: [rail] }), null);
    assert.equal(run({ from: 110, to: falling + 1, obstacles: [rail] }), null);
  });

  it("names the earlier of two obstacles and ignores one out of reach", () => {
    const low = { ...obstacle({ x: 0.1, y: 0.3, z: 0.05 }, { x: 0, y: 0.015, z: 0.1 }), id: "low" };
    const high = { ...obstacle({ x: 0.1, y: 0.45, z: 0.05 }, { x: 0, y: 0.015, z: 0.1 }), id: "high" };
    const aside = obstacle({ x: 0.1, y: 1, z: 0.1 }, { x: 1, y: 0, z: 0 });
    assert.equal(run({ from: 110, to: 0, obstacles: [aside, low, high] })!.obstacle, "high");
    assert.equal(run({ from: 110, to: 0, obstacles: [aside] }), null);
  });

  it("refuses to tip a loose load, and a run or a joint it does not have", () => {
    const joint = AutoMovieCoreCompiledModel.prepareSweep(CASE, "hinge");
    assert.ok(joint.success);
    const vase = joint.value({ from: 0, to: 60, obstacles: [], loads: [{ id: "vase", site: "top" }] });
    assert.ok(!vase.success && /stands loose on "top"/u.test(vase.errors[0]!.reason));
    // What lies in the case does not ride the lid.
    assert.ok(joint.value({ from: 0, to: 60, obstacles: [], loads: [{ id: "book", site: "inside" }] }).success);
    assert.ok(!joint.value({ from: 0, to: 130, obstacles: [] }).success);
    const none = AutoMovieCoreCompiledModel.prepareSweep(CASE, "label");
    assert.ok(!none.success && none.errors[0]!.feasible?.kind === "alternatives");
  });
});

/** One part at the origin on one joint, sliding along `along` or turning about `out`. */
function rig(
  shape: IAutoMovieModelDeclaration["parts"][number]["shape"],
  kind: "slider" | "hinge",
  out: IAutoMovieVector3,
  along: IAutoMovieVector3,
  travel: number,
): (sweep: IAutoMovieCompiledModelSweep) => IAutoMovieCompiledModelSweep.IBlock | null {
  const result = compileModelDeclaration({
    name: "rig",
    dimensions: {
      family: "rig", values: {}, choices: {}, bands: {}, figures: {}, units: {},
    },
    parts: [{ id: "body", shape }],
    connections: [{ parent: { part: null }, child: { part: "body" } }],
    joints: [
      {
        id: "run",
        kind,
        at: { part: null, facing: { out, along } },
        carries: ["body"],
        travel,
      },
    ],
    physics: { mass: 1, material: "wood" },
  } as IAutoMovieModelDeclaration);
  assert.ok(result.success, JSON.stringify(result.success || result.errors));
  const joint = AutoMovieCoreCompiledModel.prepareSweep(result.value.model, "run");
  assert.ok(joint.success);
  const read = joint.value;
  return (sweep) => {
    const met = read(sweep);
    assert.ok(met.success, JSON.stringify(met));
    return met.value;
  };
}

function ball(radius: number, at: IAutoMovieVector3): IAutoMovieCompiledModelSweep.IObstacle {
  return {
    id: "ball",
    pose: { position: at, rotation: IDENTITY },
    shapes: [
      {
        id: "ball",
        material: "wood",
        kind: "sphere",
        radius,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      },
    ],
  };
}

/**
 * The cases of `test_SplineMotion_rotated_spline_collide_test` of FCL
 * `ae86ecde78` (`test/test_fcl_collision.cpp`), which runs the conservative
 * advancement, and of `sweep_toi.rs` of Parry `b3c3584`, which FCL leaves
 * untested: a miss, an overlap at the start, two faces and a turning bar.
 */
describe("prepareModelSweep over its sources' cases", () => {
  const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const cube = { type: "box", width: 1, height: 1, depth: 1 } as const;

  it("stops two unit balls that run at each other where they meet", () => {
    const run = rig({ type: "sphere", radius: 1 }, "slider", Y, X, 10);
    const met = run({ from: 0, to: 10, obstacles: [ball(1, { x: 7.5, y: 0, z: 0 })] });
    assert.ok(met !== null && met.travel <= 5.5 && met.travel >= 5.5 - 1e-3, `${met?.travel}`);
  });

  it("stops a box at a ball and at a box, and passes a far one", () => {
    const run = rig(cube, "slider", Y, X, 8);
    const round = run({ from: 0, to: 6, obstacles: [ball(0.1, { x: 3, y: 0, z: 0 })] });
    assert.ok(round !== null && nclose(round.travel, 2.4, 6e-4) && round.travel <= 2.4);
    const wall = obstacle({ x: 1, y: 1, z: 1 }, { x: 4, y: -0.5, z: 0 });
    const face = run({ from: 0, to: 8, obstacles: [wall] });
    assert.ok(face !== null && nclose(face.travel, 3, 8e-4) && face.travel <= 3);
    assert.equal(run({ from: 0, to: 6, obstacles: [ball(0.1, { x: 3, y: 5, z: 0 })] }), null);
  });

  it("starts in contact with what it overlaps", () => {
    const run = rig(cube, "slider", Y, X, 8);
    const met = run({ from: 0, to: 3, obstacles: [ball(0.1, { x: 0, y: 0, z: 0 })] });
    assert.equal(met?.travel, 0);
    assert.equal(run({ from: 0, to: 0, obstacles: [ball(0.1, { x: 0, y: 0, z: 0 })] })?.travel, 0);
  });

  it("catches a ball on the arc of a turning bar that neither end touches", () => {
    const run = rig({ type: "box", width: 4, height: 0.1, depth: 0.1 }, "hinge", Z, X, 90);
    const at: number = 1.5 * Math.SQRT1_2;
    const met = run({ from: 0, to: 90, obstacles: [ball(0.1, { x: at, y: at, z: 0 })] });
    const exact: number = 45 - (Math.asin(0.15 / 1.5) * 180) / Math.PI;
    assert.ok(met !== null && met.travel <= exact && met.travel >= exact - 0.02, `${met?.travel} ${exact}`);
  });
});

describe("a lidded case", () => {
  it("keeps its lid, label and pull on one hinge at any angle, seeks in any order", () => {
    const reader = AutoMovieCoreCompiledModel.prepare(CASE);
    const read = (angle: number): Map<string, IAutoMovieVector3> => {
      const pose = reader.pose({ hinge: angle });
      assert.ok(pose.success);
      const lid: IAutoMovieModelPart = pose.value.parts.find(({ id }) => id === "lid")!;
      return new Map([
        ["lid", lid.transform!.translation],
        ...pose.value.affordances.map(
          ({ id, frame }): [string, IAutoMovieVector3] => [id, frame.translation],
        ),
      ]);
    };
    const rest: Map<string, IAutoMovieVector3> = read(0);
    const angles: number[] = [0, 35, 70, 120];
    const forward: Map<string, IAutoMovieVector3>[] = angles.map(read);
    const backward: Map<string, IAutoMovieVector3>[] = [...angles].reverse().map(read).reverse();
    assert.deepEqual(forward, backward);
    for (const [k, angle] of angles.entries()) {
      const turn: number = (angle * Math.PI) / 180;
      for (const id of ["lid", "label", "pull", "top"]) {
        const { x, y, z }: IAutoMovieVector3 = rest.get(id)!;
        const up: number = y - HEIGHT;
        const out: number = z + DEPTH / 2;
        assert.ok(vclose(forward[k]!.get(id)!, {
          x,
          y: HEIGHT + up * Math.cos(turn) + out * Math.sin(turn),
          z: -DEPTH / 2 - up * Math.sin(turn) + out * Math.cos(turn),
        }, 1e-12), `${id} ${angle}`);
      }
      assert.deepEqual(forward[k]!.get("inside"), rest.get("inside"));
    }
  });
});
