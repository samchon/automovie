import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createStorage } from "../test/createStorage";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IBinding } from "./IBinding";
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";
import { createRecording } from "./createRecording";
import { createSharedStore } from "./createSharedStore";
import { keepResult } from "./keepResult";

/** One step of a computation. What it reads or calls next depends on what it has met so far. */
type Step =
  | { readonly type: "count" }
  | { readonly type: "read" | "sample"; readonly shift: number }
  | { readonly type: "call"; readonly target: number }
  | { readonly type: "inline"; readonly target: number; readonly shift: number };

interface ISample {
  readonly second: number;
  readonly value: number;
}

interface IQuestion {
  readonly target: number;
  readonly input: number;
  readonly local: IAutoMovieDeclaration | undefined;
}

/** What a computation runs below: the declarations alone, that of its question, or one that a computation bound. */
type Below = "declared" | "local" | "inline";

/** How often a kept and all new sessions computed, and which shapes the questions and edits had. */
interface ICompared {
  readonly kept: number;
  readonly anew: number;
  readonly met: ReadonlySet<string>;
}

const COMPUTATIONS: number = 8;
const SEQUENCES: number = 4;

/** Whole numbers from 0 up to a limit, the same for the same seed. The constants are those of Numerical Recipes. */
function createDraw(seed: number): (limit: number) => number {
  let state: number = seed;
  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 0x100000000) * limit);
  };
}

/** Without rings a computation calls only those before it. */
function drawPlan(draw: (limit: number) => number, rings: boolean): readonly (readonly Step[])[] {
  return Array.from({ length: COMPUTATIONS }, (_, own) => Array.from({ length: 1 + draw(4) }, (): Step => {
    const kind: number = draw(16);
    const target: number = rings ? draw(COMPUTATIONS) : draw(Math.max(own, 1));
    if (kind < 8 && (rings || own > 0)) return { type: "call", target };
    if (kind < 10 && !rings && own > 0) return { type: "inline", target, shift: draw(SEQUENCES) };
    if (kind < 12) return { type: "sample", shift: draw(SEQUENCES) };
    if (kind < 13) return { type: "count" };
    return { type: "read", shift: draw(SEQUENCES) };
  }));
}

/** Open a session with the computations of a plan. It tells which step it met below which declarations. */
function open(plan: readonly (readonly Step[])[], capacity: number = Infinity): {
  readonly db: IDatabase;
  readonly ask: (question: IQuestion) => { readonly success: boolean };
  readonly runs: () => number;
  readonly met: ReadonlySet<string>;
} {
  let runs: number = 0;
  let below: Below = "declared";
  const met: Set<string> = new Set();
  const db: IDatabase = createDatabase({ capacity });
  const binding: IBinding = db.bind("", []);
  function valueOf(context: IAutoMovieCompilerQueryContext, index: number): number {
    const name: unknown = context.member("sequence", `p${index % SEQUENCES}`)?.field("name")?.value;
    met.add(name === undefined ? "absent" : "present");
    return Number(name ?? "4");
  }
  /** Do something below other declarations than those around it. */
  function under<Value>(place: Below, run: () => Value): Value {
    const outer: Below = below;
    below = place;
    try {
      return run();
    } finally {
      below = outer;
    }
  }
  const samples = db.register<null, readonly ISample[], never>({
    name: "samples",
    execute(context) {
      ++runs;
      return { success: true, value: [0, 1, 2, 3].map((second) => ({ second, value: valueOf(context, second) })) };
    },
  });
  type Call = (context: IAutoMovieCompilerQueryContext, input: number) => number;
  const calls: readonly Call[] = plan.map((steps, own): Call => {
    const fetch = db.register<number, number, never>({
      name: `f${own}`,
      // Some keep one place for all their inputs.
      ...(own % 3 === 0 && { identity: (): string => "one" }),
      execute(context, { input }) {
        ++runs;
        return { success: true, value: steps.reduce((met, step) => (3 * met + take(context, step, met)) % 5, input) };
      },
    });
    return (context, input) => {
      const result: ReturnType<typeof fetch> = fetch(context, { input });
      assert.ok(result.success);
      return result.value;
    };
  });
  function take(context: IAutoMovieCompilerQueryContext, step: Step, value: number): number {
    met.add(`${step.type} below ${below}`);
    switch (step.type) {
      case "count": return context.index("sequence").length;
      case "read": return valueOf(context, step.shift + value);
      case "call": return calls[step.target]!(context, value);
      case "sample": {
        const all: ReturnType<typeof samples> = samples(context, { input: null });
        assert.ok(all.success);
        return all.value[(step.shift + value) % SEQUENCES]!.value;
      }
      case "inline": {
        const result = under("inline", () => binding({ local: sequence(`p${step.shift}`, String(value)) }, (inner) =>
          ({ success: true, value: calls[step.target]!(inner, value) })));
        assert.ok(result.success);
        return result.value;
      }
    }
  }
  return {
    db, runs: () => runs, met,
    ask: ({ target, input, local }) => under(local ? "local" : "declared", () =>
      binding({ ...(local && { local }) }, (context) => ({ success: true, value: calls[target]!(context, input) }))),
  };
}

