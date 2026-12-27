import type { IAnimalGait } from "./IAnimalGait";

/** The four feet of a quadruped. */
function four(
  leftFore: number,
  rightFore: number,
  leftHind: number,
  rightHind: number,
): Readonly<Record<string, number>> {
  return { leftFore, rightFore, leftHind, rightHind };
}

type Pair = readonly [left: number, right: number];

/** Pairs of legs from the front to the back, each with its two phases. */
function pairs(...phases: readonly Pair[]): Readonly<Record<string, number>> {
  return Object.fromEntries(
    phases.flatMap(
      ([left, right]: Pair, index: number): readonly PairEntry[] => [
        [`leftLeg${index + 1}`, left],
        [`rightLeg${index + 1}`, right],
      ],
    ),
  );
}

type PairEntry = readonly [leg: string, phase: number];

const LEFT: Pair = [0, 0.5];
const RIGHT: Pair = [0.5, 0];
const ALTERNATING: Readonly<Record<string, number>> = pairs(
  LEFT,
  RIGHT,
  LEFT,
  RIGHT,
);

/** Five pairs to each wave, with the right legs half a cycle ahead. */
const WAVE: readonly Pair[] = [
  LEFT,
  [0.8, 0.3],
  [0.6, 0.1],
  [0.4, 0.9],
  [0.2, 0.7],
];

/**
 * Gaits of bodies on two, four, six, eight or more feet.
 *
 * The order of a lateral sequence walk is that of Hildebrand, with the hind foot of a side ahead
 * of its fore foot by about a quarter of a pass. Ways and seconds are chosen.
 */
export const ANIMAL_GAITS = {
  walk: { feet: four(0.25, 0.75, 0, 0.5), stride: { z: 1.1 }, period: 2.5, swings: true, duty: 0.6, lift: 0.08, sinks: 0.03 },
  stroll: { feet: four(0.16, 0.66, 0, 0.5), stride: { z: 1.1 }, period: 2.4, swings: true, duty: 0.6, lift: 0.08, sinks: 0.03 },
  plod: { feet: four(0.22, 0.72, 0, 0.5), stride: { z: 0.95 }, period: 3, swings: true, duty: 0.66, lift: 0.06, sinks: 0.03 },
  pace: { feet: four(0.14, 0.64, 0, 0.5), stride: { z: 1.2 }, period: 3, swings: true, duty: 0.62, lift: 0.06, sinks: 0.03 },
  trot: { feet: four(0, 0.5, 0.5, 0), stride: { z: 1.6 }, period: 1.7, swings: true, duty: 0.43, lift: 0.12, sinks: 0.05 },
  amble: { feet: four(0.5, 0, 0.5, 0), stride: { z: 1.5 }, period: 1.75, swings: true, duty: 0.45, lift: 0.1, sinks: 0.05 },
  canter: { feet: four(0.6, 0.3, 0.3, 0), stride: { z: 1.9 }, period: 1.45, swings: true, duty: 0.35, lift: 0.14, sinks: 0.06 },
  gallop: { feet: four(0.6, 0.45, 0.12, 0), stride: { z: 2.3 }, period: 1.15, swings: true, duty: 0.3, lift: 0.16, sinks: 0.08 },
  // A foot under pain stands shorter than its partner, which comes down early for it.
  limp: { feet: four(0.25, 0.66, 0, 0.5), stride: { z: 0.7 }, period: 2.8, swings: true, duty: 0.6, lift: 0.05, sinks: 0.02 },
  "rein-back": { feet: four(0, 0.5, 0.5, 0), stride: { z: -0.45 }, period: 2.6, swings: true, duty: 0.6, lift: 0.07, sinks: 0.03 },
  "two-track": { feet: four(0, 0.5, 0.5, 0), stride: { x: 0.35, z: 0.9 }, period: 1.9, swings: true, duty: 0.5, lift: 0.1, sinks: 0.04 },
  // The trunk is low and ahead of the feet, as before a load.
  draught: { feet: four(0.25, 0.75, 0, 0.5), stride: { z: 0.6 }, period: 3.4, swings: true, duty: 0.7, lift: 0.05, sinks: 0.07 },
  stalk: { feet: four(0.25, 0.75, 0, 0.5), stride: { z: 0.7 }, period: 5, swings: true, duty: 0.75, lift: 0.08, sinks: 0.2 },
  // Legs beside each other take turns, and so do those of a side.
  sideways: { feet: ALTERNATING, stride: { x: 0.5 }, period: 0.5, duty: 0.6, lift: 0.08 },
  tripod: { feet: pairs(LEFT, RIGHT, LEFT), stride: { z: 0.35 }, period: 0.16, duty: 0.55, lift: 0.05 },
  tetrapod: { feet: ALTERNATING, stride: { z: 0.5 }, period: 0.4, duty: 0.6, lift: 0.1 },
  // The wave of the legs runs from the last pair to the first one.
  wave: { feet: pairs(...WAVE, ...WAVE, LEFT), stride: { z: 0.07 }, period: 0.4, duty: 0.6, lift: 0.01 },
  strut: { feet: { leftFoot: 0, rightFoot: 0.5 }, stride: { z: 0.45 }, period: 0.45, duty: 0.6, lift: 0.08, sinks: 0.02 },
} as const satisfies Readonly<Record<string, IAnimalGait>>;
