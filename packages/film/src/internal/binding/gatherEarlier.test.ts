import type {
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFindings } from "../diagnostics/IFindings";
import type { IBinding } from "./IBinding";
import { compileScenes } from "./compileScenes";
import { gatherEarlier } from "./gatherEarlier";

test("orders lazy root and interior warnings on each branch without charging the clean sibling", () => {
  const missed: IBinding.IEarlier["at"] = {
    type: "moment", path: ["gate"], passes: [], side: "at", offset: 0,
  };
  const direct = { type: "second", seconds: 1 } as const;
  function step(id: string, at: IBinding.IEarlier["at"]): IBinding.IEarlier {
    return { scene: { target: "scene", id }, staging: { target: "staging", id }, at };
  }
  function shot(id: string, before: IBinding["before"]) {
    const { scene, staging } = step(id, direct);
    return { scene, staging: { selection: staging }, before } as unknown as IBinding.IProjected;
  }
  for (const reverse of [false, true]) {
    const reads: string[] = [];
    const motion = { interval: { start: 0, end: 3 }, events: [],
      instants: [{ statement: { path: ["gate"], passes: [] }, second: null }] };
    const request = {
      staging: {
        motion: () => ({ success: true, value: motion }),
        compile: () => ({ success: true, value: { motion, report: { statements: [] } } }),
        report({ staging }: IAutoMovieCompilerStaging.IRequest) {
          const id = typeof staging === "string" ? staging : staging.id;
          reads.push(id);
          return { success: true, value: { statements: [] }, warnings: [{
            severity: "warning", reason: id, kind: "motion", sources: [], iterations: [],
          }] };
        },
      },
    } as unknown as IAutoMovieCompilerRequest;
    const rows: IBinding.IProjected[] = [
      shot("end", [step("middle", missed), step("root", missed)]),
      shot("sibling", [step("middle", direct), step("root", missed)]),
      shot("end", [step("other", direct), step("root", direct)]),
    ];
    const scenes: Array<ReturnType<typeof compileScenes>[number]> = [
      ...compileScenes(request, reverse ? rows.reverse() : rows),
    ];
    if (reverse) scenes.reverse();
    assert.deepEqual(reads, ["root", "middle"]);
    assert.equal(scenes[0]!.earlier, scenes[1]!.earlier);
    assert.notEqual(scenes[0], scenes[2]);
    const results = scenes.map((scene) => {
      const found: IFindings = { errors: [], warnings: [] };
      gatherEarlier(found, scene!);
      return {
        warnings: found.warnings.map((row) => [row.reason, row.segments]),
        errors: found.errors.map((row) => row.segments),
      };
    });
    const root = ["scene", "continues", "scene", "continues"];
    const middle = ["scene", "continues"];
    const rootWarning = ["root", [...root, "scene", "staging"]];
    assert.deepEqual(results, [
      { warnings: [rootWarning, ["middle", [...middle, "scene", "staging"]]],
        errors: [[...root, "at"], [...middle, "at"]] },
      { warnings: [rootWarning], errors: [[...root, "at"]] },
      { warnings: [], errors: [] },
    ]);
  }
});
