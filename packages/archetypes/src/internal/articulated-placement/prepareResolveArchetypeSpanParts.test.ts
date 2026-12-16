import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieArchetypeError, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../test/archetypes/assertArchetypeRefused";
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

function state(from: IAutoMovieVector3, to: IAutoMovieVector3): AutoMovieArchetype.IAdmission<AutoMovieArchetypeSpan.IState> {
  return {
    success: true,
    value: { from, to, length: Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z), slack: false },
  };
}

test("rebuilds each line's cylinder between its read ends, upright +Y along the line", (): void => {
  const resolve = requireArchetypeFixture(prepareResolveArchetypeSpanParts("rig", [line("cord", "post")], [cylinder("post"), cylinder("cord")]));
  const { parts, states } = requireArchetypeFixture(resolve([cylinder("post"), cylinder("cord")], () => state({ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 4 })));
  assert.equal(states[0]?.length, 5);
  const cord = parts[1];
  assert.ok(cord?.geometry.type === "primitive" && cord.geometry.shape.type === "cylinder" && cord.transform);
  assert.equal(cord.geometry.shape.height, 5);
  assert.equal(cord.geometry.shape.radius, 0.02);
  assert.deepEqual(cord.transform.translation, { x: 1.5, y: 0, z: 2 });
  const up = AutoMovieCoreQuaternion.rotateVector(cord.transform.rotation, { x: 0, y: 1, z: 0 });
  assert.ok(Math.hypot(up.x - 0.6, up.y, up.z - 0.8) <= ROUNDING);
});

