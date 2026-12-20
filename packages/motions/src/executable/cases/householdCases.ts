import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAffordance } from "../../primitives/affordance/AutoMovieMotionHumanAffordance";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSurfaceTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanSurfaceTasks";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { householdActionCases } from "./householdActionCases";
import { householdPlacementCases } from "./householdPlacementCases";
import { householdWorkCases } from "./householdWorkCases";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { prepareMotionCaseSocket } from "./internal/prepareMotionCaseSocket";
import { requireValue } from "./requireValue";

/** Each placement is independent of the remaining work and care rows. */
export function* householdCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  only?: (name: string) => boolean,
  stage: householdCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  yield* householdPlacementCases(bodies, only, stage.placement);
  yield* householdCases.other(bodies, only, stage);
}

export namespace householdCases {
  export interface IStage {
    placement?: householdPlacementCases.Placements;
    wipe?: {
      speed: AutoMovieMotionHumanSurfaceTasks.IWipe["speed"];
      approachSeconds: number;
      recoverSeconds: number;
    };
    drawer?: AutoMovieMotionHumanAffordance.IDrive;
    action?: householdActionCases.IStage;
    work?: householdWorkCases.IStage;
  }

  /** Capture the non-placement household cases (wipe, drawer-wipe, actions and work). */
  export function* other(
    bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
    only?: (name: string) => boolean,
    stage: Omit<IStage, "placement"> = {},
  ): Iterable<IMotionCaptureCase> {
    const location = {
      file: "packages/motions/src/executable/cases/householdCases.ts",
      line: 43,
      column: 5,
    };
    for (const input of bodies) {
      const id = typeof input === "string" ? input : input.id;
      const suffix: string = bodies.length === 1 ? "" : `-${id}`;
      const compiler = new AutoMovieCompiler();
      try {
        const subject = captureBody(input, location);
        const m = requireValue(compiler.model.product(subject, { type: "measure" }));
        const top: number = m.shoulderHeight - m.upperArm - 0.225;
        const centre: IAutoMovieVector3 = { x: -0.15, y: top, z: 0.4 };
        const radius: number = m.forearm / 4;
        for (const label of ["wipe", "drawer-wipe"] as const) {
          const name: string = `household-${label}${suffix}`;
          if (only !== undefined && !only(name)) continue;
          const refusals: IMotionCaptureCase[] = [];
          const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
            const wipeTiming = need(stage.wipe, "Wipe cases need authored palm speed, approach and recover durations.");
            const wiping: AutoMovieMotionHumanSurfaceTasks.IWipe = {
              ...wipeTiming,
              hand: "right",
              on: {
                type: "world",
                transform: { position: centre, rotation: AutoMovieGeometryQuaternion.identity() },
              },
              count: 3,
              radius,
            };
            let chain = AutoMovieMotionHumanChain.subject("a");
            if (label === "drawer-wipe")
              chain = chain.play({
                id: "operate",
                location,
                ...AutoMovieMotionHumanAffordance.operate(
                  need(stage.drawer, "Drawer-wipe case needs authored slider mechanism and effector drive."),
                ),
              });
            chain = chain.play({
              id: "wipe",
              location,
              ...AutoMovieMotionHumanSurfaceTasks.wipe(wiping),
            });
            const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
              compiler,
              {
                name,
                seed: "household",
                location,
                performers: [{ subject: "a", body: subject }],
                composition: chain,
              },
              {
                shapes: ["a"],
                keypoints: ["a"],
                polygon: ["a"],
                frames: [{ type: "site", performer: "a", path: ["palmRight"] }],
              },
            );
            const from: number = FamilyCaseKit.event(reader, "strokeStart", "a", "wipe");
            const to: number = FamilyCaseKit.event(reader, "strokeEnd", "a", "wipe");
            const palm = prepareMotionCaseSocket(reader, "a", "palmRight");
            const frames: number = Math.ceil((to - from) * 24);
            let low: number = Infinity;
            let high: number = -Infinity;
            let path: number = 0;
            for (let frame: number = 0; frame <= frames; ++frame) {
              const p: IAutoMovieVector3 = palm(Math.min(from + frame / 24, to));
              const height: number = p.y - top;
              low = Math.min(low, height);
              high = Math.max(high, height);
              path = Math.max(
                path,
                Math.abs(Math.hypot(p.x - centre.x, p.z - centre.z) - radius),
              );
            }
            return FamilyCaseKit.figures(compiler, reader, cast, {
              name,
              times: FamilyCaseKit.times(reader.interval, 0.25, [[from, "strokeStart"]]),
              boxes: [
                {
                  centre: { x: -0.15, y: top / 2, z: 0.6 },
                  half: { x: 0.4, y: top / 2, z: 0.3 },
                  color: 0x9aa4b0,
                },
              ],
              verdicts: [
                ...everydayVerdicts.standard({ motion, reader }, "a"),
                {
                  name: "palm on the counter while wiping",
                  passed: low >= -0.01 && high <= 0.01,
                  detail: `${(low * 1000).toFixed(1)} to ${(high * 1000).toFixed(1)} mm (band -10.0 to 10.0 mm)`,
                },
                everydayVerdicts.within("palm on the planned circle", path, 0.01, "mm"),
              ],
              diagnostics: warnings,
            });
          });
          if (built !== null) yield built;
          else yield* refusals;
        }
        yield* householdActionCases(compiler, subject, m, suffix, only, stage.action);
        yield* householdWorkCases(compiler, subject, m, suffix, only, stage.work);
      } finally {
        compiler.close();
      }
    }
  }
}
