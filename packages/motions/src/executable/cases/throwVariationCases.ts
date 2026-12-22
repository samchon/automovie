import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanInput,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { THROW_CASE_BALL as BALL } from "./THROW_CASE_BALL";
import { VARIATION_RATIO } from "./VARIATION_RATIO";
import { captureBody } from "./captureBody";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { captureTimes } from "./captureTimes";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { throwDelivery } from "./throwDelivery";

/*
 * The skill levels a variation series compares, and the takes per level.
 */
const LEVELS = ["novice", "elite"] as const;
/**
 * Capture how a planted overarm throw varies by take seed and skill.
 *
 * `throw-variation[-<body>]`: one thrower throws the held ball overarm at a
 * chest-high point 6 m ahead in eight takes of different seeds at novice and
 * at elite skill. The first novice take is drawn, with every take's right wrist
 * path as a trail (novice red, elite blue). Verdicts: each level's release
 * angles and release seconds spread, the novice's spread at least
 * `VARIATION_RATIO` times the elite's for both (Bril et al. 2010: trial
 * scatter falls with skill); one seed replays the same release; every take's
 * displayed ball passes within 10 mm of the target, so variation keeps the
 * throw's outcome.
 */
export function* throwVariationCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  swing?: throwDelivery.ISwing,
): Generator<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const name = "throw-variation" + (bodies.length === 1 ? "" : "-" + id);
    const compiler = new AutoMovieCompiler();
    try {
      if (!swing) throw new Error("Missing overarm swing, elevation, approach and recovery.");
      yield buildVariation(compiler, name, input, swing);
    } catch (error) {
      yield {
        name, times: [], performers: [],
        verdicts: [{ name: "planned", passed: false, detail: String(error) }],
        ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
      };
    } finally {
      compiler.close();
    }
  }
}

const TAKES = 8;

interface ITake {
  release: number;
  elevation: number;
  wrist: IAutoMovieVector3[];
  miss: number;
}

function buildVariation(
  compiler: AutoMovieCompiler,
  name: string,
  input: string | IAutoMovieHumanInput,
  swing: throwDelivery.ISwing,
): IMotionCaptureCase {
  const location = { file: "packages/motions/src/executable/cases/throwVariationCases.ts", line: 76, column: 5 };
  const body = captureBody(input, location);
  const { target, delivery } = throwDelivery(compiler, body, 6, swing);
  const { motion } = compiler;
  const diagnostics: NonNullable<IMotionCaptureCase["diagnostics"]>[number][] = [];
  function take(level: (typeof LEVELS)[number], seed: string, motion: AutoMovieCompiler["motion"]) {
    const stage = capturePerformance({
      name: `${seed}-${level}`, seed, location, props: [BALL], composition: delivery,
      performers: [{ subject: "a", body, proficiency: { type: "level", level } }],
    });
    const played = motion.author.prepare(stage.source, { keypoints: ["a"], polygon: ["a"] });
    const reader = requireValue(played);
    const event = throwDelivery.release(reader);
    const release = event.filmSecond;
    const observed = motion.audit.release(reader, { interaction: event.id });
    const { elevation } = requireValue(observed);
    const nearest = motion.audit.compareFrames(reader, {
      first: { type: "root", entity: BALL.id }, second: { type: "point", point: target },
      measure: "distance", extremum: "minimum",
      at: { interval: { start: release, end: reader.interval.end }, rate: { numerator: 480, denominator: 1 } },
    });
    const miss = requireValue(nearest).value;
    diagnostics.push(...(played.warnings ?? []), ...(observed.warnings ?? []), ...(nearest.warnings ?? []));
    const wrist: IAutoMovieVector3[] = [];
    for (let i = 0; reader.interval.start + i / 48 <= release + 0.3; ++i) {
      const sample = requireValue(reader.read({ filmSecond: reader.interval.start + i / 48 }));
      const hand = sample.performers.find((row) => row.id === "a")?.frames.find((row) =>
        row.type === "joint" && row.path.length === 1 && row.path[0] === "rightHand");
      if (!hand) throw new Error("Missing right wrist on the throw trail.");
      wrist.push(hand.world.translation);
    }
    return { reader, bodies: stage.bodies, result: { release, elevation, wrist, miss } };
  }
  const initial = take("novice", `${name}-0`, motion);
  const takes: Record<(typeof LEVELS)[number], ITake[]> = {
    novice: [initial.result], elite: [],
  };
  for (const level of LEVELS)
    for (let k = takes[level].length; k < TAKES; ++k)
      takes[level].push(take(level, `${name}-${k}`, motion).result);
  // Rebuild the matching seed without sharing the first take's cache.
  const independent = new AutoMovieCompiler();
  let replay: ITake;
  try {
    replay = take("novice", `${name}-0`, independent.motion).result;
  } finally {
    independent.close();
  }
  const spread = (
    level: (typeof LEVELS)[number],
    read: (t: ITake) => number,
    unit: "deg" | "s",
  ): number => requireValue(motion.audit.dispersion({ unit, values: takes[level].map(read) }));
  const verdicts: IMotionCaptureCase.IVerdict[] = [];
  for (const [quantity, read, unit] of [
    ["release angle", (t: ITake): number => t.elevation, "deg"],
    ["release second", (t: ITake): number => t.release, "s"],
  ] as const) {
    const novice: number = spread("novice", read, unit);
    const elite: number = spread("elite", read, unit);
    verdicts.push({
      name: `${quantity} spreads, the novice's at least ${VARIATION_RATIO} times the elite's`,
      passed: elite > 0 && novice >= VARIATION_RATIO * elite,
      detail: `novice ${novice.toFixed(4)} ${unit}, elite ${elite.toFixed(4)} ${unit}`,
    });
  }
  const first: ITake = takes.novice[0]!;
  verdicts.push({
    name: "one seed replays the same release",
    passed:
      replay.release === first.release && replay.elevation === first.elevation,
    detail: `${first.release.toFixed(4)} s at ${first.elevation.toFixed(3)} deg, replayed ${replay.release.toFixed(4)} s at ${replay.elevation.toFixed(3)} deg`,
  });
  const worst: number = Math.max(
    ...LEVELS.flatMap((level) => takes[level].map((t: ITake): number => t.miss)),
  );
  verdicts.push(
    everydayVerdicts.within(
      "every take's displayed ball passes the target",
      worst,
      0.01,
      "mm",
    ),
  );
  return captureFigures(compiler, initial.reader, initial.bodies, {
    name, diagnostics,
    times: captureTimes(initial.reader.interval, 0.1, [
      [initial.reader.interval.start, "entry"],
      [first.release, "release"],
    ]),
    trails: [
      ...takes.novice.map((t: ITake) => ({ color: 0xd04040, points: t.wrist })),
      ...takes.elite.map((t: ITake) => ({ color: 0x3a6ea5, points: t.wrist })),
    ],
    targets: [{ at: target, radius: 0.03, color: 0x40a040 }],
    verdicts,
  });
}
