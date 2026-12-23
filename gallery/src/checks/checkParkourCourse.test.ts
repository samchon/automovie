import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieCompilerMotion, IAutoMovieMotionHumanVerdicts, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SceneBuild } from "../scenes/data/SceneBuild";
import { readPerformance } from "../takes/package/readPerformance";
import { checkParkourCourse } from "./checkParkourCourse";
import { requireSceneResult } from "./requireSceneResult";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/** The name of the audit's finding is read from the audit itself, so a renamed one fails here. */
test("a hand set into the own chest is found by the compiler's audit, and a clear stance is not", (): void => {
  const people: string[] = ["ana"];
  const { performance } = requireSceneResult(PlaygroundPerformance.prepare({
    version: 3, seed: "tangle", mutuals: [],
    performers: [SceneBuild.person("ana", "m1", 0, 0, 0, [SceneBuild.act("stand", { hold: 1 })])],
  }, undefined, undefined, false, { performers: people, keypoints: people, shapes: people, mass: people }));
  const bones = readPerformance.bones(performance, "ana");

  function tangle(planted: boolean): checkParkourCourse.IWitness | null {
    const display: IAutoMovieCompilerMotion.IDisplayedCast = {
      read(seconds: number): readonly IAutoMovieCompilerMotion.IDisplayedSubject[] {
        const posed = bones(seconds);
        const into: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
          posed[AutoMovieGeometryBoneIndex.chest]!.worldPosition,
          posed[AutoMovieGeometryBoneIndex.leftHand]!.worldPosition,
        );
        return [{
          subject: "ana",
          bones: posed.flatMap((joint) => joint === undefined ? [] : [{
            bone: joint.bone,
            position: planted && joint.bone === "leftHand"
              ? AutoMovieGeometryVector3.add(joint.worldPosition, into)
              : joint.worldPosition,
            rotation: joint.worldRotation,
          }]),
        }];
      },
    };
    const report = requireSceneResult(
      readPerformance.humanVerdicts(compiler, performance, 12, { start: 0, end: 0.5 }, display),
    );
    return checkParkourCourse.deepestTangle(report, "ana");
  }

  assert.equal(tangle(false), null);
  assert.ok(tangle(true)!.value > 0.01);
});

test("the deepest tangle of the runner is taken, and an audit that could not judge one is refused", (): void => {
  const row = (subject: string, check: string, value: number): IAutoMovieMotionHumanVerdicts.IFinding => ({
    subject, check, value, limit: 0.01, time: value, where: "leftHand", act: "run", instance: 1,
  });
  const findings = [
    row("ren", "tangle", 0.02), row("ren", "tangle", 0.03), row("ren", "floor", 0.5), row("sol", "tangle", 0.9),
  ];
  assert.equal(checkParkourCourse.deepestTangle({ findings }, "ren")?.value, 0.03);
  assert.equal(checkParkourCourse.deepestTangle({ findings: [] }, "ren"), null);

  const open = (path: string, axis?: string): IAutoMovieMotionHumanVerdicts.IReport["errors"] => [{
    domain: "constraint", kind: "coverage", severity: "error", path, axis,
    value: null, expected: "posed shapes", reason: "no shapes", fix: "request them",
  }];
  for (const errors of [open("ren", "tangle"), open("ren"), open("", "tangle")])
    assert.throws((): unknown => checkParkourCourse.deepestTangle({ findings: [], errors }, "ren"), /no shapes/);
  assert.equal(checkParkourCourse.deepestTangle({ findings: [], errors: open("sol", "tangle") }, "ren"), null);
  assert.equal(checkParkourCourse.deepestTangle({ findings: [], errors: open("ren", "balance") }, "ren"), null);
});
