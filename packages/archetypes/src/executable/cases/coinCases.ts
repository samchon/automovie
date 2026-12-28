import { COIN_BUILD } from "../../internal/coin/COIN_BUILD";
import { AutoMovieArchetypeCoin } from "../../models/props/equipment/AutoMovieArchetypeCoin";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { asPartCase } from "./internal/asPartCase";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";

const { REFERENCE, STANDARDS } = AutoMovieArchetypeCoin;

type Sizes = Readonly<Record<AutoMovieArchetypeCoin.Dimension, number>>;

const coin = (id: string, { mass, ...sizes }: Sizes) =>
  asPartCase(id, AutoMovieArchetypeCoin.part({ ...sizes, kg: mass }));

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
    create: () => coin("coin-rest", REFERENCE),
    promises: [
      ...measures(REFERENCE),
      // Fingers close round the edge, so its site looks out to a palm and not up its axis.
      facingPromise("edge", "z", 0),
      facingPromise("faceObverse", "y", 0),
      facingPromise("faceReverse", "y", 180),
      ...placedAt("faceObverse", { y: (1 - COIN_BUILD.relief) * REFERENCE.thickness }),
      ...placedAt("faceReverse", { y: COIN_BUILD.relief * REFERENCE.thickness }),
    ],
  },
  "coin-quarter-dollar": {
    create: () => coin("coin-quarter-dollar", STANDARDS.quarterDollar),
    promises: measures(STANDARDS.quarterDollar),
  },
  "coin-one-euro": {
    create: () => coin("coin-one-euro", STANDARDS.oneEuro),
    promises: measures(STANDARDS.oneEuro),
  },
  "coin-two-euro": {
    create: () => coin("coin-two-euro", STANDARDS.twoEuro),
    promises: measures(STANDARDS.twoEuro),
  },
  "coin-own-rim": {
    create: () =>
      asPartCase(
        "coin-own-rim",
        AutoMovieArchetypeCoin.part({
          diameter: 0.04,
          thickness: 0.003,
          kg: 0.03,
          build: { face: 0.7, relief: 0.2 },
        }),
      ),
    promises: [
      ...measures({ diameter: 0.04, thickness: 0.003, mass: 0.03 }),
      partReaches("face", "x", "max", 0.014),
      ...placedAt("faceObverse", { y: 0.0024 }),
    ],
  },
  "coin-thick-as-a-pellet": {
    create: () => coin("coin-thick-as-a-pellet", { ...REFERENCE, thickness: 0.013 }),
    promises: measures({ ...REFERENCE, thickness: 0.013 }),
  },
};
