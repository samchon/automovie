import {
  AutoMovieGeometryCounterRandomOperations as Draw,
  AutoMovieGeometryRandom as Random,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanLayerBreath,
  IAutoMovieMotionInterval,
  IAutoMovieRandom,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import type { ISpokenBreath } from "./ISpokenBreath";
import type { IStep } from "./IStep";
import { breathDemand } from "./breathDemand";
import { breathJoints } from "./breathJoints";
import { layerShare } from "./layerShare";
import { prepareSteps } from "./prepareSteps";

/** Adult breaths a minute at rest: Cretikos et al. 2008, Med. J. Aust. 188:657. */
const RESTING = { mean: 15, deviation: 2, least: 12, most: 20 } as const;

/**
 * Prepare the breath of one performer, breath by breath. A breath taken to speak
 * leads it: the breath before it ends as it begins, and the next one follows it.
 */
export function prepareBreath(
  { performer, seed, span, spoken, interval }: prepareBreath.IProps,
): IAutoMovieResult<IHumanLayer, Registry.IRelative<string>, null> {
  const { index, layer: { rate, exertion = [] }, start, end, fade } = span;
  const path: readonly (string | number)[] = [
    "performers",
    performer,
    "layers",
    index,
  ];
  if (fade === 0 && (start > interval.start || end < interval.end))
    return motionFailure("motion.layer", "timing", fade, "a fade at an edge inside the film",
      `The breath of ${performer} would step in or out while the film runs.`, path);
  for (const [i, bout] of exertion.entries())
    if (bout.start !== undefined && bout.start >= bout.end)
      return motionFailure("motion.layer", "timing", bout.end, "a bout that ends after it starts",
        `Bout ${i} of ${performer} ends before it starts.`, [...path, "exertion", i]);

  const random: IAutoMovieRandom | null = seed === undefined
    ? null
    : Random.createRandom(
        Random.deriveSeed(String(seed), performer, "breath", String(index)),
      );
  const resting: number = rate ??
    (random ? drawRate(random.stream("rate")) : RESTING.mean);
  const sighs: IAutoMovieRandom | undefined = random?.stream("sigh");

  // A breath keeps the rate and the depth it starts with.
  const steps: IStep[] = [];
  const phase: number = random ? random.stream("phase").float(0) : 0;
  let second: number = start - phase * 60 / resting;
  let next: number = 0;
  for (let i = 0; second < end; ++i) {
    const { drive, depth: driven } = breathDemand(exertion, second);
    const usual: number = 60 /
      (resting +
      Math.max(0, HARDEST - resting) * drive);
    const ahead: ISpokenBreath | undefined = spoken[next];
    const left: number = (ahead?.start ?? Infinity) - second;
    if (ahead && left < usual / 2) {
      second = Math.max(second, ahead.end);
      ++next;
      continue;
    }
    // The last breath before the line takes all the time that is left.
    const period: number = left < 1.5 * usual ? left : usual;
    const sigh: boolean = sighs !== undefined &&
      sighs.float(i) < period / SIGH_SECONDS;
    const depth: number = Math.max(driven, sigh ? SIGH : 0);
    const full: number = second + INSPIRATION * period;
    const out: number = second + period;
    steps.push(
      { start: second, end: full, change: depth },
      { start: full, end: out, change: -depth },
    );
    second = out;
  }
  const read: (second: number) => number = prepareSteps(steps);
  return {
    success: true,
    value: {
      performer,
      start,
      end,
      yields: false,
      keys: [
        start,
        ...steps.map((step) => step.end).filter((at) => at > start && at < end),
        end,
      ],
      at: (at) => ({
        joints: breathJoints(layerShare(span, at) * read(at)),
        pelvis: { x: 0, y: 0, z: 0 },
      }),
    },
  };
}

export namespace prepareBreath {
  export interface IProps {
    readonly performer: string;
    readonly seed?: number | string;
    readonly span: ILayerSpan & { readonly layer: Context.IData<IAutoMovieMotionHumanLayerBreath> };

    /** The breaths that another layer takes to speak, in time order. */
    readonly spoken: readonly ISpokenBreath[];
    readonly interval: IAutoMovieMotionInterval;
  }
}

/** The share of a breath that goes in: Tobin et al. 1983, Chest 84:202. */
const INSPIRATION: number = 0.42;

/** Seconds between two sighs, on average: Ramirez 2014, Prog. Brain Res. 209:91. */
const SIGH_SECONDS: number = 300;

/** A sigh against a resting breath. Authored: a sigh takes two to three of them. */
const SIGH: number = 2.5;

/** Breaths a minute at the hardest exercise: Loe, Steinshamn and Wisloff 2014, PLoS ONE 9:e113884. */
const HARDEST: number = 43;

/** Draw a resting rate from the normal distribution cut to the adult band. */
function drawRate(random: IAutoMovieRandom): number {
  for (let i = 0;; i += 2) {
    const rate: number = RESTING.mean +
      RESTING.deviation * Draw.drawNormal(1 - random.float(i), random.float(i + 1))[0];
    if (rate >= RESTING.least && rate <= RESTING.most) return rate;
  }
}
