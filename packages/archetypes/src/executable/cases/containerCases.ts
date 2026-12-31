import { AutoMovieGeometryMath } from "@automovie/geometry";
import { TRAY_MODELS } from "../../internal/tableware-geometry/TRAY_MODELS";
import { POUR_VESSEL_MODELS } from "../../internal/container-geometry/POUR_VESSEL_MODELS";
import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { CUP_INPUTS } from "./internal/CUP_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";
import { AutoMovieArchetypeUmbrella } from "../../templates/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeServingTray } from "../../templates/props/AutoMovieArchetypeServingTray";
import { AutoMovieArchetypeCarryBasket } from "../../templates/props/AutoMovieArchetypeCarryBasket";
import { AutoMovieArchetypeBowl } from "../../templates/props/AutoMovieArchetypeBowl";
import { AutoMovieArchetypeVase } from "../../templates/props/AutoMovieArchetypeVase";
import { AutoMovieArchetypeMoldedCrate } from "../../templates/props/AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypeBox } from "../../templates/props/AutoMovieArchetypeBox";
import { AutoMovieArchetypeDrinkware } from "../../templates/props/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypePourVessel } from "../../templates/props/AutoMovieArchetypePourVessel";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { HANDLE_CLEARANCE } from "./HANDLE_CLEARANCE";
import { asPartCase } from "./internal/asPartCase";

/** The eight ribs of an umbrella. */
const UMBRELLA_RIBS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];

/**
 * The opened ribs' span along an axis: the canopy's width and the corner of each
 * rib's end leaning out by the rib's thickness times the cosine of its 75 degrees.
 */
function umbrellaSpan(axis: "x" | "z"): IArchetypePromise.Bound {
  const thin: "x" | "z" = axis === "x" ? "z" : "x";
  return {
    read: { type: "dimension", id: "canopy" },
    plus: {
      // Rib 0 heads along Z and rib 2 a quarter turn on, along X.
      read: {
        type: "extent",
        parts: [axis === "x" ? "rib-2" : "rib-0"],
        along: thin,
      },
      times: AutoMovieGeometryMath.cos((75 * Math.PI) / 180),
    },
  };
}