/**
 * Edit and ask one session again and again. Every answer and every refusal is the
 * one that a new session gives.
 */
function compare(seed: number, props: { readonly rings: boolean; readonly capacity: number }): ICompared {
  const draw: ReturnType<typeof createDraw> = createDraw(seed);
  const plan: readonly (readonly Step[])[] = drawPlan(draw, props.rings);
  const kept: ReturnType<typeof open> = open(plan, props.capacity);
  const declared: Map<string, IAutoMovieDeclaration> = new Map();
  const met: Set<string> = new Set();
  let anew: number = 0;
  for (let request: number = 0; request < 25; ++request) {
    const id: string = `p${draw(SEQUENCES)}`;
    // One time in six the declaration goes, and else it comes or changes.
    const isDeclared: boolean = declared.has(id);
    if (draw(6) === 0) {
      if (declared.delete(id)) met.add("removed");
    } else {
      declared.set(id, sequence(id, String(draw(5))));
      met.add(isDeclared ? "changed" : "added");
    }
    if (draw(3) === 0) declared.set("unread", sequence("unread", String(request)));
    assert.ok(kept.db.submit("", [...declared.values()]).success);
    const question: IQuestion = {
      target: draw(COMPUTATIONS), input: draw(5),
      local: draw(4) === 0 ? sequence(`p${draw(SEQUENCES)}`, String(draw(5))) : undefined,
    };
    const fresh: ReturnType<typeof open> = open(plan);
    assert.ok(fresh.db.submit("", [...declared.values()]).success);
    const answer: ReturnType<typeof fresh.ask> = fresh.ask(question);
    assert.deepEqual(kept.ask(question), answer, `seed ${seed}, request ${request}`);
    met.add(answer.success ? "answered" : "refused");
    for (const one of fresh.met) met.add(one);
    anew += fresh.runs();
    fresh.db.close();
  }
  kept.db.close();
  return { kept: kept.runs(), anew, met };
}

/**
 * Compare one drawn plan after another until they have met every step below every
 * declaration that they can. More plans of the same kind would only repeat these shapes.
 */
function compareFrom(first: number, props: Parameters<typeof compare>[1]): Pick<ICompared, "kept" | "anew"> {
  // A ring refuses a question. Without rings every question has an answer, and a computation may bind one more declaration.
  const steps: readonly Step["type"][] = ["count", "read", "sample", "call", ...(props.rings ? [] : ["inline" as const])];
  const places: readonly Below[] = ["declared", "local", ...(props.rings ? [] : ["inline" as const])];
  const shapes: ReadonlySet<string> = new Set([
    ...steps.flatMap((step) => places.map((place) => `${step} below ${place}`)),
    "absent", "present", "added", "changed", "removed", "answered", ...(props.rings ? ["refused"] : []),
  ]);
  const missing: Set<string> = new Set(shapes);
  let kept: number = 0;
  let anew: number = 0;
  for (let seed: number = first; missing.size > 0 && seed < first + 25; ++seed) {
    const one: ICompared = compare(seed, props);
    assert.deepEqual([...one.met].filter((shape) => !shapes.has(shape)), [], `seed ${seed}`);
    for (const shape of one.met) missing.delete(shape);
    kept += one.kept;
    anew += one.anew;
  }
  assert.deepEqual([...missing], [], `25 plans from seed ${first} on do not meet these shapes`);
  return { kept, anew };
}

