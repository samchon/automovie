import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { AutoMovieArchetypeScenicContainer } from "../../models/props/container/AutoMovieArchetypeScenicContainer";
import { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The model's lowest point is on the surface it is placed on. */
const RESTING: IArchetypePromise = {
  name: "the model rests at height zero",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/** The model spans one of its own dimensions along one axis. */
function measures(
  along: "x" | "y" | "z",
  dimension: string,
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** A saved container: its outer size and the place things are set. */
function container(
  kind: AutoMovieArchetypeScenicContainer.Kind,
  site: "top" | "inside",
): IArchetypeCase {
  const height = { read: { type: "dimension", id: "height" } } as const;
  return {
    create: () => AutoMovieArchetypeScenicContainer.create({
      kind,
      location: { file: "src/executable/cases/canopyCases.ts", line: 39, column: 19 },
      ...(kind === "moldedCrate" ? {} : { width: 0.5, height: 0.4, depth: 0.3, mass: 1 }),
    }, 1),
    promises: [
      RESTING,
      measures("x", "width"),
      measures("y", "height"),
      measures("z", "depth"),
      {
        name:
          site === "top"
            ? "what is set on top rests at the height"
            : "what is put inside stands above the ground and below the rim",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site },
          along: "y",
        },
        ...(site === "top"
          ? { equals: height }
          : { least: 0.001, most: height }),
        within: 1e-9,
      },
    ],
  };
}

/** The facts of saved containers and a stick umbrella, closed and open. */
export const canopyCases: Readonly<Record<string, IArchetypeCase>> = {
  "canopy-container-coil-basket": container("coilBasket", "top"),
  "canopy-container-fish-basket": container("woodenFishBasket", "inside"),
  "canopy-container-plank-coffer": container("plankCoffer", "top"),
  "canopy-container-molded-crate": container("moldedCrate", "inside"),
  "canopy-container-cargo-pod": container("cargoPod", "top"),
  "canopy-umbrella-closed": {
    create: () =>
      AutoMovieArchetypeUmbrella.create({
        location: {
          file: "src/executable/cases/canopyCases.ts",
          line: 79,
          column: 7,
        },
        open: false,
        model: "classic",
        ...ACCESSORY_INPUTS.umbrella,
      }),
    promises: [RESTING, measures("y", "length")],
  },
  "canopy-umbrella-open": {
    create: () =>
      AutoMovieArchetypeUmbrella.create({
        location: {
          file: "src/executable/cases/canopyCases.ts",
          line: 88,
          column: 7,
        },
        open: true,
        model: "classic",
        build: { ferrule: 0.05 },
        ...ACCESSORY_INPUTS.umbrella,
      }),
    promises: [
      RESTING,
      measures("y", "length"),
      {
        name: "the ribs' axes reach the rim of the canopy, and a corner of a rib no more than its thickness beyond",
        read: { type: "extent", parts: ["rib-2", "rib-6"], along: "x" },
        least: { read: { type: "dimension", id: "canopy" } },
        most: { read: { type: "dimension", id: "canopy" }, plus: 0.004 },
      },
      {
        name: "rain falls on the canopy, which the ferrule tops by its 50 mm",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "canopy" },
          along: "y",
        },
        equals: { read: { type: "extent", along: "y" }, plus: -0.05 },
        within: 1e-9,
      },
    ],
  },
};
