import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { AutoMovieArchetypeCargoPod } from "../../templates/props/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeMoldedCrate } from "../../templates/props/AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypePlankCoffer } from "../../templates/props/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "../../templates/props/AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeUmbrella } from "../../templates/props/household/AutoMovieArchetypeUmbrella";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";

const SIZE = { width: 0.5, height: 0.4, depth: 0.3, kg: 1 } as const;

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

/** A container: its outer size and the place things are set. */
function container(
  create: IArchetypeCase["create"],
  site: "top" | "inside",
): IArchetypeCase {
  const height = { read: { type: "dimension", id: "height" } } as const;
  return {
    create,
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

/** The facts of containers and a stick umbrella, closed and open. */
export const canopyCases: Readonly<Record<string, IArchetypeCase>> = {
  "canopy-container-coil-basket": container(() => AutoMovieArchetypeScenicBasket.part({ kind: "coilBasket", ...SIZE }), "top"),
  "canopy-container-fish-basket": container(() => AutoMovieArchetypeScenicBasket.part({ kind: "woodenFishBasket", ...SIZE }), "inside"),
  "canopy-container-plank-coffer": container(() => AutoMovieArchetypePlankCoffer.part(SIZE), "top"),
  "canopy-container-molded-crate": container(() => asPartCase("case", AutoMovieArchetypeMoldedCrate.part({}), { seed: 1 }), "inside"),
  "canopy-container-cargo-pod": container(() => AutoMovieArchetypeCargoPod.part(SIZE), "top"),
  "canopy-umbrella-closed": {
    create: () =>
      AutoMovieArchetypeUmbrella.part({
        open: false,
        model: "classic",
        ...ACCESSORY_INPUTS.umbrella,
      }),
    promises: [RESTING, measures("y", "length")],
  },
  "canopy-umbrella-open": {
    create: () =>
      AutoMovieArchetypeUmbrella.part({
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
