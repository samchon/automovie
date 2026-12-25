import { COIN_BUILD } from "../../internal/coin/COIN_BUILD";
import { AutoMovieArchetypeCoin } from "../../models/props/equipment/AutoMovieArchetypeCoin";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";

const { REFERENCE, STANDARDS } = AutoMovieArchetypeCoin;

type Sizes = Readonly<Record<AutoMovieArchetypeCoin.Dimension, number>>;

const coin = (sizes: Sizes) =>
  AutoMovieArchetypeCoin.create({
    ...sizes,
  });

/** The coin's own size and weight, read from the built model. */
const measures = ({ diameter, thickness, mass }: Sizes): IArchetypePromise[] => [
  RESTING_PROMISE,
  partReaches("rim", "x", "max", diameter / 2),
  partReaches("rim", "y", "max", thickness),
  {
    name: `the coin weighs ${mass} kg`,
    read: { type: "mass" },
    equals: mass,
    within: 1e-9,
  },
];

/** What a thumb and a table need of the coin. */
export const coinCases: Readonly<Record<string, IArchetypeCase>> = {
  "coin-rest": {
    create: () => coin(REFERENCE),
    promises: [
      ...measures(REFERENCE),
      facingPromise("edge", "y", 0),
      facingPromise("faceObverse", "y", 0),
      facingPromise("faceReverse", "y", 180),
      ...placedAt("faceObverse", { y: (1 - COIN_BUILD.relief) * REFERENCE.thickness }),
      ...placedAt("faceReverse", { y: COIN_BUILD.relief * REFERENCE.thickness }),
    ],
  },
  "coin-quarter-dollar": {
    create: () => coin(STANDARDS.quarterDollar),
    promises: measures(STANDARDS.quarterDollar),
  },
  "coin-one-euro": {
    create: () => coin(STANDARDS.oneEuro),
    promises: measures(STANDARDS.oneEuro),
  },
  "coin-two-euro": {
    create: () => coin(STANDARDS.twoEuro),
    promises: measures(STANDARDS.twoEuro),
  },
  "coin-own-rim": {
    create: () =>
      AutoMovieArchetypeCoin.create({
        diameter: 0.04,
        thickness: 0.003,
        mass: 0.03,
        build: { face: 0.7, relief: 0.2 },
      }),
    promises: [
      ...measures({ diameter: 0.04, thickness: 0.003, mass: 0.03 }),
      partReaches("face", "x", "max", 0.014),
      ...placedAt("faceObverse", { y: 0.0024 }),
    ],
  },
  "coin-thick-as-a-pellet": {
    create: () => coin({ ...REFERENCE, thickness: 0.013 }),
    promises: measures({ ...REFERENCE, thickness: 0.013 }),
  },
};
