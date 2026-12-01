import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
  AutoMovieEngineMotionKeyCurve,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBreath,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Breathing as an additive layer: the chest, the upper chest and the lumbar
 * spine extend and the shoulder girdles rise a little with each inhalation, on
 * every action, at a seeded resting rate that exertion raises and that recovers
 * afterwards, with an occasional seeded sigh.
 *
 * Breathing is written as joint angles rather than an effector goal, because no
 * body point is brought anywhere: it is a rhythmic change of the trunk's own
 * shape. Every planted or gripping limb goal is left untouched, and the arms
 * and legs are solved by inverse kinematics after the trunk, so contacts and
 * held hand goals stay where they are.
 *
 * The law, with its sources:
 *
 * - Resting rate 12 to 20 breaths a minute, the adult normal range (Cretikos et
 *   al. 2008, Med J Aust 188:657); each performer's rate is a seeded draw from
 *   a normal of mean 15 and SD 2 truncated to that band. Children breathe
 *   faster; the centiles of Fleming et al. 2011 (Lancet 377:1011) apply below
 *   18 years, and a caller passes such a rate as `rate`.
 * - Inspiration takes 0.42 of each cycle (Ti/Ttot of quiet breathing, Tobin et
 *   al. 1983, Chest 84:202); inhalation and exhalation each follow a
 *   minimum-jerk profile, so the layer is continuous in value and velocity.
 * - Sighs: humans sigh about twelve times an hour (Ramirez 2014, Prog Brain Res
 *   209:91), so each cycle is a sigh with probability `period / 300 s`, drawn
 *   from the cycle's index; a sigh's amplitude is 2.5 times a tidal breath
 *   (provisional: a sigh is described as about two to three tidal volumes, the
 *   joint scale of that volume is unmeasured).
 * - Exertion: each declared bout raises the rate toward 43 a minute and the
 *   amplitude toward 5 times tidal at level 1, the peak breathing frequency and
 *   tidal volume of exercise to exhaustion (Loe, Steinshamn and Wisloff 2014,
 *   PLoS ONE 9:e113884). A bout's drive is `level g^3`, where its share `g`
 *   rises linearly from its start over `ONSET`, 60 s (ventilation's
 *   on-kinetics: a 15 to 20 s delay and a time constant of 40 to 60 s, Whipp
 *   and Ward 1990, Med Sci Sports Exerc 22:62), holds at 1 until it ends, and
 *   falls as `1 - u` over its recovery time, so the drive recovers as `(1 -
 *   u)^3` (the polynomial shapes are no measurement; ventilation rises and
 *   recovers roughly exponentially, and a polynomial keeps the computation
 *   exact in ECMAScript). Overlapping bouts do not add: the hardest one drives
 *   the breathing at each instant, the largest `level g^3`, so no number of
 *   bouts passes the level-1 rate and amplitude. The phase is the closed-form
 *   integral of the rate, so a rate change never jumps the phase: the drive's
 *   cube root is the upper envelope of linear pieces, whose crossings are found
 *   exactly, and the cube of a linear piece integrates in closed form.
 * - Angles at one tidal breath (provisional; no located study gives the trunk
 *   joint angles of quiet breathing): chest extension 1.5 degrees, upper chest
 *   1 degree, lumbar spine 0.5 degrees and each shoulder girdle raised 1
 *   degree.
 *
 * The phase runs on film seconds from a seeded offset, so breathing continues
 * smoothly across action boundaries. The lung is keyed at rest at the end of
 * every exhalation and the top of every inhalation.
 */
