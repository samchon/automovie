import { AutoMovieArchetypeBowl } from "../../models/props/container/AutoMovieArchetypeBowl";
import { AutoMovieArchetypeVase } from "../../models/props/container/AutoMovieArchetypeVase";
import { AutoMovieArchetypeAshtray } from "../../models/props/household/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeCookingPot } from "../../models/props/household/AutoMovieArchetypeCookingPot";
import type { ArchetypePoint } from "./ArchetypePoint";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const OWN = { sizes: "specimen" } as const;
const BODY: readonly string[] = ["floor", "wall"];

/** A length the author gave, met exactly. */
const given = (
  name: string,
  read: IArchetypePromise["read"],
  equals: number,
): IArchetypePromise => ({ name, read, equals });

/** The vessel stands at the size and mass it was given. */
const sized = (
  parts: readonly string[],
  diameter: number,
  height: number,
): IArchetypePromise[] => [
  RESTING_PROMISE,
  MASS_PROMISE,
  given("the rim is as wide as given", { type: "extent", parts, along: "x" }, diameter),
  given("the rim is as deep as wide", { type: "extent", parts, along: "z" }, diameter),
  given("the rim is as high as given", { type: "extent", parts, along: "y" }, height),
];

/** Nothing, or something, lies on the line between two points. */
const crosses = (
  name: string,
  from: ArchetypePoint,
  to: ArchetypePoint,
  free: boolean,
): IArchetypePromise => ({
  name,
  read: { type: "crossings", from, to },
  ...(free ? { equals: 0 } : { least: 1 }),
});

const pot = (
  change: Partial<Extract<AutoMovieArchetypeCookingPot.IParams, { kind: "stockpot" }>>,
) =>
  AutoMovieArchetypeCookingPot.create({
    ...OWN,
    kind: "stockpot",
    diameter: 0.3,
    height: 0.24,
    mass: 3.1,
    ...change,
  });

/** Vessels at an author's own sizes and builds, lidded pots and notched rims. */
export const vesselCases: Readonly<Record<string, IArchetypeCase>> = {
  "vessel-bowl-specimen": {
    create: () =>
      AutoMovieArchetypeBowl.create({
        ...OWN,
        diameter: 0.24,
        height: 0.1,
        mass: 0.8,
        build: { foot: 0.4, wall: 0.008, floor: 0.012 },
      }),
    promises: [
      ...sized([...BODY], 0.24, 0.1),
      given("the foot is the author's share of the rim", { type: "extent", parts: ["floor"], along: "x" }, 0.096),
      given(
        "things lie on the thicker floor",
        { type: "distance", from: { at: {} }, to: { site: "inside" }, along: "y" },
        0.012,
      ),
    ],
  },
  "vessel-ashtray-notched": {
    create: () =>
      AutoMovieArchetypeAshtray.create({
        model: "nachtmann",
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "diameter"),
      spanPromise("z", "diameter"),
      spanPromise("y", "height"),
      crosses(
        "a cigarette passes through the notch over its bottom",
        { site: "rest-0", offset: { x: -0.02, y: 0.003 } },
        { site: "rest-0", offset: { x: 0.02, y: 0.003 } },
        true,
      ),
      // Beside the notch's middle, where two of the wall's flats meet in a plane
      // that holds the whole line.
      crosses(
        "the wall stands under the notch",
        { site: "rest-0", offset: { x: -0.02, y: -0.003, z: 0.002 } },
        { site: "rest-0", offset: { x: 0.02, y: -0.003, z: 0.002 } },
        false,
      ),
      {
        name: "the notch lies below the rim",
        read: {
          type: "distance",
          from: { site: "rest-0" },
          to: { site: "edge" },
          along: "y",
        },
        least: 0.005,
      },
    ],
  },
  "vessel-ashtray-specimen": {
    create: () =>
      AutoMovieArchetypeAshtray.create({
        ...OWN,
        diameter: 0.14,
        height: 0.045,
        mass: 0.6,
        build: { notches: { count: 8, turn: 10, depth: 0.4 } },
      }),
    promises: [
      ...sized([...BODY, "rim-0", "rim-2", "rim-4", "rim-6"], 0.14, 0.045),
      given(
        "the last notch lies at the author's depth",
        { type: "distance", from: { site: "rest-7" }, to: { site: "edge" }, along: "y" },
        0.016,
      ),
    ],
  },
  "vessel-stockpot-lidded": {
    create: () => pot({ lid: true }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      crosses(
        "the lid closes the pot",
        { site: "inside", offset: { y: 0.01 } },
        { site: "inside", offset: { y: 0.5 } },
        false,
      ),
      given(
        "the lid lies on the rim",
        {
          type: "distance",
          from: { parts: ["wall"], align: { y: "max" } },
          to: { parts: ["lid"], align: { y: "min" } },
          along: "y",
        },
        0,
      ),
    ],
  },
  "vessel-stockpot-lid-raised": {
    create: () => pot({ lid: true, diameter: 0.2, height: 0.16, mass: 2 }),
    state: travelEndState("lid"),
    promises: [
      travelPromise("lid"),
      {
        name: "the raised lip is clear of the rim",
        read: {
          type: "distance",
          from: { parts: ["wall"], align: { y: "max" } },
          to: { parts: ["lid-lip"], align: { y: "min" } },
          along: "y",
        },
        least: 0.01,
      },
    ],
  },
  "vessel-saucepan-specimen": {
    create: () =>
      AutoMovieArchetypeCookingPot.create({
        ...OWN,
        kind: "saucepan",
        diameter: 0.2,
        height: 0.09,
        mass: 1.4,
        build: { handle: 0.21, grip: 0.02 },
      }),
    promises: [
      ...sized([...BODY], 0.2, 0.09),
      given(
        "the handle is as long as its author made it",
        {
          type: "distance",
          from: { parts: ["wall"], align: { x: "max" } },
          to: { parts: ["handle"], align: { x: "max" } },
          along: "x",
        },
        0.21,
      ),
    ],
  },
  "vessel-vase-specimen": {
    create: () =>
      AutoMovieArchetypeVase.create({
        ...OWN,
        diameter: 0.09,
        height: 0.21,
        mass: 0.5,
        build: { foot: 0.7, wall: 0.003 },
      }),
    promises: [
      ...sized([...BODY], 0.09, 0.21),
      given("the vase tapers to the author's foot", { type: "extent", parts: ["floor"], along: "x" }, 0.063),
    ],
  },
  ...faultyCases(pot, {
    "vessel-stockpot-specimen-without-a-diameter": [
      { diameter: undefined },
      "The specimen has a diameter.",
    ],
  }),
  "vessel-stockpot-handles-below-the-stove": {
    create: () => pot({ height: 0.03 }),
    faults: true,
  },
};
