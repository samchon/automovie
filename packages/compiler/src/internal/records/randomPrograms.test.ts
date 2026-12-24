import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieDeclaration,
  IAutoMovieMotionInterval,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sequence } from "../test/sequence";
import type { IBinding } from "./IBinding";
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";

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

const COMPUTATIONS: number = 8;
const SEQUENCES: number = 4;

/** Whole numbers from 0 up to a limit, the same for the same seed. The constants are those of Numerical Recipes. */
function createDraw(seed: number): (limit: number) => number {
  let state: number = seed;
  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state / 2 ** 32 * limit);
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

/** Open a session with the computations of a plan. */
function open(plan: readonly (readonly Step[])[], capacity: number = Infinity): {
  readonly db: IDatabase;
  readonly ask: (question: IQuestion) => object;
  readonly runs: () => number;
} {
  let runs: number = 0;
  const db: IDatabase = createDatabase({ capacity });
  const binding: IBinding = db.bind("", []);
  function valueOf(context: IAutoMovieCompilerQueryContext, index: number): number {
    return Number(context.member("sequence", `p${index % SEQUENCES}`)?.field("name")?.value ?? "4");
  }
  const samples = db.register<null, readonly ISample[], never, "content">({
    name: "samples", keying: "content",
    execute(context) {
      ++runs;
      return { success: true, value: [0, 1, 2, 3].map((second) => ({ second, value: valueOf(context, second) })) };
    },
    within: (answer, { start, end }: IAutoMovieMotionInterval) =>
      answer.filter(({ second }) => start <= second && second <= end),
    differs: (before, after) => before.flatMap(({ second, value }, i) =>
      value === after[i]!.value ? [] : [{ start: second, end: second }]),
  });
  type Call = (context: IAutoMovieCompilerQueryContext, input: number) => number;
  const calls: readonly Call[] = plan.map((steps, own): Call => {
    const fetch = db.register<number, number, never, "content">({
      name: `f${own}`, keying: "content",
      // Some keep one place for all their inputs.
      ...(own % 3 === 0 && { identity: (): string => "one" }),
      execute(context, { input }) {
        ++runs;
        return { success: true, value: steps.reduce((met, step) => (3 * met + take(context, step, met)) % 5, input) };
      },
    });
    return (context, input) => {
      const result: ReturnType<typeof fetch> = fetch(context, { type: "content", input });
      assert.ok(result.success);
      return result.value;
    };
  });
  function take(context: IAutoMovieCompilerQueryContext, step: Step, met: number): number {
    switch (step.type) {
      case "count": return context.index("sequence").length;
      case "read": return valueOf(context, step.shift + met);
      case "call": return calls[step.target]!(context, met);
      case "sample": {
        const second: number = (step.shift + met) % SEQUENCES;
        const part: ReturnType<typeof samples> =
          samples(context, { type: "content", input: null }, { start: second, end: second });
        assert.ok(part.success);
        return part.value[0]!.value;
      }
      case "inline": {
        const result = binding({ local: sequence(`p${step.shift}`, String(met)) }, (inner) =>
          ({ success: true, value: calls[step.target]!(inner, met) }));
        assert.ok(result.success);
        return result.value;
      }
    }
  }
  return {
    db, runs: () => runs,
    ask: ({ target, input, local }) =>
      binding({ ...(local && { local }) }, (context) => ({ success: true, value: calls[target]!(context, input) })),
  };
}

/**
 * Edit and ask one session again and again. Every answer and every refusal is the
 * one that a new session gives. Answers how often both computed.
 */
function compare(seed: number, props: { readonly rings: boolean; readonly capacity: number }): readonly [number, number] {
  const draw: ReturnType<typeof createDraw> = createDraw(seed);
  const plan: readonly (readonly Step[])[] = drawPlan(draw, props.rings);
  const kept: ReturnType<typeof open> = open(plan, props.capacity);
  const declared: Map<string, IAutoMovieDeclaration> = new Map();
  let anew: number = 0;
  for (let request: number = 0; request < 25; ++request) {
    const id: string = `p${draw(SEQUENCES)}`;
    // One time in six the declaration goes, and else it comes or changes.
    if (draw(6) === 0) declared.delete(id);
    else declared.set(id, sequence(id, String(draw(5))));
    if (draw(3) === 0) declared.set("unread", sequence("unread", String(request)));
    assert.ok(kept.db.submit("", [...declared.values()]).success);
    const question: IQuestion = {
      target: draw(COMPUTATIONS), input: draw(5),
      local: draw(4) === 0 ? sequence(`p${draw(SEQUENCES)}`, String(draw(5))) : undefined,
    };
    const fresh: ReturnType<typeof open> = open(plan);
    assert.ok(fresh.db.submit("", [...declared.values()]).success);
    assert.deepEqual(kept.ask(question), fresh.ask(question), `seed ${seed}, request ${request}`);
    anew += fresh.runs();
    fresh.db.close();
  }
  kept.db.close();
  return [kept.runs(), anew];
}

describe("Drawn computations over drawn edits answer as a new session does", (): void => {
  test("with inline declarations, seconds and shared places, and with fewer runs", (): void => {
    let kept: number = 0;
    let anew: number = 0;
    for (let seed: number = 1; seed <= 100; ++seed) {
      const counts: ReturnType<typeof compare> = compare(seed, { rings: false, capacity: Infinity });
      kept += counts[0];
      anew += counts[1];
    }
    assert.ok(kept < anew, `${kept} runs against ${anew}`);
  });

  test("when answers are dropped after each request", (): void => {
    for (let seed: number = 101; seed <= 125; ++seed) compare(seed, { rings: false, capacity: 0 });
    for (let seed: number = 126; seed <= 150; ++seed) compare(seed, { rings: false, capacity: 3000 });
  });

  test("when they may need their own answer", (): void => {
    for (let seed: number = 151; seed <= 200; ++seed) compare(seed, { rings: true, capacity: Infinity });
  });
});
