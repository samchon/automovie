import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanTool } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanTool";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanToolUse } from "../../templates/interaction/handling/AutoMovieMotionHumanToolUse";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { toolCaseHeld } from "./internal/toolCaseHeld";
import { toolCasePot } from "./internal/toolCasePot";
import { requireValue } from "./requireValue";
import { toolUtensilCases } from "./toolUtensilCases";

export namespace toolCases {
  export interface IStage {
    lift?: number;
    utensil?: toolUtensilCases.IStage;
  }
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/toolCases.ts",
  line: 36,
  column: 3,
} as const;

/*
 * Capture cases of the cyclic tool-use family, four cycles each with the right
 * hand from quiet standing, the tool first taken up from a bench beside the
 * right hand, then the utensil rows (`toolUtensilCases`).
 */
export function* toolCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  only?: (name: string) => boolean,
  stage: toolCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);
      const m = requireValue(compiler.model.product(subject, { type: "measure" }));
      const tools: readonly [IAutoMovieMotionHumanToolWork.Kind, IAutoMovieVector3][] = [
        ["hammer", { x: -0.2, y: 0.85, z: 0.5 }],
        ["saw", { x: -0.2, y: 0.85, z: 0.5 }],
        ["stir", { x: -0.15, y: 0.95, z: 0.4 }],
        ["screwdriver", { x: -0.2, y: 1.15, z: 0.55 }],
      ];
      const bench: number = m.shoulderHeight - m.upperArm - 0.15;
      for (const [tool, point] of tools) {
        const name: string = `tool-${tool}${suffix}`;
        if (only?.(name) === false) continue;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const lift = need(stage.lift, "Tool cases need authored pickup lift in metres.");
          const props: IAutoMovieMotionPerformance.IProp[] = [
            toolCaseHeld(tool, { x: -0.2, y: bench, z: 0.3 }),
          ];
          if (tool === "stir")
            props.push(toolCasePot({ x: point.x, y: point.y - 0.1, z: point.z }));
          const params: AutoMovieMotionHumanTool.ICycles = {
            tool,
            side: "right",
            count: 4,
            prop: "tool",
            on:
              tool === "stir"
                ? { type: "site", entity: "pot", site: "inside" }
                : {
                    type: "world",
                    transform: { position: point, rotation: AutoMovieGeometryQuaternion.identity() },
                  },
          };
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(compiler, {
            name,
            seed: "tool",
            location: LOCATION,
            performers: [{ subject: "a", body: subject }],
            props,
            composition: AutoMovieMotionHumanChain.subject("a")
              .play({ id: "stand", location: LOCATION, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) })
              .play({
                id: "pickUp",
                location: LOCATION,
                ...AutoMovieMotionHumanHandling.pickUp({
                  prop: "tool",
                  handle: "grip",
                  hand: "right",
                  lift,
                  use: {
                    tip: "face",
                    line: tool === "saw" || tool === "screwdriver" ? "forearm" : "square",
                  },
                }),
              })
              .play({ id: "useTool", location: LOCATION, ...AutoMovieMotionHumanToolUse.useToolPlaying(params) }),
          });
          const tip = (filmSecond: number): IAutoMovieVector3 =>
            requireValue(reader.prop("tool", { filmSecond }, "face")).position;
          let worst: IToolCasesWorst = { value: 0, where: "none" };
          for (let k: number = 1; k <= 4; k++) {
            const t: number = FamilyCaseKit.event(reader, `contact${k}`, "a", "useTool");
            const gap: number = AutoMovieGeometryVector3.distance(tip(t), point);
            if (gap > worst.value)
              worst = { value: gap, where: `contact${k} at ${t.toFixed(2)} s` };
          }
          const trail: IAutoMovieVector3[] = [];
          for (let t: number = reader.interval.start; t <= reader.interval.end + 1e-9; t += 1 / 24)
            trail.push(tip(Math.min(t, reader.interval.end)));
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: FamilyCaseKit.times(reader.interval, 0.15, [
              [FamilyCaseKit.event(reader, "contact1", "a", "useTool"), "contact1"],
            ]),
            trails: [{ color: 0xd08020, points: trail }],
            targets: [{ at: point, radius: 0.015, color: 0xd04040 }],
            verdicts: [
              ...everydayVerdicts.standard({ motion, reader }, "a"),
              ...(tool === "stir"
                ? []
                : [
                    {
                      name: "working point on the work at every contact",
                      passed: worst.value <= 0.01,
                      detail: `${(worst.value * 1000).toFixed(1)} mm (limit 10.0 mm), worst ${worst.where}`,
                    },
                  ]),
            ],
            diagnostics: warnings,
          });
        });
        if (built !== null) yield built;
        else yield* refusals;
      }
      yield* toolUtensilCases(compiler, subject, m, suffix, only, stage.utensil);
    } finally {
      compiler.close();
    }
  }
}

type IToolCasesWorst = { value: number; where: string };
