import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanInput,
  IAutoMoviePerformanceReader,
  IAutoMovieProficiency,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";

export namespace motionDiversityCases {
  export interface IVariant {
    label: string;
    seed: string;
    proficiency: IAutoMovieProficiency;
    composition: AutoMovieMotionHumanChainCore;
  }
  export interface IPair {
    name: string;
    variants: readonly [IVariant, IVariant];
    feature: AutoMovieHumanoidBone;
    relativeToHips?: boolean;
    water?: number;
    phaseEvents?: readonly string[];
  }
  export type IStage = Partial<Record<string, IPair>>;
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/motionDiversityCases.ts",
  line: 38,
  column: 3,
} as const;

const PAIR_NAMES = [
  "diversity-wave-seed",
  "diversity-wave-level",
  "diversity-walk-level",
  "diversity-walk-flow",
  "diversity-stand-level",
  "diversity-swim-level",
  "diversity-look-level",
  "diversity-squat-depth",
] as const;

const STILL_FPS = 12;

/*
 * Matched visual and displayed-skeleton comparisons for distinct variation
 * mechanisms through public compiler reads.
 */
export function* motionDiversityCases(
  only?: (name: string) => boolean,
  stage: motionDiversityCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  for (const name of PAIR_NAMES) {
    if (only !== undefined && !only(name)) continue;
    if (name === "diversity-squat-depth") {
      yield FamilyCaseKit.refused(
        name,
        "The squat needs a prepared template that accepts quarter and parallel depth and publishes bottom1 for both.",
      );
      continue;
    }
    const compiler = new AutoMovieCompiler();
    try {
      const pair = need(stage[name], `${name} needs authored paired variation compositions.`);
      const subject: IAutoMovieHumanInput = captureBody("m-average", LOCATION);
      yield compare(compiler, subject, pair);
    } catch (error) {
      yield FamilyCaseKit.refused(name, error);
    } finally {
      compiler.close();
    }
  }
}

function compare(
  compiler: AutoMovieCompiler,
  subject: IAutoMovieHumanInput,
  pair: motionDiversityCases.IPair,
): IMotionCaptureCase {
  const frames: IAutoMoviePerformanceReader.IFrameRequest[] = [
    { type: "joint", performer: "a", path: [pair.feature] },
    ...(pair.relativeToHips ? [{ type: "joint" as const, performer: "a", path: ["hips"] }] : []),
  ];
  const [first, second] = pair.variants.map((variant) =>
    FamilyCaseKit.perform(
      compiler,
      {
        name: `${pair.name}-${variant.label}`,
        seed: variant.seed,
        location: LOCATION,
        performers: [{ subject: "a", body: subject, proficiency: variant.proficiency }],
        composition: variant.composition,
      },
      { shapes: ["a"], keypoints: ["a"], polygon: ["a"], frames },
    ),
  ) as [FamilyCaseKit.IPrepared, FamilyCaseKit.IPrepared];

  const end = Math.min(first.reader.interval.end, second.reader.interval.end);
  const start = Math.max(first.reader.interval.start, second.reader.interval.start);
  const grid = Array.from(
    { length: Math.max(1, Math.ceil((end - start) * STILL_FPS)) + 1 },
    (_, i): number => Math.min(start + i / STILL_FPS, end),
  );

  function featureAt(reader: IAutoMoviePerformanceReader, filmSecond: number): IAutoMovieVector3 {
    const sample = requireValue(reader.read({ filmSecond }));
    const actorFrames = sample.performers.find((row) => row.id === "a")?.frames ?? [];
    const point = actorFrames.find((f) => f.type === "joint" && f.path[0] === pair.feature)?.world.translation;
    if (point === undefined) throw new Error(`Missing ${pair.feature} frame at ${filmSecond} s.`);
    if (!pair.relativeToHips) return point;
    const hips = actorFrames.find((f) => f.type === "joint" && f.path[0] === "hips")?.world.translation;
    if (hips === undefined) throw new Error(`Missing hips frame at ${filmSecond} s.`);
    return AutoMovieGeometryVector3.subtract(point, hips);
  }

  let peakDifference = 0;
  for (const t of grid)
    peakDifference = Math.max(
      peakDifference,
      AutoMovieGeometryVector3.distance(featureAt(first.reader, t), featureAt(second.reader, t)),
    );

  const verdicts: IMotionCaptureCase.IVerdict[] = [
    ...everydayVerdicts.standard({ motion: first.motion, reader: first.reader }, "a"),
    ...everydayVerdicts.standard({ motion: second.motion, reader: second.reader }, "a"),
    {
      name: `${pair.variants[0].label} and ${pair.variants[1].label} differ on ${pair.feature}`,
      passed: peakDifference > 1e-4,
      detail: `peak difference ${(peakDifference * 1000).toFixed(2)} mm`,
    },
  ];

  return FamilyCaseKit.figures(compiler, first.reader, first.bodies, {
    name: pair.name,
    times: grid.map((t): IMotionCaptureCase.ITime => ({ time: t, label: `${t.toFixed(2)} s` })),
    verdicts,
    diagnostics: [...first.warnings, ...second.warnings],
    metrics: { peakDifferenceMm: peakDifference * 1000 },
  });
}