export function prepareBreath(
  options: IAutoMovieMotionHumanBreath.IOptions,
): IAutoMovieMotionHumanLayer {
  const exertion: (seconds: number) => IExertionRead = prepareExertion(
    admitExertion(options.exertion ?? []),
  );
  if (options.rate !== undefined)
    AutoMovieMotionHumanRefusal.Bound.above(
      "rate",
      options.rate,
      0,
      "breaths per minute",
    );
  return {
    name: "breath",
    channels: ["trunk"],
    prepare: (
      context: IAutoMovieMotionHumanLayer.IContext,
      window: IAutoMovieMotionHumanLayer.IWindow,
    ): IAutoMovieMotionHumanPreparedPart => {
      const rate: number =
        options.rate ?? restingRate(context.random("breath.rate"));
      const keys: readonly IBreathKey[] = breaths(
        window,
        prepareCycles(
          rate,
          context.random("breath.phase").float(0),
          exertion,
        ),
        context.random("breath.sigh"),
        (seconds: number): number => exertion(seconds).drive,
        rate,
      );
      return prepareHumanPart({
        tracks: TIDAL.map(
          ([bone, angles]: ITidal): IAutoMovieMotionHumanPreparedJoint =>
            prepareHumanJointTrack({
              ...window,
              bone,
              blend: "add",
              angles: keys.map(
                (key: IBreathKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
                  type: "stop",
                  time: key.time,
                  value: AutoMovieEngineVector3.scale(angles, key.volume),
                }),
              ),
            }),
        ),
      });
    },
  };
}

/*
 * The lung's turns over a window, at rest at each: the end of every exhalation
 * and the top of every inhalation, tidal breaths above the end of exhalation.
 */
function breaths(
  window: IAutoMovieMotionHumanLayer.IWindow,
  cycles: ICycles,
  sigh: IAutoMovieRandom,
  drive: (seconds: number) => number,
  rate: number,
): readonly IBreathKey[] {
  const first: number = Math.floor(cycles.at(window.from));
  const last: number = Math.floor(cycles.at(window.to));
  const keys: IBreathKey[] = [];
  for (let cycle: number = first; cycle <= last; ++cycle) {
    const top: number = cycles.time(cycle + INSPIRATION);
    const driven: number = drive(top);
    const period: number = 60 / (rate + (EXERTION_RATE - rate) * driven);
    const sighs: boolean =
      sigh.float(Math.max(0, cycle)) < period / SIGH_INTERVAL;
    keys.push(
      { time: cycles.time(cycle), volume: 0 },
      {
        time: top,
        volume:
          (1 + (EXERTION_AMPLITUDE - 1) * driven) * (sighs ? SIGH : 1),
      },
    );
  }
  keys.push({ time: cycles.time(last + 1), volume: 0 });
  return keys;
}

/*
 * The breaths taken by a second, and the second a number of breaths is taken
 * by. The count's rate stays between the resting and the hardest rate, which
 * brackets its inverse.
 */
function prepareCycles(
  rate: number,
  phase: number,
  exertion: (seconds: number) => IExertionRead,
): ICycles {
  const slowest: number = Math.min(rate, EXERTION_RATE) / 60;
  function at(seconds: number): number {
    return (
      phase +
      (rate * seconds + (EXERTION_RATE - rate) * exertion(seconds).driven) / 60
    );
  }
  function time(cycles: number): number {
    const bound: number = (cycles - phase) / slowest;
    return AutoMovieEngineMath.bracketedRoot(
      (seconds: number): number => at(seconds) - cycles,
      Math.min(0, bound),
      Math.max(0, bound),
      TIME_TOLERANCE,
    );
  }
  return { at, time };
}

/*
 * A performer's resting breaths a minute: N(15, 2) truncated to the adult band
 * by redrawing, up to 16 tries, then the band's middle.
 */
function restingRate(random: IAutoMovieRandom): number {
  for (let k: number = 0; k < 16; k++) {
    const u: number = Math.max(1e-12, random.float(2 * k));
    const v: number = random.float(2 * k + 1);
    const rate: number =
      15 + 2 * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    if (rate >= BAND[0] && rate <= BAND[1]) return rate;
  }
  return (BAND[0] + BAND[1]) / 2;
}

interface IExertionRead {
  /* Hardest current drive and its signed integral from film second zero. */
  drive: number;
  driven: number;
}

