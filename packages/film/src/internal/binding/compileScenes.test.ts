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
    ({ scene: { target: "scene", id }, staging: { selection: { target: "staging", id } }, before }) as unknown as IBinding.IProjected;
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
