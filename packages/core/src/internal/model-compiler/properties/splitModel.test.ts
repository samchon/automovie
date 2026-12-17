import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { compileModelDeclaration } from "../compileModelDeclaration";
import { splitModel } from "./splitModel";

const BOX = { type: "box", width: 1, height: 1, depth: 1 } as const;

/** A cupboard whose door and knob break off, with a shelf that stays. */
function compile(
  changes: Partial<IAutoMovieModelDeclaration> = {},
): IAutoMovieCompiledModel {
  const result = compileModelDeclaration({
    name: "cupboard",
    dimensions: {
      family: "cupboard",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [
      { id: "case", shape: BOX, mass: 6 },
      { id: "door", shape: BOX, mass: 3, surface: "wood" },
      { id: "knob", shape: BOX, mass: 1 },
    ],
    connections: [
      { parent: { part: null, offset: { z: 2 } }, child: { part: "door" } },
      { parent: { part: "door", offset: { z: 1 } }, child: { part: "knob" } },
    ],
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: { part: "case" },
        carries: ["door", "knob"],
      },
    ],
    sites: [
      { id: "pull", kind: "handle", at: { part: "knob" } },
      { id: "shelf", kind: "surface", at: { part: "case" } },
    ],
    fragments: [{ id: "leaf", parts: ["door", "knob"] }],
    physics: {
      mass: 10,
      material: "wood",
      outcome: { fracture: 50, glance: 30 },
    },
    ...changes,
  } as IAutoMovieModelDeclaration);
  assert.ok(result.success, JSON.stringify(result.success || result.errors));
  return result.value.model;
}

function split(
  model: IAutoMovieCompiledModel,
  energy: number,
  momentum: IAutoMovieVector3 = { x: 0, y: 0, z: 8 },
): IAutoMovieCompiledModel.ISplit | null {
  const result = splitModel(model, { energy, momentum });
  assert.ok(result.success);
  return result.value;
}

const ids = (entries: readonly { id: string }[]): string[] =>
  entries.map(({ id }): string => id);