function admitExertion(
  exertion: readonly IAutoMovieMotionHumanBreath.IExertion[],
): IBout[] {
  return exertion.map((bout: IAutoMovieMotionHumanBreath.IExertion): IBout => {
    AutoMovieMotionHumanRefusal.Bound.within("exertion.level", bout.level, 0, 1);
    const recovery: number = bout.recovery ?? RECOVERY;
    AutoMovieMotionHumanRefusal.Bound.above("exertion.recovery", recovery, 0, "s");
    if (bout.from !== undefined)
      AutoMovieMotionHumanRefusal.Bound.least("exertion.at", bout.at, bout.from, "s");
    return {
      weight: Math.cbrt(bout.level),
      from: bout.from ?? -Infinity,
      at: bout.at,
      recovery,
    };
  });
}

/*
 * One admitted bout: the cube root of its level, its start (`-Infinity` when
 * under way since before the film), its end and its recovery, seconds.
 */
interface IBout {
  /*
   * The cube root of the bout's level, so `weight × share` cubed is its drive.
   */
  weight: number;

  /*
   * Film second the bout starts.
   */
  from: number;

  /*
   * Film second the bout ends.
   */
  at: number;

  /*
   * Seconds the drive takes to recover.
   */
  recovery: number;
}

/*
 * A bout's share of its full drive at a second, the cube root of its drive over
 * its level: rising over `ONSET` from its start, 1 until it ends, falling over
 * its recovery. Linear between its knots.
 */
function share(bout: IBout, t: number): number {
  return Math.max(
    0,
    Math.min(
      1,
      (t - bout.from) / ONSET,
      1 - (t - bout.at) / bout.recovery,
    ),
  );
}

/*
 * The largest bout's `weight × share` at a second, the cube root of the hardest
 * bout's drive; 0 without bouts.
 */
function envelope(bouts: readonly IBout[], t: number): number {
  let most: number = 0;
  for (const bout of bouts) most = Math.max(most, bout.weight * share(bout, t));
  return most;
}

/* The analytic envelope is linear between these knots and pairwise crossings. */
function exertionCuts(
  bouts: readonly IBout[],
  lo: number,
  hi: number,
): number[] {
  const knots: number[] = lo === -Infinity && hi === Infinity ? [0] : [lo, hi];
  for (const bout of bouts) {
    const own: number[] = [
      bout.from,
      bout.from + ONSET,
      bout.at,
      bout.at + bout.recovery,
      (1 + bout.from / ONSET + bout.at / bout.recovery) /
        (1 / ONSET + 1 / bout.recovery),
    ];
    for (const t of own) if (t > lo && t < hi) knots.push(t);
  }
  knots.sort((a: number, b: number): number => a - b);
  const cuts: number[] = [knots[0]!];
  for (let k: number = 1; k < knots.length; k++) {
    const a: number = knots[k - 1]!;
    const b: number = knots[k]!;
    if (b <= a) continue;

    // Where two bouts' lines cross inside this span, the envelope changes line.
    const crossings: number[] = [b];
    for (let i: number = 0; i < bouts.length; i++)
      for (let j: number = i + 1; j < bouts.length; j++) {
        const da: number =
          bouts[i]!.weight * share(bouts[i]!, a) -
          bouts[j]!.weight * share(bouts[j]!, a);
        const db: number =
          bouts[i]!.weight * share(bouts[i]!, b) -
          bouts[j]!.weight * share(bouts[j]!, b);
        if (da * db < 0) crossings.push(a + ((b - a) * da) / (da - db));
      }
    crossings.sort((x: number, y: number): number => x - y);
    cuts.push(...crossings);
  }
  return cuts;
}

