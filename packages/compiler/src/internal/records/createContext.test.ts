import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DECLARATION_KINDS } from "../test/DECLARATION_KINDS";
import { createSession } from "../session/createSession";
import { productionServices } from "../session/productionServices";
import { box } from "../test/box";
import { Frame } from "./Frame";
import type { IFrame } from "./IFrame";
import type { IPlace } from "./IPlace";
import type { IRequest } from "./IRequest";
import { createContext } from "./createContext";
import { createStore } from "./createStore";
import type { IForest } from "./inputs/IForest";
import { emptyForest } from "./inputs/emptyForest";
import { stage } from "./inputs/stage";

test("sibling family access expires with its query even if the entry stays open", (): void => {
  const session = createSession({}, productionServices);
  try {
    const entry = session.open("drawing");
    assert.ok(session.database.submit("drawing", [box()]).success);
    const expired: (() => unknown)[] = [];
    const marker = new Error("stop");
    const inspect = session.database.register<boolean, number, never>({
      name: "inspect-extent",
      execute(context, { input }) {
        const read = () => context.request!.model.product("box", { type: "restExtent" });
        const measured = read();
        assert.ok(measured.success);
        expired.push(read);
        if (input) throw marker;
        return { success: true, value: measured.value.max.x - measured.value.min.x };
      },
    });
    const run = (input: boolean) => entry.run({}, (context) => inspect(context, { input }));
    assert.equal(run(false).value, 1);
    assert.throws(() => run(true), (error) => error === marker);
    assert.ok(session.database.submit("drawing", { update: [box(3)] }).success);
    assert.equal(run(false).value, 3);
    assert.equal(expired.length, 3);
    for (const read of expired) assert.throws(read, /Expired compiler context/);
  } finally {
    session.database.close();
  }
});

test("a query runs named stages through the host's kept results, unless the session has providers of its own", (): void => {
  const staged: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [box()], 2);
  assert.ok(staged.success);
  const forest: IForest = staged.value;
  const place: IPlace = { entry: "", view: "0::", base: forest, forest, chain: [], owner: undefined };
  const asked: string[] = [];
  const keep: NonNullable<IAutoMovieCompilerQueryContext["keep"]> = <Input, Output>(
    name: string, run: (input: Input) => Output, input: Input,
  ): Output => {
    asked.push(name);
    return run(input);
  };
  function open(props: Parameters<typeof createStore>[0]): [IAutoMovieCompilerQueryContext, IRequest] {
    const request: IRequest = {
      store: createStore(props), number: 1, base: forest, bases: new Set([forest]), running: new Map(),
      aside: new Map(), units: new Set(), admitted: new Set(), loose: new Set(),
    };
    const frame = new Frame(place, place, [], `${String(forest.stamp).length}:${forest.stamp}`, null, { used: false });
    const context: IAutoMovieCompilerQueryContext = createContext(request, frame);
    request.context = context;
    return [context, request];
  }
  const double = (value: number): number => 2 * value;
  const [context, request] = open({ keep });
  assert.equal(context.keep!("double", double, 3), 6);
  assert.deepEqual(asked, ["double"]);
  request.context = undefined;
  assert.throws(() => context.keep!("late", double, 3), /Expired compiler context/);
  assert.deepEqual(asked, ["double"]);
  // A kept answer cannot see the code of a provider of the session.
  for (const props of [
    {},
    { keep, modelFactories: {} },
    { keep, generators: [{ version: "1" } as never] },
    { keep, environmentKinds: new Map([["room", {} as never]]) },
  ])
    assert.equal(open(props)[0].keep, undefined);
});

test("only a computation that is kept writes down what it reads", (): void => {
  const staged: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [box()], 2);
  assert.ok(staged.success);
  const forest: IForest = staged.value;
  const request: IRequest = {
    store: createStore({}), number: 1, base: forest, bases: new Set([forest]), running: new Map(),
    aside: new Map(), units: new Set(), admitted: new Set(), loose: new Set(),
  };
  const place: IPlace = { entry: "", view: "0::", base: forest, forest, chain: [], owner: undefined };
  function project(edges: IFrame["edges"]): void {
    const frame = new Frame(place, place, [], `${String(forest.stamp).length}:${forest.stamp}`, edges, { used: false });
    const context: IAutoMovieCompilerQueryContext = createContext(request, frame);
    assert.equal(frame.reads.inputs, undefined);
    request.context = context;
    assert.deepEqual(context.index("model").map((item) => item.id), ["box"]);
    const parts = context.member("model", "box")!.child("parts")!;
    assert.deepEqual(parts.named("shape")!.value, box().parts[0]);
    assert.equal(parts.named("missing"), undefined);
    assert.equal(frame.reads.inputs !== undefined, edges !== null);
  }
  project(null);
  const edges: NonNullable<IFrame["edges"]> = [];
  project(edges);
  assert.deepEqual(edges.map((edge) => edge.type === "input" && [edge.mode, edge.path, edge.digest === undefined]), [
    ["index", [], false],
    ["presence", [], false],
    ["presence", ["parts"], false],
    ["value", ["parts", { id: "shape" }], false],
    ["presence", ["parts", { id: "missing" }], true],
  ]);
});