describe("Drawn computations over drawn edits answer as a new session does", (): void => {
  test.each([8, 16])("Bound borrowed record verification and stop equal edits at the lender (%i)", async (n) => {
    const draw = createDraw(n);
    const inputs = Array.from({ length: n }, (_, i) => i + 1 + draw(5));
    const shared = createSharedStore();
    const storage = createStorage();
    let constants = 0;
    const measured: number[][] = [];
    try {
      for (const restored of [false, true]) {
        const db = createDatabase({ shared });
        try {
          let children = 0;
          let parents = 0;
          const records = createRecording(db);
          const constant = records.record<number, number, never>({
            name: "constant", compute(_ctx, value) {
              ++constants;
              return { success: true, value };
            },
          });
          const child = records.record<null, { readonly value: number }, never>({
            name: "child", frozen: true, settled: true,
            compute(ctx) {
              ++children;
              return { success: true, value: { value: Number(ctx.member("sequence", "x")!.field("name")!.value) } };
            },
          });
          const parent = records.record<number, () => number, never>({
            name: "parent", opaque: true, borrowable: true,
            compute(ctx, index) {
              ++parents;
              const offset = Number(ctx.member("sequence", "offset")!.field("name")!.value);
              const value = child(ctx, null).value!.value + constant(ctx, inputs[index]!).value! + offset;
              return { success: true, value: () => value };
            },
          });
          assert.ok(db.submit("", [sequence("x", "1")]).success);
          const kept = await keepResult<number, IAutoMovieCompilerFinding, null>({
            store: db.store, storage, entry: "", segments: [], look: () => db.snapshot("") ?? null,
            identity: () => ({
              productionDigest: "drawn", compilerDigest: "plan", runtime: "runtime",
              platform: "platform", architecture: "architecture",
            }),
            request: { key: "child", run: () => ({
              success: true, value: read(db, (ctx) => child(ctx, null).value!.value),
            }) },
          });
          assert.ok(kept.success);
          assert.equal(children, restored ? 0 : 1);
          const pin = db.pin("");
          const ask = (run: IBinding, value: number) => {
            const answer = run({ local: sequence("offset", "2") }, (ctx) => ({
              success: true, value: inputs.map((_, index) => parent(ctx, index).value!()),
            }));
            assert.deepEqual(answer, { success: true, value: inputs.map((input) => input + 2 + value) });
          };
          const run = db.bind("", []);
          ask(run, 1);
          assert.ok(!db.submit("", { add: [sequence("x", "3")] }).success);
          ask(run, 1);
          for (const name of ["01", "2", "1"]) {
            assert.ok(db.submit("", [sequence("x", name)]).success);
            ask(run, Number(name));
          }
          measured.push([children, parents]);
          ask(db.bind(pin, []), 1);
          pin.release();
        } finally {
          db.close();
        }
      }
      assert.deepEqual([constants, measured], [new Set(inputs).size, [[4, 3 * n], [3, 3 * n]]]);
    } finally {
      shared.close();
    }
  });

  test("with inline declarations and shared places, and with fewer runs", (): void => {
    const { kept, anew } = compareFrom(1, { rings: false, capacity: Infinity });
    assert.ok(kept < anew, `${kept} runs against ${anew}`);
  });

  test("when answers are dropped after each request", (): void => {
    compareFrom(101, { rings: false, capacity: 0 });
    compareFrom(126, { rings: false, capacity: 3000 });
  });

  test("when they may need their own answer", (): void => {
    compareFrom(151, { rings: true, capacity: Infinity });
  });
});
