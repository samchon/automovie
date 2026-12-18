import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelPose,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { compileModelDeclaration } from "../compileModelDeclaration";
import { prepareCompiledModel } from "./prepareCompiledModel";

function compile(
  stated: Partial<IAutoMovieModelDeclaration>,
): IAutoMovieCompiledModel {
  const result = compileModelDeclaration({
    name: "machine",
    dimensions: {
      family: "machine",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [],
    physics: { material: "steel", density: 1000 },
    ...stated,
  });
  if (!result.success) assert.fail(JSON.stringify(result.errors, null, 2));
  return result.value.model;
}

function pose(
  model: IAutoMovieCompiledModel,
  state: Record<string, number>,
): IAutoMovieCompiledModelPose {
  const result = prepareCompiledModel(model).pose(state);
  if (!result.success) assert.fail(JSON.stringify(result.errors, null, 2));
  return result.value;
}

/** The joints a refused state names, with what each accepts. */
function refuse(
  model: IAutoMovieCompiledModel,
  state: Record<string, number>,
): (readonly [string, unknown])[] {
  const result = prepareCompiledModel(model).pose(state);
  assert.equal(result.success, false);
  return result.success
    ? []
    : result.errors.map(({ axis, feasible }) => [axis, feasible] as const);
}

function part(
  { parts }: IAutoMovieCompiledModelPose,
  id: string,
): IAutoMovieTransform {
  return parts.find((one) => one.id === id)!.transform!;
}

function site(
  { affordances }: IAutoMovieCompiledModelPose,
  id: string,
): IAutoMovieAffordance {
  return affordances.find((one) => one.id === id)!;
}

function box(id: string, x: number, y: number, z: number): IAutoMovieModelElement {
  return { id, shape: { type: "box", width: x, height: y, depth: z } };
}

function fixed(
  id: string,
  offset: IAutoMovieVector3,
): IAutoMovieModelConnection {
  return { parent: { part: null, offset }, child: { part: id } };
}

/** A leaf 1 m wide hinged at the origin, with a handle that turns on it. */
const DOOR: IAutoMovieCompiledModel = compile({
  parts: [box("frame", 0.1, 2, 0.1), box("leaf", 1, 2, 0.04), box("lever", 0.1, 0.02, 0.02)],
  connections: [
    fixed("frame", { x: -0.05, y: 0, z: 0 }),
    fixed("leaf", { x: 0.5, y: 0, z: 0 }),
    fixed("lever", { x: 0.9, y: 0, z: 0.03 }),
  ],
  joints: [
    {
      id: "hinge",
      kind: "hinge",
      at: { part: null },
      carries: ["leaf"],
      travel: 120,
    },
    {
      id: "latch",
      kind: "knob",
      at: {
        part: "leaf",
        offset: { x: 0.4, z: 0.03 },
        facing: { out: { x: 0, y: 0, z: 1 } },
      },
      carries: ["lever"],
      travel: 60,
    },
  ],
  sites: [
    {
      id: "edge",
      kind: "surface",
      at: { part: "leaf", align: { x: "max" } },
    },
  ],
});

describe("prepareCompiledModel", () => {
  it("leaves the model at rest without a state", () => {
    const { parts, affordances, travels } = pose(DOOR, {});
    assert.deepEqual(parts, DOOR.parts);
    assert.deepEqual(affordances, DOOR.affordances);
    assert.deepEqual([...travels], [
      ["hinge", 0],
      ["latch", 0],
    ]);
  });

  it("turns what a hinge carries about its axis and leaves the rest", () => {
    const open: IAutoMovieCompiledModelPose = pose(DOOR, { hinge: 90 });
    // A quarter turn about +Y takes +X to -Z.
    assert.ok(
      vclose(part(open, "leaf").translation, { x: 0, y: 0, z: -0.5 }, 1e-12),
    );
    assert.ok(
      vclose(part(open, "lever").translation, { x: 0.03, y: 0, z: -0.9 }, 1e-12),
    );
    assert.ok(
      vclose(site(open, "edge").frame.translation, { x: 0, y: 0, z: -1 }, 1e-12),
    );
    assert.deepEqual(open.parts[0], DOOR.parts[0]);
  });

  it("turns a joint on the joint it rides", () => {
    const { rotation } = part(pose(DOOR, { hinge: 90, latch: 30 }), "lever");
    // The lever's own +X, turned about the leaf's +Z, then with the leaf.
    const own: IAutoMovieVector3 = rotateVector(rotation, { x: 1, y: 0, z: 0 });
    assert.ok(
      vclose(own, { x: 0, y: 0.5, z: -Math.sqrt(3) / 2 }, 1e-12),
      JSON.stringify(own),
    );
  });

  it("refuses a value outside a joint's travel and a joint it lacks", () => {
    assert.deepEqual(refuse(DOOR, { hinge: 121 }), [
      ["hinge", { kind: "range", minimum: 0, maximum: 120, unit: "degrees" }],
    ]);
    assert.deepEqual(refuse(DOOR, { bolt: 1, latch: Number.NaN }), [
      ["articulation", { kind: "alternatives", values: ["hinge", "latch"] }],
      ["latch", null],
    ]);
  });

  it("slides and presses along the axes their kinds state", () => {
    const model: IAutoMovieCompiledModel = compile({
      parts: [box("drawer", 1, 1, 1), box("key", 1, 1, 1)],
      joints: [
        {
          id: "slide",
          kind: "slider",
          at: { part: null },
          carries: ["drawer"],
          travel: 0.4,
        },
        {
          id: "press",
          kind: "button",
          at: { part: null },
          carries: ["key"],
          travel: 0.01,
        },
      ],
    });
    const moved: IAutoMovieCompiledModelPose = pose(model, {
      slide: 0.3,
      press: 0.01,
    });
    assert.ok(
      vclose(part(moved, "drawer").translation, { x: 0.3, y: 0, z: 0 }),
    );
    assert.ok(
      vclose(part(moved, "key").translation, { x: 0, y: -0.01, z: 0 }),
    );
  });

  it("drives a follower by its leader, and back when it may", () => {
    const shared = {
      kind: "wheel",
      carries: [],
      at: { part: null },
      travel: 100,
    } as const;
    const model: IAutoMovieCompiledModel = compile({
      parts: [box("hub", 1, 1, 1)],
      joints: [
        { ...shared, id: "lead" },
        {
          ...shared,
          id: "back",
          follows: { type: "ratio", id: "lead", ratio: -0.5, reversible: true },
        },
        {
          ...shared,
          id: "tied",
          follows: {
            type: "table",
            id: "lead",
            table: [
              { leader: -100, follower: -20 },
              { leader: 0, follower: 0 },
              { leader: 100, follower: 40 },
            ],
          },
        },
      ],
    });
    assert.deepEqual([...pose(model, { back: 30 }).travels], [
      ["lead", -60],
      ["back", 30],
      ["tied", -12],
    ]);
    assert.deepEqual(
      refuse(model, { tied: 1 }).map(([axis]) => axis),
      ["tied"],
    );
  });

  it("drives a chain of followers back to its first leader", () => {
    // A screw's handle, the rise it drives and the tube that rests on it.
    const shared = {
      kind: "wheel",
      carries: [],
      at: { part: null },
      travel: 100,
    } as const;
    const model: IAutoMovieCompiledModel = compile({
      parts: [box("hub", 1, 1, 1)],
      joints: [
        { ...shared, id: "handle" },
        {
          ...shared,
          id: "rise",
          follows: { type: "ratio", id: "handle", ratio: 0.5, reversible: true },
        },
        {
          ...shared,
          id: "tube",
          follows: { type: "ratio", id: "rise", ratio: -0.25, reversible: true },
        },
        {
          ...shared,
          id: "stiff",
          follows: { type: "ratio", id: "rise", ratio: 1 },
        },
        {
          ...shared,
          id: "beyond",
          follows: { type: "ratio", id: "stiff", ratio: 1, reversible: true },
        },
        {
          ...shared,
          id: "gauge",
          follows: { type: "ratio", id: "handle", ratio: -0.5, reversible: true },
        },
      ],
    });
    assert.deepEqual([...pose(model, { tube: 5 }).travels], [
      ["handle", -40],
      ["rise", -20],
      ["tube", 5],
      ["stiff", -20],
      ["beyond", -20],
      ["gauge", 20],
    ]);
    // A caller's change to one pose's coupling reaches no other pose.
    const changed = site(pose(model, { tube: 5 }), "rise");
    assert.ok(changed.follows?.type === "ratio");
    (changed.follows as { ratio: number }).ratio = 9;
    const states: Record<string, number>[] = [{}, { tube: 5 }];
    for (const state of states)
      assert.deepEqual(site(pose(model, state), "rise").follows, {
        type: "ratio",
        id: "handle",
        ratio: 0.5,
        reversible: true,
      });
    // Two followers of one unstated handle agree on it, or the later one is
    // refused whichever comes first, near or through the chain.
    assert.equal(
      [...pose(model, { rise: 10, gauge: -10 }).travels].at(0)![1],
      20,
    );
    assert.deepEqual(
      refuse(model, { rise: 10, gauge: -5 }).map(([axis]) => axis),
      ["gauge"],
    );
    assert.deepEqual(
      refuse(model, { gauge: -5, rise: 10 }).map(([axis]) => axis),
      ["rise"],
    );
    assert.deepEqual(
      refuse(model, { tube: 5, gauge: 0 }).map(([axis]) => axis),
      ["gauge"],
    );
    assert.deepEqual(
      refuse(model, { gauge: 0, tube: 5 }).map(([axis]) => axis),
      ["tube"],
    );
    assert.deepEqual([...pose(model, { handle: -40, tube: 5 }).travels].at(2), [
      "tube",
      5,
    ]);
    // The handle and the tube at odds, and a chain with no way back past
    // `stiff`, are refused.
    assert.deepEqual(
      refuse(model, { handle: 0, tube: 1 }).map(([axis]) => axis),
      ["tube"],
    );
    assert.deepEqual(
      refuse(model, { beyond: 1 }).map(([axis]) => axis),
      ["stiff"],
    );
    // A follower stated past its own range is refused, not read back to the
    // nearest place a table reaches.
    const tabled: IAutoMovieCompiledModel = compile({
      parts: [box("hub", 1, 1, 1)],
      joints: [
        { ...shared, id: "handle" },
        {
          ...shared,
          id: "tube",
          travel: 12,
          follows: {
            type: "table",
            id: "handle",
            table: [
              { leader: -100, follower: -8 },
              { leader: 0, follower: 0 },
              { leader: 100, follower: 12 },
            ],
            reversible: true,
          },
        },
      ],
    });
    assert.deepEqual([...pose(tabled, { tube: 12 }).travels], [
      ["handle", 100],
      ["tube", 12],
    ]);
    assert.deepEqual(
      refuse(tabled, { tube: 13 }).map(([axis]) => axis),
      ["tube"],
    );
  });

  it("carries a pedal round its crank with the plate level", () => {
    const model: IAutoMovieCompiledModel = compile({
      parts: [box("arm", 0.17, 0.02, 0.02), box("plate", 0.1, 0.02, 0.1)],
      connections: [
        fixed("arm", { x: 0.085, y: 0, z: 0 }),
        fixed("plate", { x: 0.17, y: 0, z: 0 }),
      ],
      joints: [
        {
          id: "crank",
          kind: "crank",
          at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
          carries: ["arm"],
        },
        {
          id: "pedal",
          kind: "pedal",
          at: { part: "plate" },
          carries: ["plate"],
          rides: "crank",
          travel: 0.05,
        },
      ],
    });
    for (const turn of [37, 400, -90]) {
      const { translation, rotation } = part(
        pose(model, { crank: turn }),
        "plate",
      );
      const angle: number = (turn * Math.PI) / 180;
      assert.ok(
        vclose(
          translation,
          { x: 0.17 * Math.cos(angle), y: 0.17 * Math.sin(angle), z: 0 },
          1e-12,
        ),
      );
      assert.ok(qclose(rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-12));
    }
  });

  it("lays a line again between ends that moved and keeps its grip on it", () => {
    const model: IAutoMovieCompiledModel = compile({
      parts: [box("post", 0.1, 0.1, 0.1), box("carriage", 0.1, 0.1, 0.1)],
      joints: [
        {
          id: "run",
          kind: "slider",
          at: { part: null },
          carries: ["carriage"],
          travel: 5,
        },
      ],
      sites: [
        {
          id: "pull",
          kind: "handle",
          symmetry: "round",
          at: { part: "carriage", offset: { z: 1 } },
        },
      ],
      lines: [
        {
          id: "cord",
          from: { part: "post", offset: { y: 1 } },
          to: { part: null, contact: "pull", overhang: 0.5 },
          radius: 0.005,
          length: 3,
        },
      ],
    });
    const from: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    for (const run of [0, 1, 4]) {
      const moved: IAutoMovieCompiledModelPose = pose(model, { run });
      const state = moved.line("cord");
      assert.ok(state.success);
      const held: number = Math.hypot(run, 1, 1);
      assert.ok(vclose(state.value.from, from));
      assert.ok(nclose(state.value.length, held + 0.5));
      assert.equal(state.value.slack, held + 0.5 < 3);
      const along: IAutoMovieVector3 = rotateVector(
        site(moved, "pull").frame.rotation,
        { x: 1, y: 0, z: 0 },
      );
      // The grip may face either way along the cord.
      const share: number =
        (run * along.x - along.y + along.z) / held;
      assert.ok(nclose(Math.abs(share), 1));
      const { geometry } = moved.parts.find(({ id }) => id === "cord")!;
      assert.ok(geometry.type === "primitive");
      assert.ok(geometry.shape.type === "cylinder");
      assert.ok(nclose(geometry.shape.height, held + 0.5));
    }
  });

  it("reads one site as the whole pose gives it", () => {
    const reader = prepareCompiledModel(DOOR);
    const rest = reader.pose({});
    assert.ok(rest.success);
    const read = reader.site(rest.value)!;
    const state = { hinge: 50, latch: 20 };
    for (const { id } of DOOR.affordances)
      assert.deepEqual(read(id, state), site(pose(DOOR, state), id));
    const refused = read.select!("edge")({ hinge: 500 })!;
    assert.equal(refused.success, false);
    assert.deepEqual(refused.value, site(rest.value, "edge"));
    assert.deepEqual(read.select!("none")(state), {
      success: true,
      value: null,
    });
  });

  it("gives each solid part a collider where the part stands", () => {
    const open: IAutoMovieCompiledModelPose = pose(DOOR, { hinge: 90 });
    const shape = open.shapes().find(({ id }) => id === "leaf")!;
    assert.deepEqual(
      shape.transform.position,
      part(open, "leaf").translation,
    );
    assert.equal(open.shapes().length, DOOR.parts.length);
  });

  it("takes the place a rig gives its parts as rest", () => {
    const lift: IAutoMovieVector3 = { x: 3, y: 1, z: 2 };
    const lifted = (frame: IAutoMovieTransform): IAutoMovieTransform => ({
      ...frame,
      translation: {
        x: frame.translation.x + lift.x,
        y: frame.translation.y + lift.y,
        z: frame.translation.z + lift.z,
      },
    });
    const carried: IAutoMovieCompiledModel = prepareCompiledModel(DOOR).carry(
      DOOR.parts.map((one) => ({ ...one, transform: lifted(one.transform!) })),
      DOOR.affordances.map(({ frame }) => lifted(frame)),
    );
    const open: IAutoMovieCompiledModelPose = pose(carried, { hinge: 90 });
    assert.ok(
      vclose(part(open, "leaf").translation, { x: 3, y: 1, z: 1.5 }, 1e-12),
    );
    assert.throws(() => prepareCompiledModel(DOOR).carry(DOOR.parts, []));
  });
});
