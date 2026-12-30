import type {
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFindings } from "../diagnostics/IFindings";
import type { IBinding } from "./IBinding";
import type { ICompiledScene } from "./ICompiledScene";
import { compileScenes } from "./compileScenes";
import { gatherEarlier } from "./gatherEarlier";

const LAST: IBinding.IEarlier = {
  scene: { target: "scene", id: "lane" },
  staging: { target: "staging", id: "walk" },
  at: { type: "second", seconds: 2 },
};
const FIRST: IBinding.IEarlier = {
  scene: { target: "scene", id: "road" },
  staging: { target: "staging", id: "run" },
  at: { type: "frame", frame: 36, rate: { numerator: 24, denominator: 1 } },
};
const OWN: IBinding.IEarlier["staging"] = { target: "staging", id: "rest" };

/** A compiler whose stagings all last 5 s, with a note of what it was asked. */
function compiler(silent?: string): {
  readonly motions: ReadonlyMap<string, IAutoMovieStagedMotion>;
  readonly asked: IAutoMovieCompilerStaging.IRequest[];
  /** Compile the scene of one shot, and tell the shot what is wrong before it. */
  readonly scene: (before: IBinding["before"]) => ICompiledScene & { readonly errors: IFindings["errors"] };
} {
  const asked: IAutoMovieCompilerStaging.IRequest[] = [];
  const motions: Map<string, IAutoMovieStagedMotion> = new Map(["walk", "run", "rest"].map((id) => [
    id, { interval: { start: 0, end: 5 }, instants: [], events: [] } as unknown as IAutoMovieStagedMotion,
  ]));
  function compile(input: IAutoMovieCompilerStaging.IRequest): unknown {
    asked.push(input);
    const { id } = input.staging as IBinding.IEarlier["staging"];
    return id === silent
      ? { success: false, value: null, errors: [{ kind: "edit", severity: "error", expected: "", reason: "Nothing to draw.", fix: "",
        sources: [], iterations: [] }] }
      : { success: true, value: { motion: motions.get(id)!, report: { statements: [] } } };
  }
  const request = { staging: { compile } } as unknown as Pick<IAutoMovieCompilerRequest, "staging">;
  return {
    motions,
    asked,
    scene: (before) => {
      const shot = { scene: { target: "scene", id: "yard" }, staging: { selection: OWN }, before } as unknown as IBinding.IProjected;
      const [compiled] = compileScenes(request, [shot]);
      const { errors, warnings }: IFindings = { errors: [], warnings: [] };
      gatherEarlier({ errors, warnings }, compiled!);
      return { ...compiled!, errors };
    },
  };
}

test("the first scene is compiled first, and each later one goes on from it", (): void => {
  const { motions, asked, scene } = compiler();
  const { errors, result } = scene([LAST, FIRST]);
  assert.deepEqual(errors, []);
  assert.equal(result.value!.motion, motions.get("rest"));
  assert.deepEqual(asked, [
    { staging: FIRST.staging },
    { staging: LAST.staging, continues: { motion: motions.get("run"), second: 1.5 } },
    { staging: OWN, continues: { motion: motions.get("walk"), second: 2 } },
  ]);
});

test("a scene is compiled again only where another one went before it", (): void => {
  const { asked, motions } = compiler();
  const request = { staging: { compile: (input: IAutoMovieCompilerStaging.IRequest) => {
    asked.push(input);
    return { success: true, value: { motion: motions.get("run"), report: { statements: [] } } };
  } } } as unknown as Pick<IAutoMovieCompilerRequest, "staging">;
  const shot = (id: string, before: IBinding["before"]): IBinding.IProjected =>
    ({ scene: { target: "scene", id }, staging: { selection: id === FIRST.scene.id ? FIRST.staging : { target: "staging", id } }, before }) as unknown as IBinding.IProjected;
  const scenes = compileScenes(request, [shot("yard", [FIRST]), null, shot("yard", [FIRST]), shot("yard", []), shot("road", [])]);
  assert.equal(scenes[0], scenes[2]);
  assert.equal(scenes[1], null);
  assert.notEqual(scenes[3], scenes[0]);
  // The first scene of the first shot is that of the last.
  assert.equal(scenes[0]!.earlier, scenes[4]);
  assert.equal(asked.length, 3);
  // Two scenes go on from one, each at its own moment.
  const [early, late] = compileScenes(request, [1, 3].map((seconds) =>
    shot(`from${seconds}`, [{ ...FIRST, at: { type: "second", seconds } }])));
  assert.equal(early!.earlier, late!.earlier);
  assert.deepEqual([early, late].map((scene) => scene!.asked.continues!.second), [1, 3]);
});

