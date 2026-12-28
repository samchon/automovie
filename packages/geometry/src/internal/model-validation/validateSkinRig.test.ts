import type {
  IAutoMovieModel,
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieRigCoupling,
  IAutoMovieRigidTransform,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieShapeWeight,
  IAutoMovieSkinFloor,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { validateModel } from "./validateModel";

const at = (x: number): IAutoMovieRigidTransform => ({
  position: { x, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
});

const axis = (id: string, motion: "turn" | "slide" = "turn"): IAutoMovieRigAxis => ({
  id, motion, direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0,
});

const joint = (parent: string, child: string, ...axes: readonly IAutoMovieRigAxis[]): IAutoMovieRigJoint => ({
  id: `to-${child}`, parent, child, frame: at(1), motion: { type: "axes", axes },
});

/** A crane: its mast slides, its boom and its hook turn. */
const CRANE: IAutoMovieRig = {
  type: "rig",
  id: "crane",
  links: ["base", "mast", "boom", "hook"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [
    joint("base", "mast", axis("rise", "slide")),
    joint("mast", "boom", axis("lift")),
    joint("boom", "hook", axis("swing"), axis("spin")),
  ],
  channels: [{ id: "rust", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
};

const FLOOR: IAutoMovieSkinFloor = {
  normal: { x: 0, y: 1, z: 0 },
  offset: -1,
  chain: [{ coordinate: { of: "to-boom" }, clearance: 0 }, { coordinate: { of: "to-hook", axis: "swing" }, clearance: 0 }],
  end: { position: { x: 4, y: 0, z: 0 }, clearance: 0 },
  points: [{ position: { x: 2, y: 0, z: 0 }, links: ["mast", "hook"], weights: [0.5, 0.5] }],
};

const weigh = (of: string, name?: string, sources: readonly number[] = [0, 1]): IAutoMovieShapeWeight => ({
  factors: [{
    coordinate: name === undefined ? { of } : { of, axis: name },
    curve: { points: sources.map((source) => ({ source, output: source })) },
  }],
});

/** A model with one skin on the crane, and the paths of all that is told about it. */
function told(
  more: Partial<IAutoMovieSkinRig> = {},
  { joints = ["boom", "hook"], attached = null, weights = [] }: {
    readonly joints?: string[];
    readonly attached?: string | null;
    readonly weights?: readonly IAutoMovieShapeWeight[];
  } = {},
): readonly string[] {
  const model: IAutoMovieModel = {
    id: "crane", name: null, origin: "generated", materials: [], asset: null, body: null,
    rig: { rig: CRANE, root: at(0), ...more },
    parts: [
      {
        id: "cable", name: null, material: null, attachedBone: null, transform: null,
        geometry: {
          type: "mesh",
          mesh: {
            positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2],
            skin: { joints, boneIndices: [0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], weights: [0.5, 0.5, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] },
            targets: weights.map((weight, index) => ({ name: `dent-${index}`, positions: new Array<number>(9).fill(0), normals: null, weight })),
          },
        },
      },
      {
        id: "lamp", name: null, material: null, attachedBone: attached, transform: null,
        geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
      },
    ],
  };
  const answer = validateModel({ model });
  return answer.success ? [] : answer.errors.map(({ path }) => path.replace("$input.", ""));
}

const read = { id: "look", joint: "to-boom", axes: [axis("up")] };

describe("the rig of a drawn model", (): void => {
  test("parts, skins, twists, floors, readings and weights that name what it has are told nothing", (): void => {
    assert.deepEqual(
      told(
        {
          twists: [{ follower: { of: "to-hook", axis: "spin" }, segment: "boom", parent: "mast", end: null, fraction: 0.5 }],
          floors: [{ ...FLOOR, ceiling: { normal: { x: 0, y: 1, z: 0 }, offset: 3, link: "base" } }],
          readings: [read],
        },
        { attached: "hook", weights: [weigh("to-boom"), weigh("to-hook", "spin"), weigh("rust"), weigh("look"), weigh("look", "up")] },
      ),
      [],
    );
  });

  test("a part and a skin name links", (): void => {
    assert.deepEqual(told({}, { joints: ["boom", "tail"], attached: "chassis" }), [
      "parts[0].geometry.mesh.skin.joints[1]",
      "parts[1].attachedBone",
    ]);
  });

  test("a weight names one coordinate, and its curve goes on", (): void => {
    assert.deepEqual(told({ readings: [read] }, {
      weights: [weigh("to-tail"), weigh("to-hook"), weigh("look", "down"), weigh("rust", undefined, []), weigh("rust", undefined, [1, 1]), { factors: [] }],
    }), [
      "parts[0].geometry.mesh.targets[0].weight.factors[0].coordinate",
      "parts[0].geometry.mesh.targets[1].weight.factors[0].coordinate",
      "parts[0].geometry.mesh.targets[2].weight.factors[0].coordinate",
      "parts[0].geometry.mesh.targets[3].weight.factors[0].curve.points",
      "parts[0].geometry.mesh.targets[4].weight.factors[0].curve.points[1].source",
      "parts[0].geometry.mesh.targets[5].weight.factors",
    ]);
  });

  test("a twist needs a turning axis and links", (): void => {
    assert.deepEqual(told({
      twists: [
        { follower: { of: "to-mast" }, segment: "boom", parent: null, end: null, fraction: 1 },
        { follower: { of: "to-boom" }, segment: "arm", parent: "mast", end: "hand", fraction: 1 },
      ],
    }), ["rig.twists[0].follower", "rig.twists[1].segment", "rig.twists[1].end"]);
  });

  test("a floor needs a chain in which each link hangs on the one before, and points on it", (): void => {
    const zero = { x: 0, y: 0, z: 0 };
    const [first, second] = FLOOR.chain;
    assert.deepEqual(told({
      floors: [
        { ...FLOOR, chain: [second!, first!], points: [] },
        { ...FLOOR, normal: zero, ceiling: { normal: { x: 0, y: 1, z: 0 }, offset: 0, link: "roof" } },
        { ...FLOOR, points: [{ position: zero, links: ["base", "hook"], weights: [1] }] },
        { ...FLOOR, relief: { corner: zero, along: { x: 0, y: 1, z: 0 }, step: 0, columns: 2, heights: [0, 0, 0] } },
      ],
    }), [
      "rig.floors[0].chain[1].coordinate",
      "rig.floors[1].normal",
      "rig.floors[1].ceiling.link",
      "rig.floors[2].points[0].links[0]",
      "rig.floors[2].points[0].weights",
      "rig.floors[3].relief.along",
      "rig.floors[3].relief.step",
      "rig.floors[3].relief.heights",
    ]);
  });

  test("a reading has its own name and up to three turns of a joint", (): void => {
    assert.deepEqual(told({
      readings: [
        { ...read, id: "rust" },
        { ...read, joint: "to-tail" },
        { ...read, id: "wide", axes: [axis("a"), axis("a"), axis("b", "slide"), axis("c")] },
      ],
    }), [
      "rig.readings[0].id",
      "rig.readings[1].joint",
      "rig.readings[2].axes",
      "rig.readings[2].axes[1].id",
      "rig.readings[2].axes[2].motion",
    ]);
  });

  test("a twist follows no coupling and spreads within its segment", (): void => {
    const spin = { of: "to-hook", axis: "spin" };
    const twist = { follower: spin, segment: "boom", parent: "mast", end: "hook", fraction: 0.5 };
    const led: IAutoMovieRig = {
      ...CRANE,
      couplings: [{ type: "table", id: "led", leader: { of: "rust" }, follower: spin, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 1 }] }],
    };
    assert.deepEqual(told({ twists: [twist, { ...twist, end: null, fraction: 1.5 }] }), []);
    assert.deepEqual(told({ rig: led, twists: [twist] }), ["rig.twists[0].follower"]);
    assert.deepEqual(told({ twists: [{ ...twist, fraction: 1.5 }, { ...twist, parent: null, carriesEnd: true }] }), [
      "rig.twists[0].fraction",
      "rig.twists[1].parent",
    ]);
  });

  test("each axis has a direction and each range its bounds in order", (): void => {
    const [rise, lift] = CRANE.joints!;
    const free = { range: { least: -40, most: 60 }, rest: 0 };
    const ball = (more: Partial<IAutoMovieRigJointBall>): IAutoMovieRig => ({
      ...CRANE,
      joints: [rise!, lift!, {
        ...joint("boom", "hook"),
        motion: { type: "ball", axis: { x: 0, y: 1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: free, y: free, twist: free, ...more },
      }],
    });
    const turned = (more: Partial<IAutoMovieRigAxis>): IAutoMovieRig => ({
      ...CRANE, joints: [rise!, joint("mast", "boom", { ...axis("lift"), ...more }), CRANE.joints![2]!],
    });
    const by = (of: string, at: readonly number[]) => ({ coordinate: { of }, rows: at.map((value) => ({ at: value, least: 0, most: 1 })) });
    const border = { pole: { x: 0, y: 1, z: 0 }, from: { x: 1, y: 0, z: 0 } };

    assert.deepEqual(told({ rig: ball({ border: { ...border, rows: [{ at: 0, most: 90 }] }, twistBySwing: [{ x: 0, y: 0, range: free.range }] }) }), []);
    assert.deepEqual(told({ rig: turned({ rangeBy: by("to-mast", [0, 1]) }) }), []);
    assert.deepEqual(told({ rig: turned({ direction: { x: 0, y: 0, z: 0 }, range: { least: 1, most: 0 } }) }), [
      "rig.rig.joints[1].motion.axes[0].direction",
      "rig.rig.joints[1].motion.axes[0].range.least",
    ]);
    assert.deepEqual(told({ rig: turned({ rangeBy: by("to-tail", [1, 1]) }) }), [
      "rig.rig.joints[1].motion.axes[0].rangeBy.rows[1].at",
      "rig.rig.joints[1].motion.axes[0].rangeBy.coordinate.of",
    ]);
    assert.deepEqual(told({ rig: ball({
      side: { x: 0, y: 2, z: 0 }, twistBySwing: [{ x: 0, y: 0, range: { least: 1, most: 0 } }],
      border: { ...border, from: border.pole, rows: [{ at: 0, most: 0 }, { at: 360, most: 90 }] },
    }) }), [
      "rig.rig.joints[2].motion.side",
      "rig.rig.joints[2].motion.border.from",
      "rig.rig.joints[2].motion.border.rows[0].most",
      "rig.rig.joints[2].motion.border.rows[1].at",
      "rig.rig.joints[2].motion.twistBySwing[0].range.least",
    ]);

    // What a moved rig is told, a drawn one is told as well.
    assert.deepEqual(told({ rig: ball({ x: { range: { least: 60, most: 90 }, rest: 0 }, border: { ...border, rows: [{ at: 0, most: 30 }] } }) }), [
      "rig.rig.joints[2].motion.x.rest",
      "rig.rig.joints[2].motion.x.range.least",
    ]);
    assert.deepEqual(told({ rig: turned({ direction: { x: 0, y: 2, z: 0 }, range: { least: 0, most: 1 }, rest: 5 }) }), [
      "rig.rig.joints[1].motion.axes[0].direction",
      "rig.rig.joints[1].motion.axes[0].rest",
    ]);
    assert.deepEqual(told({ rig: turned({ range: { least: 0, most: 1 }, rangeBy: { coordinate: { of: "to-mast" }, rows: [{ at: 0, least: 0, most: 1 }, { at: 1, least: 0, most: 2 }] } }) }), [
      "rig.rig.joints[1].motion.axes[0].rangeBy.rows[1].most",
    ]);
    assert.deepEqual(told({ rig: turned({ rangeBy: by("to-boom", [0, 1]) }) }), ["rig.rig.joints[1].motion.axes[0].rangeBy.coordinate"]);
    assert.deepEqual(told({ rig: { ...CRANE, joints: [rise!, { ...lift!, frame: { ...at(1), rotation: { x: 0, y: 0, z: 0, w: 2 } } }, CRANE.joints![2]!] } }), [
      "rig.rig.joints[1].frame.rotation",
    ]);
  });

  test("a coupling names coordinates and has numbers that a pose can read", (): void => {
    const boom = { of: "to-boom" };
    const rust = { of: "rust" };
    const swing = { of: "to-hook", axis: "swing" };
    const range = { least: 0, most: 0 };
    const coupled = (...couplings: readonly IAutoMovieRigCoupling[]): readonly string[] =>
      told({ rig: { ...CRANE, couplings, shares: [{ id: "both", parts: [{ coordinate: boom }, { coordinate: swing }] }] } })
        .map((path) => path.replace("rig.rig.couplings", ""));
    const table = { type: "table", id: "t", leader: rust, follower: boom, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 9 }] } as const;
    const rod = { type: "rod", id: "r", leader: boom, follower: { of: "to-mast" }, crank: 1, rod: 3, offset: -1 } as const;
    assert.deepEqual(coupled(table, rod, { type: "sum", id: "s", terms: [{ coordinate: { of: "both" }, factor: 1 }], range }), []);
    assert.deepEqual(coupled(
      { ...table, leader: boom, rows: [{ leader: 1, follower: 0 }, { leader: 0, follower: 0 }] },
      { ...rod, crank: 0, rod: 1 },
      { type: "sum", id: "s", terms: [], range: { least: 1, most: 0 } },
      { type: "sum", id: "u", terms: [{ coordinate: { of: "to-tail" }, factor: 0, times: { of: "to-hook" }, table: { rows: [{ at: 0, value: 0 }] } }], range },
      { type: "swing", id: "w", ball: "to-boom", from: { x: 0, y: 0, z: 0 }, follower: rust, rows: [{ angle: 0, follower: 0 }, { angle: 181, follower: 0 }] },
    ), [
      "[0].rows[1].leader",
      "[1].crank", "[1].rod",
      "[2].range.least", "[2].terms",
      "[3].terms[0].factor", "[3].terms[0].table.rows", "[3].terms[0].times.axis", "[3].terms[0].coordinate.of",
      "[4].from", "[4].rows[1].angle", "[4].ball",
      "[0].leader",
    ]);
    assert.deepEqual(coupled(table, { ...table, id: "again" }), ["[1].follower"]);
    // The cycle is reported at the law giving the first coordinate in rig order, the boom.
    const out: IAutoMovieRigCoupling = { ...table, leader: boom, follower: swing, repeats: true };
    const back: IAutoMovieRigCoupling = { ...table, id: "back", leader: swing, repeats: true };
    assert.deepEqual(coupled(out, back), ["[1].leader"]);
    assert.deepEqual(coupled(back, out), ["[0].leader"]);
  });

  test("the links make one tree, and a ring of links is told and not followed", (): void => {
    assert.deepEqual(told({ rig: { ...CRANE, joints: [...CRANE.joints!, joint("hook", "mast", axis("back"))] } }), [
      "rig.rig.joints[3].id",
      "rig.rig.joints[3].child",
    ]);
    assert.deepEqual(told({ rig: { ...CRANE, joints: CRANE.joints!.slice(0, 2) } }), ["rig.rig.links[3]"]);
  });

  test("indexes rig links and readings once across many floor points, twists, and target weights", (): void => {
    const linkCount: number = 32;
    const readingCount: number = 24;
    let readingIdReads: number = 0;
    const links = Array.from({ length: linkCount }, (_, i) => ({
      id: `link_${i}`,
      mass: null,
      solids: [],
    }));
    const joints: IAutoMovieRigJoint[] = Array.from({ length: linkCount - 1 }, (_, i) =>
      joint(`link_${i}`, `link_${i + 1}`, axis("bend"), axis("twist")),
    );
    const readings = Array.from({ length: readingCount }, (_, i) => {
      const rid: string = `read_${i}`;
      return {
        get id(): string {
          ++readingIdReads;
          return rid;
        },
        joint: `to-link_${i + 1}`,
        axes: [axis("r")],
      };
    });
    const floor: IAutoMovieSkinFloor = {
      normal: { x: 0, y: 1, z: 0 },
      offset: -1,
      chain: [{ coordinate: { of: "to-link_1", axis: "bend" }, clearance: 0 }],
      end: { position: { x: 2, y: 0, z: 0 }, clearance: 0 },
      points: Array.from({ length: 40 }, (_, i) => ({
        position: { x: i * 0.05, y: 0, z: 0 },
        links: ["link_0", `link_${(i % (linkCount - 1)) + 1}`],
        weights: [0.5, 0.5],
      })),
    };
    const targets = Array.from({ length: readingCount }, (_, i) => ({
      name: `t_${i}`,
      positions: new Array<number>(9).fill(0),
      normals: null,
      weight: weigh(`read_${i}`, "r"),
    }));
    const model: IAutoMovieModel = {
      id: "big", name: null, origin: "generated", materials: [], asset: null, body: null,
      rig: {
        rig: { type: "rig", id: "big", links, joints },
        root: at(0),
        readings,
        floors: [floor],
        twists: Array.from({ length: 16 }, (_, i) => ({
          follower: { of: `to-link_${i + 1}`, axis: "twist" },
          segment: `link_${i + 1}`,
          parent: `link_${i}`,
          end: `link_${i + 2}`,
          fraction: 0.5,
        })),
      },
      parts: [{
        id: "skin", name: null, material: null, attachedBone: null, transform: null,
        geometry: {
          type: "mesh",
          mesh: {
            positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2],
            skin: { joints: ["link_0", "link_1"], boneIndices: [0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], weights: [0.5, 0.5, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] },
            targets,
          },
        },
      }],
    };
    const answer = validateModel({ model });
    assert.equal(answer.success, true);
    // Old isRead() scanned readings.find per target factor (~300+ reading.id reads);
    // indexing readings once reads each reading.id at most 3 times (<= 72 reads).
    assert.ok(readingIdReads <= 3 * readingCount, `expected <= ${3 * readingCount} reading.id reads, got ${readingIdReads}`);
  });
});