describe("splitModel", () => {
  it("holds below its fracture energy and breaks at it", () => {
    assert.equal(split(compile(), 49.9), null);
    assert.notEqual(split(compile(), 50), null);
  });

  it("leaves a case open when its door breaks off", () => {
    const model: IAutoMovieCompiledModel = compile({
      sites: [
        {
          id: "inside",
          kind: "cavity",
          at: { part: "case" },
          rides: null,
          width: 0.8,
          depth: 0.8,
          height: 0.8,
          gate: "hinge",
          retention: "lid-closed",
        },
      ],
    });
    assert.equal(model.affordances.find(({ id }) => id === "inside")!.gate, "hinge");
    const inside = split(model, 50)!.remainder!.affordances.find(({ id }) => id === "inside")!;
    assert.equal(inside.gate, undefined);
    assert.equal(inside.retention, "open");
  });

  it("never breaks a model that declares no energy or no fragment", () => {
    const { fracture: _, ...outcome } = { fracture: 1, glance: 30 };
    const model: IAutoMovieCompiledModel = compile({
      physics: { mass: 10, material: "wood", outcome },
    });
    assert.equal(split(model, 1e6), null);
  });

  it("keeps every part, its mass and the centre of the whole", () => {
    const model: IAutoMovieCompiledModel = compile();
    const { remainder, fragments } = split(model, 50)!;
    const pieces: IAutoMovieCompiledModel[] = [
      remainder!,
      ...fragments.map((fragment) => fragment.model),
    ];
    assert.deepEqual(
      pieces.flatMap(({ parts }) => ids(parts)).sort(),
      ids(model.parts).sort(),
    );
    const mean: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let mass: number = 0;
    for (const { properties } of pieces) {
      mass += properties!.mass;
      for (const axis of ["x", "y", "z"] as const)
        mean[axis] +=
          (properties!.mass * properties!.centerOfMass[axis]) /
          model.properties!.mass;
    }
    assert.ok(nclose(mass, 10, 1e-12));
    assert.ok(vclose(mean, model.properties!.centerOfMass, 1e-12));
  });

  it("shares the hit's momentum among every piece, what is left too", () => {
    const model: IAutoMovieCompiledModel = compile({
      joints: [],
      fragments: [
        { id: "leaf", parts: ["door"] },
        { id: "knob", parts: ["knob"], sites: ["pull"] },
      ],
    });
    const { remainder, fragments, velocity, angularVelocity } = split(
      model,
      50,
    )!;
    let momentum: number = remainder!.properties!.mass * velocity.z;
    for (const fragment of fragments)
      momentum += fragment.model.properties!.mass * velocity.z;
    assert.ok(nclose(momentum, 8, 1e-12));
    assert.equal(Math.hypot(velocity.x, velocity.y), 0);
    assert.equal(
      Math.hypot(angularVelocity.x, angularVelocity.y, angularVelocity.z),
      0,
    );
  });

  it("turns every piece as an off-centre hit turns the whole", () => {
    const model: IAutoMovieCompiledModel = compile();
    const { centerOfMass } = model.properties!;
    const strike = (offset: number): IAutoMovieCompiledModel.ISplit => {
      const result = splitModel(model, {
        energy: 50,
        momentum: { x: 0, y: 0, z: 8 },
        at: { ...centerOfMass, x: centerOfMass.x + offset },
      });
      assert.ok(result.success);
      return result.value!;
    };
    const { velocity, angularVelocity } = strike(0.25);
    // A push along +Z at +X of the centre turns +X forward, about -Y. The parts
    // are unit cubes of 6, 3 and 1 kg at 0, 2 and 3 m along Z.
    const upright: number = 10 / 6 + 6 * 0.9 ** 2 + 3 * 1.1 ** 2 + 2.1 ** 2;
    assert.ok(
      vclose(angularVelocity, { x: 0, y: -(0.25 * 8) / upright, z: 0 }, 1e-12),
    );
    assert.ok(nclose(velocity.z, 0.8, 1e-12));
    assert.ok(
      nclose(strike(-0.25).angularVelocity.y, -angularVelocity.y, 1e-12),
    );
  });

  it("refuses a momentum no body with that energy has", () => {
    const model: IAutoMovieCompiledModel = compile();
    const result = splitModel(model, {
      energy: 50,
      momentum: { x: 0, y: 0, z: 40 },
    });
    assert.ok(!result.success);
    const { feasible } = result.errors[0]!;
    assert.ok(feasible?.kind === "range");
    // 40² / (2 · 10 kg), which is then enough.
    assert.equal(feasible.minimum, 80);
    assert.notEqual(
      split(model, feasible.minimum, { x: 0, y: 0, z: 40 }),
      null,
    );
  });

  it("sends a joint with its parts, then what rides it", () => {
    const { remainder, fragments } = split(compile(), 50)!;
    assert.deepEqual(ids(remainder!.affordances), ["shelf"]);
    const [leaf] = fragments;
    assert.deepEqual(ids(leaf!.model.affordances), ["hinge", "pull"]);
    assert.equal(leaf!.model.affordances[1]!.rides, "hinge");
    assert.deepEqual(leaf!.model.surfaces, { door: "wood" });
  });

  it("leaves a joint the parts that stay with it", () => {
    const model: IAutoMovieCompiledModel = compile({
      fragments: [{ id: "knob", parts: ["knob"], sites: ["pull"] }],
    });
    const { remainder, fragments } = split(model, 50)!;
    assert.deepEqual(remainder!.affordances[0]!.parts, ["door"]);
    const [pull] = fragments[0]!.model.affordances;
    assert.equal(pull!.id, "pull");
    assert.ok(!("rides" in pull!));
  });

  it("breaks no piece again", () => {
    const { remainder, fragments } = split(compile(), 50)!;
    for (const piece of [remainder!, fragments[0]!.model]) {
      assert.equal(split(piece, 1e6), null);
      assert.equal(piece.contact!.glance, 30);
    }
  });

  it("leaves nothing of a model whose every part breaks off", () => {
    const model: IAutoMovieCompiledModel = compile({
      fragments: [{ id: "all", parts: ["case", "door", "knob"] }],
    });
    assert.equal(split(model, 50)!.remainder, null);
  });
});
