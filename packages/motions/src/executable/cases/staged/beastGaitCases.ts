import { AutoMovieMotionLegs } from "../../../templates/locomotion/walking/AutoMovieMotionLegs";
import type { IStagedCase } from "./IStagedCase";
import { beastCase } from "./beastCase";
import { leggedWay } from "./leggedWay";
import { placeBeast } from "./placeBeast";

/**
 * Animals with any number of feet go: each gait is a row of the order of the feet, the share of a
 * pass that a foot stands, the way of a pass and its seconds.
 *
 * Ways are shares of the size of the animal. The seconds of one on four legs grow with the root of
 * its height over gravity, as a leg swings, so a foal steps faster than its mare in the same row.
 */
export function beastGaitCases(): readonly IStagedCase[] {
  return Object.entries(GAITS).flatMap(([name, { kinds, ...gait }]) => kinds.map((kind) => goes(`gait-${name}-${kind}`, kind, gait)));
}

/** One gait. Lengths are shares of the size of the animal. */
interface IGait {
  /** Phase of each foot: the share of a pass by which it is later. */
  readonly feet: Readonly<Record<string, number>>;

  /** The way of a pass to the left and ahead. */
  readonly stride: leggedWay.IGait["stride"];

  /** Seconds of a pass, or that many times the root of the height over gravity. */
  readonly period: number;
  readonly swings?: true;
  readonly passes: number;
  readonly duty: number;
  readonly lift: number;
  readonly sinks?: number;
}

function goes(name: string, kind: placeBeast.Kind, { feet, stride: { x = 0, z = 0 }, period, swings, passes, duty, lift, sinks = 0 }: IGait): IStagedCase {
  return beastCase(name, {
    beasts: () => ({ goer: placeBeast(kind) }),
    does: ({ goer: { animal, size } }) => {
      const gait: leggedWay.IGait = {
        animal, feet, passes, duty, lift: lift * size, sinks: sinks * size, stride: { x: x * size, z: z * size },
        period: swings === undefined ? period : period * Math.sqrt(size / GRAVITY),
      };
      return { seconds: AutoMovieMotionLegs.lasts(gait) + 0.3, statements: leggedWay(gait) };
    },
  });
}

const GRAVITY: number = 9.81;

/** The four feet of a quadruped. */
function four(leftFore: number, rightFore: number, leftHind: number, rightHind: number): Readonly<Record<string, number>> {
  return { leftFore, rightFore, leftHind, rightHind };
}

/** Pairs of legs, from the front to the back: the left one of each at a phase, and the right one so much later. */
function pairs(count: number, left: (pair: number) => number, between: number): Readonly<Record<string, number>> {
  const share = (phase: number): number => ((phase % 1) + 1) % 1;
  return Object.fromEntries(Array.from({ length: count }, (_, index) => [[`leftLeg${index + 1}`, share(left(index))], [`rightLeg${index + 1}`, share(left(index) + between)]] as const).flat());
}

/**
 * The order of a lateral sequence walk is that of Hildebrand, with the hind foot of a side ahead
 * of its fore foot by about a quarter of a pass. Ways and seconds are chosen.
 */
