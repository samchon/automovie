import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieError,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanGesture,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { CAPTURE_BODIES } from "../internal/CAPTURE_BODIES";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { VARIATION_RATIO } from "./VARIATION_RATIO";
import { captureBody } from "./captureBody";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { refusedCapture } from "./refusedCapture";

interface IVariationStage {
  wave?: IAutoMovieMotionHumanGesture.IStroke;
  stopPalm?: IAutoMovieMotionHumanGesture.IStroke;
}

const REPEATS = 32;
const LOCATION = {
  file: "packages/motions/src/executable/cases/variationCases.ts",
  line: 140,
  column: 9,
} as const;

/*
 * Capture cases of the seeded variation of symbolic slots on the polygon men,
 * one per body of `CAPTURE_BODIES` (`variation-<body>`).
 *
 * Each case performs 32 repeats in a row of `wave` and `stopPalm` at novice
 * and elite performer proficiency, with `variation` 1 and 0 for each skill,
 * through the public compiler SDK. Dispersion and timing spread use
 * `motion.audit.dispersion`. Target-grid place readback, reach-ahead variation and
 * strike surface variation are reported explicitly as unsupported compiler
 * observations.
 */
export function* variationCases(
  only?: (name: string) => boolean,
  stage: IVariationStage = {},
): Iterable<IMotionCaptureCase> {
  for (const who of CAPTURE_BODIES) {
    const name = `variation-${who}`;
    if (only !== undefined && !only(name)) continue;
    if (!stage.wave || !stage.stopPalm) {
      yield refusedCapture(
        name,
        "Variation capture needs authored wave and stopPalm gesture strokes.",
      );
      continue;
    }
    const compiler = new AutoMovieCompiler();
    try {
      yield build(name, who, compiler, { wave: stage.wave, stopPalm: stage.stopPalm });
    } catch (error: unknown) {
      yield {
        ...refusedCapture(name, error),
        ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
      };
    } finally {
      compiler.close();
    }
  }
}

/*
 * Companion constants of variationCases: the reach's verdict bound, a
 * provisional value of the variation's acceptance.
 */
export namespace variationCases {
  /*
   * The least distance between the two farthest reaches, arm lengths.
   */
  export const VISIBLE: number = 0.1;
}

interface IRepeat {
  hand: IAutoMovieVector3;
  prepare: number;
  stroke: number;
}

interface IGesturesRun {
  reader: IAutoMoviePerformanceReader | null;
  bodies: ReadonlyMap<string, IAutoMovieHumanInput>;
  repeats: IRepeat[];
  middles: number[];
  success: boolean;
  diagnostics: readonly IAutoMovieError[];
}

function build(
  name: string,
  who: string,
  compiler: AutoMovieCompiler,
  stage: Required<IVariationStage>,
): IMotionCaptureCase {
  const { motion } = compiler;
  const body = captureBody(who, LOCATION);
  const partner = who === "m-tall" ? "f-small" : who === "f-small" ? "m-tall" : "m-average";
  const verdicts: IMotionCaptureCase.IVerdict[] = [];
  const targets: { at: IAutoMovieVector3; radius: number; color: number }[] = [];
  const metrics: Record<string, unknown> = { partner };
  const diagnostics: IAutoMovieError[] = [];
  let drawn: { reader: IAutoMoviePerformanceReader; bodies: ReadonlyMap<string, IAutoMovieHumanInput> } | undefined;
  const times: IMotionCaptureCase.ITime[] = [];

  for (const kind of ["wave", "stopPalm"] as const) {
    const tried = [
      gestures(compiler, body, kind, stage[kind], 0, 1),
      gestures(compiler, body, kind, stage[kind], 1, 1),
      gestures(compiler, body, kind, stage[kind], 0, 0),
      gestures(compiler, body, kind, stage[kind], 1, 0),
    ] as const;
    for (const run of tried) diagnostics.push(...run.diagnostics);
    const [novice, expert, stillNovice, stillExpert] = tried;
    if (kind === "wave" && novice.reader !== null) {
      drawn = { reader: novice.reader, bodies: novice.bodies };
      for (const [index, time] of novice.middles.slice(0, 4).entries())
        times.push({ time, label: `wave ${index + 1}` });
    }
    if (tried.some((run) => !run.success)) continue;
    for (const label of ["0", "1"] as const) {
      verdicts.push({
        name: `${kind} at its named place, proficiency ${label}`,
        passed: false,
        detail: "Missing compiler target-grid nearest place observation.",
      });
    }
    const hands = (run: IGesturesRun): IAutoMovieVector3[] => run.repeats.map((r) => r.hand);
    const wide = requireValue(motion.audit.dispersion({ unit: "m", values: hands(novice) }));
    const narrow = requireValue(motion.audit.dispersion({ unit: "m", values: hands(expert) }));
    verdicts.push({
      name: `${kind} place dispersion ratio`,
      passed: wide > 0 && wide >= VARIATION_RATIO * narrow,
      detail: `${(1000 * wide).toFixed(1)} mm at proficiency 0, ${(1000 * narrow).toFixed(1)} mm at 1, ratio ${(wide / narrow).toFixed(2)}; bound ${VARIATION_RATIO}`,
    });
    const starts = (run: IGesturesRun): number =>
      requireValue(motion.audit.dispersion({ unit: "s", values: run.repeats.map((r) => r.prepare) }));
    const noviceStartSpread = starts(novice);
    const eliteStartSpread = starts(expert);
    verdicts.push({
      name: `${kind} stroke start spread ratio`,
      passed: noviceStartSpread > 0 && noviceStartSpread >= VARIATION_RATIO * eliteStartSpread,
      detail: `${(1000 * noviceStartSpread).toFixed(1)} ms at proficiency 0, ${(1000 * eliteStartSpread).toFixed(1)} ms at 1, ratio ${(noviceStartSpread / eliteStartSpread).toFixed(2)}; bound ${VARIATION_RATIO}`,
    });
    const changed = Math.max(
      ...([[novice, stillNovice], [expert, stillExpert]] as const).flatMap(([varied, still]) =>
        varied.repeats.map((r, i) => Math.abs(r.stroke - still.repeats[i]!.stroke)),
      ),
    );
    verdicts.push({
      name: `${kind} stroke length unchanged`,
      passed: changed <= 1e-9,
      detail: `${(1000 * changed).toFixed(6)} ms at most from the same repeat without variation`,
    });
    metrics[kind] = {
      wide,
      narrow,
      still: requireValue(motion.audit.dispersion({ unit: "m", values: hands(stillNovice) })),
      stillElite: requireValue(motion.audit.dispersion({ unit: "m", values: hands(stillExpert) })),
    };
    if (kind === "wave") {
      for (const [run, color] of [[novice, 0xe08030], [expert, 0x3c7ad0]] as const)
        for (const r of run.repeats)
          targets.push({ at: r.hand, radius: 0.008, color });
    }
  }

  verdicts.push(
    {
      name: "reach ahead visibly varies",
      passed: false,
      detail: "Missing compiler target-grid variation and transport timing observation.",
    },
    {
      name: "reach ahead fixed without variation",
      passed: false,
      detail: "Missing compiler target-grid variation and transport timing observation.",
    },
    {
      name: "strike point variation and defended cover",
      passed: false,
      detail: "Missing compiler strike surface offset variation and region radius observation.",
    },
  );

  if (drawn === undefined) {
    return {
      name,
      times: [],
      performers: [],
      verdicts,
      metrics,
      ...(diagnostics.length === 0 ? {} : { diagnostics }),
    };
  }
  return captureFigures(compiler, drawn.reader, drawn.bodies, {
    name,
    times,
    targets,
    verdicts,
    metrics,
    ...(diagnostics.length === 0 ? {} : { diagnostics }),
  });
}

