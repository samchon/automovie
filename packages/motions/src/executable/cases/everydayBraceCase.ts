import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { need } from "./feature/need";
import { everydayCaseKit } from "./internal/everydayCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";

export namespace everydayBraceCase {
  export interface IStage {
    hold: number;
    prepare: number;
  }
}

/*
 * Brace for a push from straight ahead and compare the support margins at entry
 * and at the set event. The push runs back through the performer, along -Z.
 */
export function everydayBraceCase(
  c: everydayCaseKit.IContext,
  stage?: everydayBraceCase.IStage,
): IMotionCaptureCase {
  const timing = need(stage, "Brace case needs authored prepare and hold durations.");
  const name = `everyday-brace${c.suffix}`;
  const playback = everydayCaseKit.one(
    c,
    name,
    AutoMovieMotionHumanChain.subject("a").play({
      id: "brace",
      location: c.location,
      ...AutoMovieMotionHumanEveryday.brace({
        target: { kind: "point", at: { x: 0, y: 1.2, z: 2 }, frame: "world" },
        kind: "push",
        ...timing,
      }),
    }),
    [],
    { shapes: ["a"], keypoints: ["a"], polygon: ["a"], mass: ["a"] },
  );
  const { motion, reader, bodies, warnings } = playback;
  const set = everydayCaseKit.event(reader, "a", "set", "brace");
  const before = everydayVerdicts.stability({ motion, reader }, "a", reader.interval.start);
  const after = everydayVerdicts.stability({ motion, reader }, "a", set);
  return FamilyCaseKit.figures(c.compiler, reader, bodies, {
    name,
    times: [
      { time: reader.interval.start, label: "start" },
      { time: set / 2, label: "stepping" },
      { time: set, label: "set" },
      { time: reader.interval.end, label: "end" },
    ],
    verdicts: [
      {
        name: "support margin along the push higher at set",
        passed: false,
        detail: `Unsupported compiler observation: directional support margin along -Z is not exposed on IAutoMovieCompilerMotion (overall stability margin ${(before * 1000).toFixed(1)} mm before, ${(after * 1000).toFixed(1)} mm at set).`,
      },
      {
        name: "lateral support margin not lower at set",
        passed: false,
        detail: "Unsupported compiler observation: directional lateral support margin is not exposed on IAutoMovieCompilerMotion.",
      },
      ...everydayVerdicts.standard({ motion, reader }, "a"),
    ],
    diagnostics: warnings,
  });
}