const GAITS: Readonly<Record<string, IGait & { readonly kinds: readonly placeBeast.Kind[] }>> = {
  walk: { kinds: ["horse", "cob", "foal"], feet: four(0.25, 0.75, 0, 0.5), stride: { z: 1.1 }, period: 2.5, swings: true, passes: 3, duty: 0.6, lift: 0.08, sinks: 0.03 },
  stroll: { kinds: ["dog", "cat"], feet: four(0.16, 0.66, 0, 0.5), stride: { z: 1.1 }, period: 2.4, swings: true, passes: 4, duty: 0.6, lift: 0.08, sinks: 0.03 },
  plod: { kinds: ["ox"], feet: four(0.22, 0.72, 0, 0.5), stride: { z: 0.95 }, period: 3, swings: true, passes: 3, duty: 0.66, lift: 0.06, sinks: 0.03 },
  pace: { kinds: ["camel"], feet: four(0.14, 0.64, 0, 0.5), stride: { z: 1.2 }, period: 3, swings: true, passes: 3, duty: 0.62, lift: 0.06, sinks: 0.03 },
  trot: { kinds: ["horse", "cob", "dog"], feet: four(0, 0.5, 0.5, 0), stride: { z: 1.6 }, period: 1.7, swings: true, passes: 5, duty: 0.43, lift: 0.12, sinks: 0.05 },
  amble: { kinds: ["horse"], feet: four(0.5, 0, 0.5, 0), stride: { z: 1.5 }, period: 1.75, swings: true, passes: 5, duty: 0.45, lift: 0.1, sinks: 0.05 },
  canter: { kinds: ["horse", "cob"], feet: four(0.6, 0.3, 0.3, 0), stride: { z: 1.9 }, period: 1.45, swings: true, passes: 5, duty: 0.35, lift: 0.14, sinks: 0.06 },
  gallop: { kinds: ["horse", "dog"], feet: four(0.6, 0.45, 0.12, 0), stride: { z: 2.3 }, period: 1.15, swings: true, passes: 6, duty: 0.3, lift: 0.16, sinks: 0.08 },
  // A foot under pain stands shorter than its partner, which comes down early for it.
  limp: { kinds: ["horse", "dog"], feet: four(0.25, 0.66, 0, 0.5), stride: { z: 0.7 }, period: 2.8, swings: true, passes: 3, duty: 0.6, lift: 0.05, sinks: 0.02 },
  "rein-back": { kinds: ["horse"], feet: four(0, 0.5, 0.5, 0), stride: { z: -0.45 }, period: 2.6, swings: true, passes: 3, duty: 0.6, lift: 0.07, sinks: 0.03 },
  "two-track": { kinds: ["horse"], feet: four(0, 0.5, 0.5, 0), stride: { x: 0.35, z: 0.9 }, period: 1.9, swings: true, passes: 4, duty: 0.5, lift: 0.1, sinks: 0.04 },
  // The trunk is low and ahead of the feet, as before a load.
  draught: { kinds: ["ox", "horse"], feet: four(0.25, 0.75, 0, 0.5), stride: { z: 0.6 }, period: 3.4, swings: true, passes: 3, duty: 0.7, lift: 0.05, sinks: 0.07 },
  stalk: { kinds: ["cat"], feet: four(0.25, 0.75, 0, 0.5), stride: { z: 0.7 }, period: 5, swings: true, passes: 2, duty: 0.75, lift: 0.08, sinks: 0.2 },
  // Legs beside each other take turns, and so do those of a side.
  sideways: { kinds: ["crab"], feet: pairs(4, (pair) => (pair % 2) / 2, 0.5), stride: { x: 0.5 }, period: 0.5, passes: 4, duty: 0.6, lift: 0.08 },
  tripod: { kinds: ["insect"], feet: pairs(3, (pair) => (pair % 2) / 2, 0.5), stride: { z: 0.35 }, period: 0.16, passes: 6, duty: 0.55, lift: 0.05 },
  tetrapod: { kinds: ["spider"], feet: pairs(4, (pair) => (pair % 2) / 2, 0.5), stride: { z: 0.5 }, period: 0.4, passes: 4, duty: 0.6, lift: 0.1 },
  // The wave of the legs runs from the last pair to the first one.
  wave: { kinds: ["myriapod"], feet: pairs(11, (pair) => -pair / 5, 0.5), stride: { z: 0.07 }, period: 0.4, passes: 4, duty: 0.6, lift: 0.01 },
  strut: { kinds: ["bird"], feet: { leftFoot: 0, rightFoot: 0.5 }, stride: { z: 0.45 }, period: 0.45, passes: 5, duty: 0.6, lift: 0.08, sinks: 0.02 },
};