test("reads a line carried on another line after its carrier, whatever the declaration order", (): void => {
  const rest: IAutoMovieModelPart[] = [cylinder("post"), cylinder("first"), cylinder("second")];
  for (const spans of [
    [line("second", "first"), line("first", "post")],
    [line("first", "post"), line("second", "first")],
  ]) {
    const read: string[] = [];
    const resolve = requireArchetypeFixture(prepareResolveArchetypeSpanParts("rig", spans, rest));
    requireArchetypeFixture(resolve(rest, (span) => {
      read.push(span.id);
      return state({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    }));
    assert.deepEqual(read, ["first", "second"]);
  }
});

test("halves each end before summing where their sum would overflow", (): void => {
  const resolve = requireArchetypeFixture(prepareResolveArchetypeSpanParts("rig", [line("cord", "post")], [cylinder("post"), cylinder("cord")]));
  const far: AutoMovieArchetypeSpan.IState = { from: { x: 1.5e308, y: 0, z: 0 }, to: { x: 1.7e308, y: 0, z: 0 }, length: 2e307, slack: false };
  const x: number | undefined = requireArchetypeFixture(resolve(
    [cylinder("post"), cylinder("cord")],
    () => ({ success: true, value: far }),
  )).parts[1]?.transform?.translation.x;
  assert.ok(x !== undefined && Math.abs(x - 1.6e308) <= 1.6e308 * Number.EPSILON, `${x}`);
});

test("refuses a repeated line, a line without its cylinder part, and a cycle of lines", (): void => {
  assertArchetypeRefused(prepareResolveArchetypeSpanParts("rig", [line("cord", "post"), line("cord", "post")], [cylinder("cord")]), {
    domain: "archetype",
    axis: "cord",
    feasible: null,
  });
  const box: IAutoMovieModelPart = { ...cylinder("cord"), geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } } };
  for (const rest of [[], [box]])
    assertArchetypeRefused(prepareResolveArchetypeSpanParts("rig", [line("cord", "post")], rest), { axis: "cord" });
  const cyclic: IAutoMovieModelPart[] = [cylinder("a"), cylinder("b")];
  assertArchetypeRefused(prepareResolveArchetypeSpanParts("rig", [line("a", "b"), line("b", "a")], cyclic),
    { axis: "span", path: "$input.spans[1].from.part", value: "a" });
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

  const resolve = requireArchetypeFixture(prepareResolveArchetypeSpanParts("chain", spans, countedRest));
  const preparedReads: number = restReads;
  assert.ok(preparedReads > 0);

  const callerParts: IAutoMovieModelPart[] = rawParts.map((p) => ({ ...p }));
  const snapshot: IAutoMovieModelPart[] = structuredClone(callerParts);
  const expectedOrder: string[] = Array.from({ length: depth }, (_: unknown, i: number): string => `span-${i}`);

  for (const height of [2, 0.5, 4]) {
    const visited: string[] = [];
    const result = requireArchetypeFixture(resolve(callerParts, (span) => {
      visited.push(span.id);
      return state({ x: 0, y: 0, z: 0 }, { x: 0, y: height, z: 0 });
    }));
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

test("only unique, admitted cylinders may close an attachment cycle", (): void => {
  const pair: AutoMovieArchetypeSpan.ISpan[] = [line("a", "b"), line("b", "a")];
  const box: IAutoMovieModelPart = {
    ...cylinder("a"),
    geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
  };
  for (const [spans, parts, expected] of [
    [pair, [cylinder("b")], [["spans[0].id", "a"], ["spans[1].from.part", "a"]]],
    [pair, [box, cylinder("b")], [["spans[0].id", "a"]]],
    [pair, ["a", "b", "a"].map(cylinder), [["parts[2].id", "a"]]],
    [[...pair, line("a", "b")], ["a", "b"].map(cylinder), [["spans[2].id", "a"]]],
  ] as const) {
    const plan: ReturnType<typeof prepareResolveArchetypeSpanParts> =
      prepareResolveArchetypeSpanParts("rig", spans, parts);
    assert.ok(!plan.success);
    assert.deepEqual(plan.errors.map(({ path, value }: IAutoMovieArchetypeError): readonly unknown[] =>
      [path, value]), expected.map(([path, value]: readonly [string, string]): string[] =>
      [`$input.${path}`, value]));
  }
});

test("independent cycles refuse preparation at the closing carriers in endpoint order", (): void => {
  const rest: IAutoMovieModelPart[] = ["a", "b", "post", "free", "loop"].map(cylinder);
  // The first component starts at 0 but closes at 3, after the self-loop.
  for (const mixed of [false, true]) {
    const b: AutoMovieArchetypeSpan.ISpan = line("b", mixed ? "missing" : "post");
    b.to = { type: "part", part: "a", at: { x: 0, y: 1, z: 0 } };
    const plan: ReturnType<typeof prepareResolveArchetypeSpanParts> =
      prepareResolveArchetypeSpanParts("rig", [
        line("a", "b"), line("loop", "loop"), line("free", "post"), b,
      ], rest);
    let reads: number = 0;
    if (plan.success)
      plan.value(rest, (): ReturnType<typeof state> => {
        ++reads;
        return state({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
      });
    assert.equal(reads, 0);
    assert.ok(!plan.success);
    assert.deepEqual(plan.errors.map(({ axis, path, value }: IAutoMovieArchetypeError): readonly unknown[] =>
      [axis, path, value]), [
      ["span", "$input.spans[1].from.part", "loop"],
      ...(mixed ? [["span", "$input.spans[3].from.part", "missing"]] : []),
      ["span", "$input.spans[3].to.part", "a"],
    ]);
  }
});

test("ready lines run before a newly released lower ordinal even on a repeated attachment", (): void => {
  const child: AutoMovieArchetypeSpan.ISpan = line("child", "first");
  child.to = { type: "part", part: "first", at: { x: 0, y: 1, z: 0 } };
  const rest: IAutoMovieModelPart[] = ["post", "first", "child", "second"].map(cylinder);
  const plan: ReturnType<typeof prepareResolveArchetypeSpanParts> =
    prepareResolveArchetypeSpanParts("rig", [child, line("first", "post"), line("second", "post")], rest);
  assert.ok(plan.success);
  const visited: string[] = [];
  const result: ReturnType<typeof plan.value> = plan.value(rest,
    (span: AutoMovieArchetypeSpan.ISpan): ReturnType<typeof state> => {
      visited.push(span.id);
      return state({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    });
  assert.ok(result.success);
  assert.deepEqual(visited, ["first", "second", "child"]);
});

test("line outputs follow the current part ids even when every part is a cylinder", (): void => {
  const post: IAutoMovieModelPart = cylinder("post");
  const cord: IAutoMovieModelPart = cylinder("cord");
  const plan: ReturnType<typeof prepareResolveArchetypeSpanParts> =
    prepareResolveArchetypeSpanParts("rig", [line("cord", "post")], [post, cord]);
  assert.ok(plan.success);
  function read(): ReturnType<typeof state> {
    return state({ x: 0, y: 0, z: 0 }, { x: 0, y: 3, z: 4 });
  }
  const swapped: ReturnType<typeof plan.value> = plan.value([cord, post], read);
  assert.ok(swapped.success);
  assert.equal(swapped.value.parts[1], post);
  const rebuilt: IAutoMovieModelPart = swapped.value.parts[0]!;
  assert.ok(rebuilt.geometry.type === "primitive" && rebuilt.geometry.shape.type === "cylinder");
  // Exact 3-4-5 right triangle, in metres.
  assert.ok(Object.is(rebuilt.geometry.shape.height, 5));
  assertArchetypeRefused(plan.value([post], read), { axis: "cord" });
  assert.ok(plan.value([post, cord], read).success);
});

test("live carrier swaps rebind the retained index and ambiguous names fail before a span read", (): void => {
  const post: IAutoMovieModelPart = cylinder("post");
  const cord: IAutoMovieModelPart = cylinder("cord");
  const base: IAutoMovieModelPart = cylinder("base");
  const plan: ReturnType<typeof prepareResolveArchetypeSpanParts> =
    prepareResolveArchetypeSpanParts("rig", [line("cord", "post")], [post, cord, base]);
  assert.ok(plan.success);
  const slots: (number | undefined)[] = [];
  function read(
    span: AutoMovieArchetypeSpan.ISpan,
    parts: readonly IAutoMovieModelPart[],
    indices: ReadonlyMap<string, number>,
  ): ReturnType<typeof state> {
    assert.equal(span.id, "cord");
    slots.push(indices.get("post"));
    assert.equal(parts[indices.get("post")!], post);
    return state({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
  }
  assert.ok(plan.value([base, cord, post], read).success);
  assertArchetypeRefused(plan.value([post, cord, cylinder("post")], read), { axis: "post" });
  assertArchetypeRefused(plan.value([post, cord, base, cylinder("cord")], read), { axis: "cord" });
  assert.ok(plan.value([post, cord, base], read).success);
  assert.deepEqual(slots, [2, 0]);
});

test("reports independent cylinder and carrier errors in declaration order", (): void => {
  const result: ReturnType<typeof prepareResolveArchetypeSpanParts> =
    prepareResolveArchetypeSpanParts("rig", [
      line("a", "post"), line("a", "post"), line("b", "missing"), line("c", "post"),
    ], ["a", "b", "post"].map(cylinder));
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ path }: IAutoMovieArchetypeError): string => path),
    ["$input.spans[1].id", "$input.spans[2].from.part", "$input.spans[3].id"]);
});