/** The facts that make each container right beyond what every model keeps. */
export const containerCases: Readonly<Record<string, IArchetypeCase>> = {
  "container-box-over-lifting-limit": {
    create: () => asPartCase("case", AutoMovieArchetypeBox.part({ width: 0.43, height: 0.33, depth: 0.36, kg: 0.6, load: 25.5, rating: AutoMovieArchetypeBox.LOAD }), { seed: 3 }),
    faults: "The contents stay within the carton's rating.",
  },
  "container-box-two-hand-grips": {
    create: () => asPartCase("case", AutoMovieArchetypeBox.part({ width: 0.43, height: 0.33, depth: 0.36, kg: 0.6, load: 10, flaps: false }), { seed: 3 }),
    promises: [
      {
        name: "the box stands on the floor",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["floor", "front", "back", "left", "right", "topBoard"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the stacking site lies on the box's top",
        read: {
          type: "distance",
          from: { parts: ["floor", "front", "back", "left", "right", "topBoard"], align: { y: "max" } },
          to: { site: "top" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the left and right grips sit on opposite side walls, a box width apart",
        read: {
          type: "distance",
          from: { site: "rightGrip" },
          to: { site: "leftGrip" },
          along: "x",
        },
        equals: { read: { type: "extent", along: "x", parts: ["floor", "front", "back", "left", "right", "topBoard"] } },
        within: 1e-9,
      },
      {
        name: "the front surface is as wide as the box",
        read: { type: "size", site: "face", of: "width" },
        equals: { read: { type: "extent", along: "x", parts: ["floor", "front", "back", "left", "right", "topBoard"] } },
        within: 1e-9,
      },
      {
        name: "the load is part of the carried mass",
        read: { type: "mass" },
        least: 10,
      },
    ],
  },
  "container-tray-smula": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeServingTray.part(
        {
          model: "smula",
          ...TABLETOP_INPUTS.tray,
          kg: TABLETOP_INPUTS.tray.mass,
        }), { seed: 4 }),
    promises: [
      {
        name: "the tray is IKEA's 520 mm wide (SMULA)",
        read: { type: "extent", along: "x" },
        equals: TRAY_MODELS.smula.width,
        within: 1e-9,
      },
      {
        name: "the tray is 350 mm deep",
        read: { type: "extent", along: "z" },
        equals: TRAY_MODELS.smula.depth,
        within: 1e-9,
      },
      {
        name: "the tray is 30 mm tall",
        read: { type: "extent", along: "y" },
        equals: TRAY_MODELS.smula.height,
        within: 1e-9,
      },
    ],
  },
  "container-basket-handle": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeCarryBasket.part(
        {
          model: "risatorp42",
          ...TABLETOP_INPUTS.basket,
          kg: TABLETOP_INPUTS.basket.mass,
        }), { seed: 2 }),
    promises: [
      {
        name: "each wall stands on the floor",
        each: "wall",
        read: {
          type: "distance",
          from: { parts: ["floor"], align: { y: "max" } },
          to: { parts: ["$"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the inside is the floor's top",
        read: {
          type: "distance",
          from: { parts: ["floor"], align: { y: "max" } },
          to: { site: "inside" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "a hand passes between the rim and the handle bar's underside (NIOSH 94-110)",
        read: {
          type: "distance",
          from: { parts: ["wallFront"], align: { y: "max" } },
          to: { site: "grip" },
          along: "y",
        },
        least: {
          read: { type: "size", site: "grip", of: "aperture" },
          times: 0.5,
          plus: HANDLE_CLEARANCE,
        },
      },
      {
        name: "the handle is midway between the front and back walls",
        read: {
          type: "distance",
          from: { parts: null, align: { z: "center" } },
          to: { site: "grip" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "container-umbrella-ribs-open": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeUmbrella.part(
        {
          open: false,
          model: "classic",
          ...ACCESSORY_INPUTS.umbrella,
        }), { seed: 2 }),
    // The runner pushed to the end of its own slide opens the ribs.
    state: (model) => ({ runner: model.affordances.find(({ id }) => id === "runner")!.travel! }),
    promises: [
      ...UMBRELLA_RIBS.flatMap((k: number): IArchetypePromise[] => [
        {
          name: `rib ${k} opens the maker's 75 degrees when the runner is fully raised`,
          read: { type: "travel", joint: `rib${k}` },
          equals: 75,
          within: 1e-6,
        },
        {
          name: `rib ${k} hangs opposite rib ${(k + 4) % 8} across the shaft`,
          read: {
            type: "distance",
            from: { site: `rib${k}` },
            to: { site: `rib${(k + 4) % 8}` },
          },
          equals: {
            read: {
              type: "distance",
              from: {
                parts: ["shaft"],
                align: { x: "center", y: "max", z: "center" },
              },
              to: { site: `rib${k}` },
            },
            times: 2,
          },
          within: 1e-6,
        },
        {
          name: `rib ${k}'s hinge axis is square to its own heading`,
          read: {
            type: "angle",
            from: { site: `rib${k}`, axis: "y" },
            to: {
              from: {
                parts: ["shaft"],
                align: { x: "center", y: "max", z: "center" },
              },
              to: { site: `rib${k}` },
            },
          },
          equals: 90,
          within: 1e-6,
        },
      ]),
      {
        name: "opened, the ribs span the canopy's width side to side, with the rib's corner leaning out",
        read: {
          type: "extent",
          parts: UMBRELLA_RIBS.map((k: number): string => `rib-${k}`),
          along: "x",
        },
        equals: umbrellaSpan("x"),
        within: 1e-6,
      },
      {
        name: "opened, the ribs span the canopy's width front to back, with the rib's corner leaning out",
        read: {
          type: "extent",
          parts: UMBRELLA_RIBS.map((k: number): string => `rib-${k}`),
          along: "z",
        },
        equals: umbrellaSpan("z"),
        within: 1e-6,
      },
    ],
  },
  "container-umbrella-ribs-furled": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeUmbrella.part(
        {
          open: false,
          model: "exec",
          ...ACCESSORY_INPUTS.umbrella,
        }), { seed: 2 }),
    promises: [
      {
        name: "each rib hangs from the notch at the shaft's top",
        each: "rib-",
        read: {
          type: "distance",
          from: { parts: ["shaft"], align: { y: "max" } },
          to: { parts: ["$"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
      {
        name: "furled, the ribs hang straight down round the runner side to side",
        read: {
          type: "extent",
          parts: UMBRELLA_RIBS.map((k: number): string => `rib-${k}`),
          along: "x",
        },
        equals: {
          read: { type: "extent", parts: ["runner"], along: "x" },
          plus: { read: { type: "extent", parts: ["rib-0"], along: "x" } },
        },
        within: 1e-6,
      },
      {
        name: "furled, the ribs hang straight down round the runner front to back",
        read: {
          type: "extent",
          parts: UMBRELLA_RIBS.map((k: number): string => `rib-${k}`),
          along: "z",
        },
        equals: {
          read: { type: "extent", parts: ["runner"], along: "z" },
          plus: { read: { type: "extent", parts: ["rib-0"], along: "z" } },
        },
        within: 1e-6,
      },
      {
        name: "the runner rides on the shaft, wholly below the notch",
        read: {
          type: "distance",
          from: { parts: ["runner"], align: { y: "max" } },
          to: { parts: ["shaft"], align: { y: "max" } },
          along: "y",
        },
        least: 0,
      },
    ],
  },
  "container-box-negative-load": {
    create: () => asPartCase("case", AutoMovieArchetypeBox.part({ width: 0.43, height: 0.33, depth: 0.36, kg: 0.6, load: -1 }), { seed: 3 }),
    faults: "Value outside A carton holds nothing or something.",
  },
  "container-cup": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePourVessel.part(
        {
          kind: "cup",
          height: 0.055,
          diameter: 0.082,
        }), { seed: 1 }),
    promises: [
      {
        name: "the inside is open from the mouth down to the floor",
        read: {
          type: "crossings",
          from: { at: { x: 0, y: 0.065, z: 0 } },
          to: { at: { x: 0, y: 0.02, z: 0 } },
        },
        equals: 0,
      },
      {
        name: "a finger passes the handle's loop",
        read: {
          type: "crossings",
          from: { at: { x: -0.03, y: 0.0275, z: -0.052 } },
          to: { at: { x: 0.03, y: 0.0275, z: -0.052 } },
        },
        equals: 0,
      },
    ],
  },
  "container-pitcher": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePourVessel.part(
        {
          kind: "pitcher",
          height: 0.17,
          diameter: 0.11,
        }), { seed: 1 }),
    promises: [
      {
        name: "the inside is open from the mouth down to the floor",
        read: {
          type: "crossings",
          from: { at: { x: 0, y: 0.18, z: 0 } },
          to: { at: { x: 0, y: 0.02, z: 0 } },
        },
        equals: 0,
      },
      {
        name: "a finger passes the handle's loop",
        read: {
          type: "crossings",
          from: { at: { x: -0.03, y: 0.085, z: -0.07 } },
          to: { at: { x: 0.03, y: 0.085, z: -0.07 } },
        },
        equals: 0,
      },
    ],
  },
  "container-pitcher-specimen": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePourVessel.part({
        kind: "pitcher",
        sizes: "specimen",
        height: 0.3,
        diameter: 0.18,
        kg: 2.1,
        build: { base: 0.7, loop: 0.1, spout: { reach: 0.5, shoulder: 0.4 } },
      }), { seed: 1 }),
    promises: [
      {
        name: "the jug stands as high as given",
        read: { type: "extent", along: "y" },
        equals: 0.3,
      },
      {
        name: "the jug is as wide as given",
        read: { type: "extent", parts: ["wall"], along: "x" },
        equals: 0.18,
      },
      {
        name: "the base is the author's share of the rim",
        read: { type: "extent", parts: ["floor"], along: "x" },
        equals: 0.126,
      },
      {
        name: "the spout reaches as far as its author drew it",
        read: { type: "distance", from: { at: {} }, to: { site: "lip" }, along: "z" },
        equals: 0.135,
      },
      {
        name: "a hand hooks the longer loop",
        read: { type: "size", site: "grip", of: "length" },
        equals: 0.1,
      },
    ],
  },
  "container-pitcher-model": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePourVessel.part({
        kind: "pitcher",
        model: "alcoa",
      }), { seed: 1 }),
    promises: [
      {
        name: "a named jug has its maker's height",
        read: { type: "extent", along: "y" },
        equals: POUR_VESSEL_MODELS.pitcher.alcoa.fixed.height,
      },
      {
        name: "and that maker's mass",
        read: { type: "mass" },
        equals: POUR_VESSEL_MODELS.pitcher.alcoa.fixed.mass,
      },
    ],
  },
  "container-pitcher-of-two-makers": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePourVessel.part(
        {
          kind: "pitcher",
          height: 0.17,
          kg: 0.9,
        }), { seed: 1 }),
    faults: true,
  },
  "container-cup-loop-on-the-table": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePourVessel.part({
        kind: "cup",
        sizes: "specimen",
        height: 0.04,
        diameter: 0.09,
        kg: 0.12,
      }), { seed: 1 }),
    faults: true,
  },
  "container-bowl": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeBowl.part(
        {
        }), { seed: 1 }),
    promises: [
      {
        name: "the bowl rests on the floor at Y zero",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the bowl stands its height dimension tall",
        read: {
          type: "distance",
          from: { parts: null, align: { y: "min" } },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the bowl is its diameter dimension across",
        read: {
          type: "distance",
          from: { parts: null, align: { x: "min" } },
          to: { parts: null, align: { x: "max" } },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
      {
        name: "the rim's face looks up",
        read: { type: "angle", from: { site: "edge", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the bowl weighs its mass dimension",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
    ],
  },
  "container-vase": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeVase.part(
        {
          diameter: 0.155,
          height: 0.3,
          kg: 1.2,
        }), { seed: 1 }),
    promises: [
      {
        name: "the vase's bottom rests at Y zero",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the vase stands the height it was given",
        read: {
          type: "distance",
          from: { parts: null, align: { y: "min" } },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 0.3,
        within: 1e-9,
      },
      {
        name: "the vase is the diameter it was given across",
        read: {
          type: "distance",
          from: { parts: null, align: { x: "min" } },
          to: { parts: null, align: { x: "max" } },
          along: "x",
        },
        equals: 0.155,
        within: 1e-9,
      },
      {
        name: "the rim's face looks up",
        read: { type: "angle", from: { site: "edge", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "container-vase-of-another-height": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeVase.part(
        {
          diameter: 0.155,
          height: 0.25,
          kg: 1.2,
        }), { seed: 1 }),
    promises: [
      {
        name: "the vase stands the height it was given",
        read: {
          type: "distance",
          from: { parts: null, align: { y: "min" } },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 0.25,
        within: 1e-9,
      },
    ],
  },
  "container-vase-negative-diameter": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeVase.part(
        {
          diameter: -0.1,
          kg: 1.2,
        }), { seed: 1 }),
    faults: "Value outside Author-supplied vase rim diameter",
  },
  "container-molded-crate": {
    create: () => asPartCase("case", AutoMovieArchetypeMoldedCrate.part({ }), { seed: 1 }),
    promises: [
      {
        name: "the crate's bottom rests at Y zero",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the crate stands its height dimension tall",
        read: {
          type: "distance",
          from: { parts: null, align: { y: "min" } },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the inside lies on the floor's top",
        read: {
          type: "distance",
          from: { parts: ["floor"], align: { y: "max" } },
          to: { site: "inside" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "container-cup-fill-above-full": {
    create: () => AutoMovieArchetypeDrinkware.part({ ...CUP_INPUTS, fill: 1.5 }),
    faults: "Value outside a share of the capacity, from empty to full",
  },
  "container-cup-fill-below-empty": {
    create: () =>
      AutoMovieArchetypeDrinkware.part({ ...CUP_INPUTS, fill: -0.5 }),
    faults: "Value outside a share of the capacity, from empty to full",
  },
};
