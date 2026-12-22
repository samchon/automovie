import { AutoMovieArchetypeKerb } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanStandingTransitions as Standing } from "../../templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { captureTimes } from "./captureTimes";
import { readMotionFeatureInstant } from "./feature/readMotionFeatureInstant";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { stepOverCaptureVerdicts } from "./internal/stepOverCaptureVerdicts";
import { refusedCapture } from "./refusedCapture";

/** Keep the same ten-centimetre obstacle and entered stance throughout the sweep. */
export function* everydayStepCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage?: Pick<Standing.IStepOver, "advance" | "timing">,
  suffix?: string,
): Generator<IMotionCaptureCase> {
  const location = { file: "packages/motions/src/executable/cases/everydayStepCases.ts", line: 36, column: 9 };
  for (const body of bodies) {
    const id = typeof body === "string" ? body : body.id;
    const name = `everyday-step${suffix ?? (bodies.length === 1 ? "" : `-${id}`)}`;
    const compiler = new AutoMovieCompiler();
    try {
      if (!stage)
        throw new Error("Kerb crossing needs advance in metres and prepare, leadSwing, transfer, trailSwing and settle in seconds.");
      const model = AutoMovieArchetypeKerb.create({ location, kind: "kerb", height: 0.1 });
      const kerb = AutoMovieMotionHumanObject.prop({
        id: "kerb", location, subject: model, fixed: true,
        frame: { position: { x: 0, y: 0, z: 0.405 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
      });
      const composition = AutoMovieMotionHumanChain.subject("a").play({
        id: "stepOver", location, ...Standing.stepOver({ ...stage, obstacle: "kerb" }),
      });
      const { source, bodies: cast } = capturePerformance({
        name, location, seed: "everyday", performers: [{ subject: "a", body }], composition, props: [kerb],
      });
      const { motion } = compiler;
      const played = motion.author.prepare(source, {
        polygon: ["a"], shapes: ["a"], keypoints: ["a"],
        frames: ["heelLeft", "ballLeft", "toeLeft", "heelRight", "ballRight", "toeRight"].map(
          (site) => ({ type: "site" as const, performer: "a", path: [site] }),
        ),
      });
      const reader = requireValue(played);
      const labels = ["leadToeOff", "leadContact", "trailToeOff", "trailContact"] as const;
      const time = (event: string): number => {
        const value = readMotionFeatureInstant(reader, { type: "event", subject: "a", action: "stepOver", event });
        if (typeof value === "string") throw new Error(value);
        return value;
      };
      const events = [time(labels[0]), time(labels[1]), time(labels[2]), time(labels[3])] as const;
      const product = requireValue(compiler.model.prepare(model, { tables: ["solids"], sites: [] }));
      const { solids } = requireValue(product.read({ type: "solids", state: {} }));
      if (!solids.length) throw new Error("No displayed kerb solid.");
      yield captureFigures(compiler, reader, cast, {
        name, times: captureTimes(reader.interval, 0.1, labels.map((label, i) => [events[i]!, label])),
        solids: [{ id: "kerb", shapes: solids, color: 0x767074, frame: () => kerb.frame }],
        verdicts: [
          {
            name: "the four crossing events occur in order",
            passed: events.every((value, i) => i === 0 || value > events[i - 1]!),
            detail: labels.map((label, i) => `${label} ${events[i]} s`).join(", "),
          },
          ...stepOverCaptureVerdicts({ motion, reader }, events),
          ...everydayVerdicts.standard({ motion, reader }, "a"),
        ],
        diagnostics: played.warnings ?? [],
      });
    } catch (error) {
      yield refusedCapture(name, error);
    } finally {
      compiler.close();
    }
  }
}