function gestures(
  compiler: AutoMovieCompiler,
  body: IAutoMovieHumanInput,
  kind: "wave" | "stopPalm",
  stroke: IAutoMovieMotionHumanGesture.IStroke,
  proficiency: 0 | 1,
  variation: 0 | 1,
): IGesturesRun {
  let chain: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a");
  const varied: IAutoMovieMotionHumanGesture.IStroke = {
    ...stroke,
    clock: {
      ...stroke.clock,
      manner: { ...stroke.clock.manner, variation },
    },
  };
  for (let i = 0; i < REPEATS; ++i)
    chain = chain.play({
      id: `gesture-${i}`,
      location: LOCATION,
      ...AutoMovieMotionHumanEveryday.gesture(varied),
    });
  const { source, bodies } = capturePerformance({
    name: `variation-${kind}-p${proficiency}-v${variation}`,
    location: LOCATION,
    seed: "variation",
    performers: [{ subject: "a", body, proficiency: { type: "continuous", p: proficiency } }],
    composition: chain,
  });
  const prepared = compiler.motion.author.prepare(source, {
    shapes: ["a"],
    keypoints: ["a"],
    polygon: ["a"],
    frames: [{ type: "site", performer: "a", path: ["palmRight"] }],
  });
  const diagnostics: IAutoMovieError[] = [
    ...(prepared.success ? [] : prepared.errors),
    ...(prepared.warnings ?? []),
  ];
  const reader = prepared.value;
  if (reader === null)
    return { reader: null, bodies, repeats: [], middles: [], success: false, diagnostics };
  const actions = reader.actions.filter((action) => action.performer === "a" && action.overlay === null);
  if (prepared.success && actions.length !== REPEATS)
    throw new Error(
      `${kind} at proficiency ${proficiency}, variation ${variation} played ${actions.length} of ${REPEATS} repeats`,
    );
  const repeats: IRepeat[] = [];
  const middles: number[] = [];
  for (const action of actions) {
    const startEvent = action.events.find((event) => event.name === "strokeStart")?.filmSecond;
    const endEvent = action.events.find((event) => event.name === "strokeEnd")?.filmSecond;
    if (startEvent === undefined || endEvent === undefined) {
      if (!prepared.success) break;
      throw new Error("A completed gesture records the start and end of its stroke.");
    }
    const mid = (startEvent + endEvent) / 2;
    middles.push(mid);
    const sample = requireValue(reader.read({ filmSecond: mid }));
    const actor = sample.performers.find((row) => row.id === "a");
    const root = actor?.motion?.pose.root;
    if (!root) throw new Error("A performed pose has a root.");
    const palm = actor.frames.find(
      (frame) => frame.type === "site" && frame.path[0] === "palmRight",
    )?.world.translation;
    if (!palm) throw new Error("Missing palmRight site observation.");
    repeats.push({
      hand: {
        x: palm.x - root.translation.x,
        y: palm.y,
        z: palm.z - root.translation.z,
      },
      prepare: startEvent - action.interval.start,
      stroke: endEvent - startEvent,
    });
  }
  return { reader, bodies, repeats, middles, success: prepared.success, diagnostics };
}