function tracedScenes() {
  const calls: string[] = [];
  const motion = { interval: { start: 0, end: 5 }, instants: [
    { statement: { path: ["miss"], passes: [] }, second: null },
  ], events: [] };
  const report = { statements: [] };
  const request = {
    trace: (run: () => unknown) => {
      const value = run();
      return { value, dependency: { complete: true, digest: calls.at(-1) } };
    },
    staging: {
      compile: () => {
        calls.push("full");
        return { success: true, value: { motion, report } };
      },
      motion: () => {
        calls.push("motion");
        return { success: true, value: motion };
      },
      report: () => {
        calls.push("report");
        return { success: true, value: report };
      },
    },
  } as unknown as Pick<IAutoMovieCompilerRequest, "staging" | "trace">;
  return { request, calls };
}

test("the same scene at distinct handoffs has distinct clocks", (): void => {
  const { request, calls } = tracedScenes();
  const scenes = compileScenes(request, [1, 2, 1].map((seconds) => ({
    scene: LAST.scene, staging: { selection: LAST.staging },
    before: [{ ...FIRST, at: { type: "second", seconds } }],
  } as unknown as IBinding.IProjected)));
  assert.deepEqual(scenes.map((scene) => scene?.asked.continues?.second), [1, 2, 1]);
  assert.equal(scenes[0], scenes[2]);
  assert.deepEqual(calls, ["motion", "full", "full"]);
});

test("different staging owners never share one scene result", (): void => {
  const { request, calls } = tracedScenes();
  const scenes = compileScenes(request, [FIRST.staging, OWN].map((selection) =>
    ({ scene: FIRST.scene, staging: { selection }, before: [] } as unknown as IBinding.IProjected)));
  assert.deepEqual(calls, ["full", "full"]);
  assert.deepEqual(scenes.map((scene) => scene?.staging), [FIRST.staging, OWN]);
});

test("linked and explicit scenes agree on full demand in either order", (): void => {
  for (const reverse of [false, true]) {
    const { request, calls } = tracedScenes();
    const root = { scene: FIRST.scene, staging: { selection: FIRST.staging }, before: [] };
    const chain = { key: JSON.stringify([{ type: "scene", id: FIRST.scene.id }]),
      scene: FIRST.scene, staging: FIRST.staging, earlier: null };
    const rows = [{ ...root, chain }, root] as unknown as IBinding.IProjected[];
    const scenes = compileScenes(request, reverse ? rows.reverse() : rows,
      reverse ? ["full", "clock"] : ["clock", "full"]);
    assert.deepEqual(calls, ["full"]);
    assert.equal(scenes[0], scenes[1]);
    assert.equal(scenes[0]?.readReport, undefined);
  }
});

test("only a missing instant opens the report and its dependency before the next scene", (): void => {
  const { request, calls } = tracedScenes();
  const [scene] = compileScenes(request, [{
    scene: LAST.scene, staging: { selection: LAST.staging }, before: [{
      ...FIRST, at: { type: "moment", path: ["miss"], passes: [], side: "at", offset: 0 },
    }],
  } as unknown as IBinding.IProjected]);
  assert.deepEqual(calls, ["motion", "report", "full"]);
  assert.deepEqual(scene?.dependencies?.map((item) => item.digest), calls);
  assert.equal(scene?.asked.continues?.second, 5);
  assert.equal(scene?.faults.length, 1);
});

test("only the branches that open a report carry its findings and read", (): void => {
  const { request, calls } = tracedScenes();
  const warning = { severity: "warning", kind: "motion", reason: "missed" };
  const report = request.staging.report;
  Object.assign(request.staging, { report: (asked: IAutoMovieCompilerStaging.IRequest) =>
    ({ ...report(asked), warnings: [warning] }) });
  const scenes = compileScenes(request, [true, false, true].map((miss, i) => ({
    scene: { target: "scene", id: String(i) }, staging: { selection: LAST.staging },
    before: [{ ...FIRST, at: miss
      ? { type: "moment", path: ["miss"], passes: [], side: "at", offset: 0 }
      : FIRST.at }],
  } as unknown as IBinding.IProjected)));
  assert.deepEqual(calls, ["motion", "report", "full", "full", "full"]);
  for (const [i, scene] of scenes.entries()) {
    const found: IFindings = { errors: [], warnings: [] };
    gatherEarlier(found, scene!);
    assert.deepEqual(found.warnings.map((row) => row.causes), i === 1 ? [] : [[warning]]);
    assert.deepEqual(found.warnings.map((row) => row.segments),
      i === 1 ? [] : [["scene", "continues", "scene", "staging"]]);
    assert.deepEqual(scene?.dependencies?.map((row) => row.digest),
      i === 1 ? ["motion", "full"] : ["motion", "report", "full"]);
  }
});

