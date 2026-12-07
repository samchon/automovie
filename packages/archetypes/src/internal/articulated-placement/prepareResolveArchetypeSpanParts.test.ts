import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { prepareResolveArchetypeSpanParts } from "./prepareResolveArchetypeSpanParts";

const ROUNDING: number = 128 * Number.EPSILON;

function cylinder(id: string): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape: { type: "cylinder", radius: 1, height: 1 } },
    material: null,
    attachedBone: null,
    transform: null,
  };
}

function line(id: string, carrier: string): AutoMovieArchetypeSpan.ISpan {
  return {
    id,
    from: { type: "part", part: carrier, at: { x: 0, y: 0, z: 0 } },
    to: { type: "affordance", affordance: "ring" },
    radius: 0.02,
    length: null,
  };
}

function state(from: IAutoMovieVector3, to: IAutoMovieVector3): AutoMovieArchetypeSpan.IState {
  return { from, to, length: Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z), slack: false };
}

test("rebuilds each line's cylinder between its read ends, upright +Y along the line", (): void => {
  const resolve = prepareResolveArchetypeSpanParts("rig", [line("cord", "post")], [cylinder("post"), cylinder("cord")]);
  const { parts, states } = resolve([cylinder("post"), cylinder("cord")], () => state({ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 4 }));
  assert.equal(states[0]?.length, 5);
  const cord = parts[1];
  assert.ok(cord?.geometry.type === "primitive" && cord.geometry.shape.type === "cylinder" && cord.transform);
  assert.equal(cord.geometry.shape.height, 5);
  assert.equal(cord.geometry.shape.radius, 0.02);
  assert.deepEqual(cord.transform.translation, { x: 1.5, y: 0, z: 2 });
  const up = AutoMovieEngineQuaternion.rotateVector(cord.transform.rotation, { x: 0, y: 1, z: 0 });
  assert.ok(Math.hypot(up.x - 0.6, up.y, up.z - 0.8) <= ROUNDING);
});

test("reads a line carried on another line after its carrier, whatever the declaration order", (): void => {
  const rest: IAutoMovieModelPart[] = [cylinder("post"), cylinder("first"), cylinder("second")];
  for (const spans of [
    [line("second", "first"), line("first", "post")],
    [line("first", "post"), line("second", "first")],
  ]) {
    const read: string[] = [];
    prepareResolveArchetypeSpanParts("rig", spans, rest)(rest, (span) => {
      read.push(span.id);
      return state({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    });
    assert.deepEqual(read, ["first", "second"]);
  }
});

test("halves each end before summing where their sum would overflow", (): void => {
  const resolve = prepareResolveArchetypeSpanParts("rig", [line("cord", "post")], [cylinder("post"), cylinder("cord")]);
  const far: AutoMovieArchetypeSpan.IState = { from: { x: 1.5e308, y: 0, z: 0 }, to: { x: 1.7e308, y: 0, z: 0 }, length: 2e307, slack: false };
  const x: number | undefined = resolve([cylinder("post"), cylinder("cord")], () => far).parts[1]?.transform?.translation.x;
  assert.ok(x !== undefined && Math.abs(x - 1.6e308) <= 1.6e308 * Number.EPSILON, `${x}`);
});

test("refuses a repeated line, a line without its cylinder part, and a cycle of lines", (): void => {
  assert.throws(() => prepareResolveArchetypeSpanParts("rig", [line("cord", "post"), line("cord", "post")], [cylinder("cord")]), {
    name: "AutoMovieArchetypeRefusal",
    axis: "cord",
    feasible: null,
  });
  const box: IAutoMovieModelPart = { ...cylinder("cord"), geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } } };
  for (const rest of [[], [box]])
    assert.throws(() => prepareResolveArchetypeSpanParts("rig", [line("cord", "post")], rest), { axis: "cord" });
  const cyclic: IAutoMovieModelPart[] = [cylinder("a"), cylinder("b")];
  const resolve = prepareResolveArchetypeSpanParts("rig", [line("a", "b"), line("b", "a")], cyclic);
  assert.throws(() => resolve(cyclic, () => state({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 })), { axis: "span" });
});

test("compiles topological span order once in O(N) without re-reading rest parts or mutating caller arrays", (): void => {
  const depth: number = 24;
  const rawParts: IAutoMovieModelPart[] = [
    cylinder("anchor"),
    ...Array.from({ length: depth }, (_: unknown, i: number): IAutoMovieModelPart => cylinder(`span-${i}`)),
  ];
  // Declare spans in reverse dependency order to force full topological sorting at preparation.
  const spans: AutoMovieArchetypeSpan.ISpan[] = Array.from(
    { length: depth },
    (_: unknown, i: number): AutoMovieArchetypeSpan.ISpan => {
      const k: number = depth - 1 - i;
      return line(`span-${k}`, k === 0 ? "anchor" : `span-${k - 1}`);
    },
  );
  let restReads: number = 0;
  const countedRest: readonly IAutoMovieModelPart[] = new Proxy(rawParts, {
    get(target: IAutoMovieModelPart[], prop: string | symbol, receiver: unknown): unknown {
      if (typeof prop === "string" && /^\d+$/u.test(prop)) ++restReads;
      return Reflect.get(target, prop, receiver);
    },
  });

  const resolve = prepareResolveArchetypeSpanParts("chain", spans, countedRest);
  const preparedReads: number = restReads;
  assert.ok(preparedReads > 0);

  const callerParts: IAutoMovieModelPart[] = rawParts.map((p) => ({ ...p }));
  const snapshot: IAutoMovieModelPart[] = structuredClone(callerParts);
  const expectedOrder: string[] = Array.from({ length: depth }, (_: unknown, i: number): string => `span-${i}`);

  for (const height of [2, 0.5, 4]) {
    const visited: string[] = [];
    const result = resolve(callerParts, (span) => {
      visited.push(span.id);
      return state({ x: 0, y: 0, z: 0 }, { x: 0, y: height, z: 0 });
    });
    // Exact O(N) single visit per span in topological order.
    assert.deepEqual(visited, expectedOrder);
    assert.equal(result.states.length, depth);
    // Unaffected anchor part keeps its reference; callerParts is never mutated.
    assert.equal(result.parts[0], callerParts[0]);
    assert.deepEqual(callerParts, snapshot);
    for (let i: number = 0; i < depth; ++i) {
      const rebuilt = result.parts[i + 1]!;
      assert.ok(rebuilt.geometry.type === "primitive" && rebuilt.geometry.shape.type === "cylinder");
      assert.equal(rebuilt.geometry.shape.height, height);
    }
  }
  // Work-count guard: rest parts are read zero times during repeated resolves.
  assert.equal(restReads, preparedReads);
});
