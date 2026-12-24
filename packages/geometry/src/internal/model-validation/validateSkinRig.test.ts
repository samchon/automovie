import type {
  IAutoMovieModel,
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieRigidTransform,
  IAutoMovieRigJoint,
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
  location: { file: "crane.ts", line: 1, column: 1 },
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
    id: "crane", name: null, origin: "generated", skeleton: null, materials: [], asset: null, body: null,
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
    assert.deepEqual(told({}, { joints: ["boom", "tail"], attached: "hips" }), [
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

  test("the links make one tree, and a ring of links is told and not followed", (): void => {
    assert.deepEqual(told({ rig: { ...CRANE, joints: [...CRANE.joints!, joint("hook", "mast", axis("back"))] } }), [
      "rig.rig.joints[3].id",
      "rig.rig.joints[3].child",
    ]);
    assert.deepEqual(told({ rig: { ...CRANE, joints: CRANE.joints!.slice(0, 2) } }), ["rig.rig.links"]);
  });
});