test.each([8, 16])("one final consumer of %i scenes avoids intermediate dependency copies", (count) => {
  const { request, calls } = tracedScenes();
  let chain: IBinding.IEarlierNode | null = null;
  for (let i = 0; i < count; ++i)
    chain = { key: String(i), scene: { target: "scene", id: String(i) },
      staging: OWN, earlier: chain, ...(i > 0 ? { at: LAST.at } : {}) };
  const shot = { scene: chain!.scene, staging: { selection: OWN }, chain, before: [] };
  let copied = 0;
  const iterate = Array.prototype[Symbol.iterator];
  let scenes: ReturnType<typeof compileScenes>;
  try {
    Array.prototype[Symbol.iterator] = function(this: unknown[]) {
      const first = this[0] as { digest?: string } | undefined;
      if (first?.digest === "motion") copied += this.length;
      return iterate.call(this);
    };
    scenes = compileScenes(request, [shot as unknown as IBinding.IProjected]);
  } finally {
    Array.prototype[Symbol.iterator] = iterate;
  }
  assert.equal(calls.length, count);
  assert.deepEqual(scenes[0]?.dependencies?.map((dep) => dep.digest), calls);
  assert.equal(copied, 0);
});

test.each([8, 16])("checks each clean continuation once for %i selected scenes", (count) => {
  let checked = 0;
  let compiled = 0;
  const request = {
    staging: { compile: () => {
      ++compiled;
      return {
        success: true,
        get warnings() { ++checked; return undefined; },
        value: { motion: { interval: { start: 0, end: 5 } }, report: { statements: [] } },
      };
    } },
  } as unknown as Pick<IAutoMovieCompilerRequest, "staging">;
  let chain: IBinding.IEarlierNode | null = null;
  const shots = Array.from({ length: count }, (_, i) => {
    chain = { key: String(i), scene: { target: "scene", id: String(i) },
      staging: OWN, earlier: chain, ...(i > 0 ? { at: LAST.at } : {}) };
    return { scene: chain.scene, staging: { selection: OWN }, chain, before: [] } as unknown as IBinding.IProjected;
  });
  const scenes = compileScenes(request, shots);
  const found: IFindings = { errors: [], warnings: [] };
  for (const scene of scenes) gatherEarlier(found, scene!);
  assert.deepEqual(found, { errors: [], warnings: [] });
  assert.equal(compiled, count);
  assert.equal(checked, count - 1);
});

test("shares the earlier scene clock across independent handoffs", (): void => {
  const costs: number[] = [];
  for (const count of [8, 16]) {
    let reads: number = 0;
    const instants = Array.from({ length: count }, (_, pass) => ({
      get statement() {
        ++reads;
        return { path: ["join"], passes: [pass] };
      },
      second: pass / count,
    }));
    const request = {
      staging: { compile: () => ({
        success: true,
        value: { motion: { interval: { start: 0, end: 5 }, instants, events: [] }, report: { statements: [] } },
      }) },
    } as unknown as Pick<IAutoMovieCompilerRequest, "staging">;
    const scenes = compileScenes(request, instants.map((_, pass) => ({
      scene: { target: "scene", id: `branch${pass}` },
      staging: { selection: OWN },
      before: [{ ...FIRST, at: { type: "moment", path: ["join"], passes: [pass - count], side: "at", offset: 0 } }],
    } as unknown as IBinding.IProjected)));
    assert.deepEqual(scenes.map((scene) => scene!.asked.continues!.second),
      instants.map(({ second }) => second));
    costs.push(reads);
  }
  assert.deepEqual(costs, [8, 16]);
});

test("a moment that the earlier scene does not have is told, and its end counts", (): void => {
  for (const at of [
    { type: "second", seconds: -1 },
    { type: "moment", path: ["stops"], passes: [], side: "at", offset: 0 },
  ] satisfies IBinding.IEarlier["at"][]) {
    const { errors, asked } = compiler().scene([{ ...LAST, at }]);
    assert.equal(asked.continues!.second, 5);
    assert.deepEqual(errors.map(({ segments, value }) => [segments, value]), [[["scene", "continues", "at"], at]]);
  }
});

test("a scene before without a motion leaves nothing to go on from", (): void => {
  const { asked, scene } = compiler("run");
  const { errors } = scene([LAST, FIRST]);
  assert.deepEqual(errors.map(({ segments }) => segments),
    [["scene", "continues", "scene", "continues", "scene", "staging"]]);
  assert.deepEqual(asked[1], { staging: LAST.staging });
  const alone = scene([FIRST]);
  assert.deepEqual(alone.asked, { staging: OWN });
  assert.deepEqual(alone.errors.map(({ segments }) => segments), [["scene", "continues", "scene", "staging"]]);
});
