import {
  AutoMovieGeometryCounterRandomOperations as Draw,
  AutoMovieGeometryRandom as Random,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanBreath as Breath,
  IAutoMovieMotionHumanLayerBreath,
  IAutoMovieMotionInterval,
  IAutoMovieRandom,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import type { IStep } from "./IStep";
import { layerShare } from "./layerShare";
import { prepareSteps } from "./prepareSteps";

/** Adult breaths a minute at rest: Cretikos et al. 2008, Med. J. Aust. 188:657. */
const RESTING = { mean: 15, deviation: 2, least: 12, most: 20 } as const;

/** The share of a breath that goes in: Tobin et al. 1983, Chest 84:202. */
const INSPIRATION: number = 0.42;

/** Seconds between two sighs, on average: Ramirez 2014, Prog. Brain Res. 209:91. */
const SIGH_SECONDS: number = 300;

/** A sigh against a resting breath. Authored: a sigh takes two to three of them. */
const SIGH: number = 2.5;

/**
 * Breaths a minute and their depth against rest at the hardest exercise: Loe,
 * Steinshamn and Wisloff 2014, PLoS ONE 9:e113884.
 */
const HARDEST = { rate: 43, depth: 5 } as const;

/** Seconds of the rise, and of a recovery that states none: Whipp and Ward 1990, Med. Sci. Sports Exerc. 22:62. */
const ONSET_SECONDS: number = 60;

/** Degrees one resting breath adds. Authored: no study found measures the trunk in quiet breathing. */
const JOINTS: readonly IHumanLayer.IJoint[] = [
  { bone: "spine", flexion: -0.5, abduction: 0, twist: 0 },
  { bone: "chest", flexion: -1.5, abduction: 0, twist: 0 },
  { bone: "upperChest", flexion: -1, abduction: 0, twist: 0 },
  { bone: "leftShoulder", flexion: 0, abduction: 1, twist: 0 },
  { bone: "rightShoulder", flexion: 0, abduction: 1, twist: 0 },
];

/** Prepare the breath of one performer, breath by breath. */
export function prepareBreath(
  { performer, seed, span, interval }: prepareBreath.IProps,
): IAutoMovieResult<IHumanLayer, Registry.IRelative<string>, null> {
  const { index, layer: { rate, exertion = [] }, start, end, fade } = span;
  const path: readonly (string | number)[] = ["performers", performer, "layers", index];
  if (fade === 0 && (start > interval.start || end < interval.end))
    return motionFailure("motion.layer", "timing", fade, "a fade at an edge inside the film",
      `The breath of ${performer} would step in or out while the film runs.`, path);
  for (const [i, bout] of exertion.entries())
    if (bout.start !== undefined && bout.start >= bout.end)
      return motionFailure("motion.layer", "timing", bout.end, "a bout that ends after it starts",
        `Bout ${i} of ${performer} ends before it starts.`, [...path, "exertion", i]);

  const random: IAutoMovieRandom | null = seed === undefined ? null
    : Random.createRandom(Random.deriveSeed(String(seed), performer, "breath", String(index)));
  const resting: number = rate ?? (random ? drawRate(random.stream("rate")) : RESTING.mean);
  const sighs: IAutoMovieRandom | undefined = random?.stream("sigh");

  // A breath keeps the rate and the depth it starts with.
  const steps: IStep[] = [];
  const phase: number = random ? random.stream("phase").float(0) : 0;
  let second: number = start - phase * 60 / resting;
  for (let i = 0; second < end; ++i) {
    const drive: number = Math.max(0, ...exertion.map((bout) => readDrive(bout, second)));
    const period: number = 60 / (resting + Math.max(0, HARDEST.rate - resting) * drive);
    const sigh: boolean = sighs !== undefined && sighs.float(i) < period / SIGH_SECONDS;
    const depth: number = Math.max(1 + (HARDEST.depth - 1) * drive, sigh ? SIGH : 0);
    const full: number = second + INSPIRATION * period;
    const out: number = second + period;
    steps.push({ start: second, end: full, change: depth }, { start: full, end: out, change: -depth });
    second = out;
  }
  const read: (second: number) => number = prepareSteps(steps);
  return { success: true, value: {
    performer, start, end, yields: false,
    keys: [start, ...steps.map((step) => step.end).filter((at) => at > start && at < end), end],
    at: (at) => {
      const depth: number = layerShare(span, at) * read(at);
      return {
        joints: JOINTS.map(({ bone, flexion, abduction, twist }) =>
          ({ bone, flexion: flexion * depth, abduction: abduction * depth, twist: twist * depth })),
        pelvis: { x: 0, y: 0, z: 0 },
      };
    },
  } };
}

export namespace prepareBreath {
  export interface IProps {
    readonly performer: string;
    readonly seed?: number | string;
    readonly span: ILayerSpan & { readonly layer: Context.IData<IAutoMovieMotionHumanLayerBreath> };
    readonly interval: IAutoMovieMotionInterval;
  }
}

/** Draw a resting rate from the normal distribution cut to the adult band. */
function drawRate(random: IAutoMovieRandom): number {
  for (let i = 0; ; i += 2) {
    const rate: number = RESTING.mean + RESTING.deviation * Draw.drawNormal(1 - random.float(i), random.float(i + 1))[0];
    if (rate >= RESTING.least && rate <= RESTING.most) return rate;
  }
}

/** How hard a bout drives the breath: it rises from its start and falls away over its recovery. */
function readDrive(
  { start, end, level, recovery = ONSET_SECONDS }: Context.IData<Breath.IExertion>,
  second: number,
): number {
  if (start !== undefined && second <= start) return 0;
  const missing: number = start === undefined ? 0 : Math.max(0, 1 - (Math.min(second, end) - start) / ONSET_SECONDS);
  const left: number = Math.max(0, 1 - Math.max(0, second - end) / recovery);
  return level * (1 - missing * missing * missing) * left * left * left;
}