/* Store each cut's signed area from zero and integrate only the requested remainder. */
function prepareExertion(
  bouts: readonly IBout[],
): (seconds: number) => IExertionRead {
  if (bouts.length === 0) return () => RESTING_EXERTION;
  const times: number[] = exertionCuts(bouts, -Infinity, Infinity);
  const values: number[] = times.map((t: number): number => envelope(bouts, t));
  const areas: number[] = times.map((_: number): number => 0);
  const zero: number = times.indexOf(0);
  function timeAt(index: number): number {
    return times[index]!;
  }
  for (let i: number = zero + 1; i < times.length; ++i)
    areas[i] =
      areas[i - 1]! +
      cubicArea(times[i]! - times[i - 1]!, values[i - 1]!, values[i]!);
  for (let i: number = zero - 1; i >= 0; --i)
    areas[i] =
      areas[i + 1]! +
      cubicArea(times[i]! - times[i + 1]!, values[i + 1]!, values[i]!);

  return (seconds: number): IExertionRead => {
    const boundary: number =
      seconds >= 0
        ? AutoMovieEngineKeyframeSearch.firstAfter(times.length, timeAt, seconds) - 1
        : AutoMovieEngineKeyframeSearch.firstAtOrAfter(times.length, timeAt, seconds);
    const value: number = envelope(bouts, seconds);
    return {
      drive: value ** 3,
      driven:
        areas[boundary]! +
        cubicArea(seconds - times[boundary]!, values[boundary]!, value),
    };
  };
}

function cubicArea(seconds: number, a: number, b: number): number {
  return (seconds * (a ** 3 + a * a * b + a * b * b + b ** 3)) / 4;
}

const RESTING_EXERTION: IExertionRead = { drive: 0, driven: 0 };

/*
 * Resting band, breaths a minute (Cretikos et al. 2008).
 */
const BAND: readonly [number, number] = [12, 20];

/*
 * Share of a cycle spent inhaling (Tobin et al. 1983).
 */
const INSPIRATION: number = 0.42;

/*
 * Mean interval between sighs, seconds (Ramirez 2014).
 */
const SIGH_INTERVAL: number = 300;

/*
 * A sigh's amplitude in tidal breaths (provisional).
 */
const SIGH: number = 2.5;

/*
 * Rate at full exertion, breaths a minute: the peak breathing frequency of
 * graded treadmill exercise to exhaustion, 44 +- 8 in men and 42 +- 8 in
 * women, their mean (Loe, Steinshamn and Wisloff 2014, PLoS ONE 9:e113884,
 * Table 2, 4631 adults).
 */
const EXERTION_RATE: number = 43;

/*
 * Amplitude at full exertion, tidal breaths: the same study's peak tidal
 * volume, 2.84 L in men and 1.94 L in women (Loe et al. 2014, Table 2), over
 * a resting tidal volume of about 0.5 L (West, Respiratory Physiology: The
 * Essentials), about five resting breaths.
 */
const EXERTION_AMPLITUDE: number = 5;

/*
 * Seconds over which a bout with a start comes to its full drive: ventilation
 * follows exercise onset after a 15 to 20 s delay with a time constant of
 * about 40 to 60 s (Whipp and Ward 1990, Med Sci Sports Exerc 22:62), so the
 * ramp spans the slower end.
 */
const ONSET: number = 60;

/*
 * A bout's recovery seconds when it names none: the same span as the onset,
 * ventilation's off-kinetics mirroring its on-kinetics (Whipp and Ward
 * 1990).
 */
const RECOVERY: number = 60;

/* A turn of the lung: its second and its volume in tidal breaths. */
interface IBreathKey {
  time: number;
  volume: number;
}

/* The breaths taken by a second, and the second they are taken by. */
interface ICycles {
  at(seconds: number): number;
  time(cycles: number): number;
}

/* A bone and its clinical angles at one tidal breath, degrees. */
type ITidal = readonly [AutoMovieHumanoidBone, IAutoMovieVector3];

/* The angles of one tidal breath (provisional). */
const TIDAL: readonly ITidal[] = [
  ["chest", { x: -1.5, y: 0, z: 0 }],
  ["upperChest", { x: -1, y: 0, z: 0 }],
  ["spine", { x: -0.5, y: 0, z: 0 }],
  ["leftShoulder", { x: 0, y: 1, z: 0 }],
  ["rightShoulder", { x: 0, y: 1, z: 0 }],
];

/* The bracket a breath's second is found to, seconds. */
const TIME_TOLERANCE: number = 1e-9;
