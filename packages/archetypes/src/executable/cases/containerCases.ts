import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { CUP_INPUTS } from "./internal/CUP_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";
import { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";
import { AutoMovieArchetypeBowl } from "../../models/props/container/AutoMovieArchetypeBowl";
import { AutoMovieArchetypeVase } from "../../models/props/container/AutoMovieArchetypeVase";
import { AutoMovieArchetypeMoldedCrate } from "../../models/props/container/AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";
import { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypePourVessel } from "../../models/props/container/AutoMovieArchetypePourVessel";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { HANDLE_CLEARANCE } from "./HANDLE_CLEARANCE";

/** The eight ribs of an umbrella. */
const UMBRELLA_RIBS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];

/**
 * The opened ribs' span along an axis: the canopy's width, the runner's
 * diameter (the ribs hang from its rim) and the corner of each rib's end leaning
 * out by the rib's thickness times the cosine of its 75 degrees.
 */
function umbrellaSpan(axis: "x" | "z"): IArchetypePromise.Bound {
  const thin: "x" | "z" = axis === "x" ? "z" : "x";
  return {
    read: { type: "dimension", id: "canopy" },
    plus: {
      read: { type: "extent", parts: ["runner"], along: axis },
      plus: {
        // Rib 0 heads along Z and rib 2 a quarter turn on, along X.
        read: {
          type: "extent",
          parts: [axis === "x" ? "rib-2" : "rib-0"],
          along: thin,
        },
        times: Math.cos((75 * Math.PI) / 180),
      },
    },
  };
}

/** The facts that make each container right beyond what every model keeps. */
export const containerCases: Readonly<Record<string, IArchetypeCase>> = {
  "container-box-over-lifting-limit": {
    create: () => AutoMovieArchetypeBox.create({ location: { file: "src/executable/cases/containerCases.ts", line: 51, column: 19 },  width: 0.43, height: 0.33, depth: 0.36, mass: 0.6, load: 25.5, rating: AutoMovieArchetypeBox.LOAD }, 3),
    refused: "The contents stay within the carton's rating.",
  },
  "container-box-two-hand-grips": {
    create: () => AutoMovieArchetypeBox.create({ location: { file: "src/executable/cases/containerCases.ts", line: 55, column: 19 },  width: 0.43, height: 0.33, depth: 0.36, mass: 0.6, load: 10 }, 3),
    promises: [
      {
        name: "the box stands on the floor",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["box"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the stacking site lies on the box's top",
        read: {
          type: "distance",
          from: { parts: ["box"], align: { y: "max" } },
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
          from: { site: "right" },
          to: { site: "left" },
          along: "x",
        },
        equals: { read: { type: "extent", along: "x", parts: ["box"] } },
        within: 1e-9,
      },
      {
        name: "the front surface is as wide as the box",
        read: { type: "size", site: "front", of: "width" },
        equals: { read: { type: "extent", along: "x", parts: ["box"] } },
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
      AutoMovieArchetypeTray.create(
        {
          location: { file: "src/executable/cases/containerCases.ts", line: 109, column: 7 },
          kind: "tray",
          model: "smula",
          ...TABLETOP_INPUTS.tray,
        },
        4,
      ),
    promises: [
      {
        name: "the tray is IKEA's 520 mm wide (SMULA)",
        read: { type: "extent", along: "x" },
        equals: 0.52,
        within: 1e-9,
      },
      {
        name: "the tray is 350 mm deep",
        read: { type: "extent", along: "z" },
        equals: 0.35,
        within: 1e-9,
      },
      {
        name: "the tray is 30 mm tall",
        read: { type: "extent", along: "y" },
        equals: 0.03,
        within: 1e-9,
      },
    ],
  },
  "container-basket-handle": {
    create: () =>
      AutoMovieArchetypeTray.create(
        {
          location: { file: "src/executable/cases/containerCases.ts", line: 141, column: 7 },
          kind: "basket",
          model: "risatorp42",
          ...TABLETOP_INPUTS.basket,
        },
        2,
      ),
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
          to: { site: "handle" },
          along: "y",
        },
        least: {
          read: { type: "size", site: "handle", of: "aperture" },
          times: 0.5,
          plus: HANDLE_CLEARANCE,
        },
      },
      {
        name: "the handle is midway between the front and back walls",
        read: {
          type: "distance",
          from: { parts: null, align: { z: "center" } },
          to: { site: "handle" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "container-umbrella-ribs-open": {
    create: () =>
      AutoMovieArchetypeUmbrella.create(
        {
          location: {
            file: "src/executable/cases/containerCases.ts",
            line: 204,
            column: 7,
          },
          open: false,
          model: "classic",
          ...ACCESSORY_INPUTS.umbrella,
        },
        2,
      ),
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
        name: "opened, the ribs span the canopy's width plus the runner's diameter side to side, with the rib's corner leaning out",
        read: {
          type: "extent",
          parts: UMBRELLA_RIBS.map((k: number): string => `rib-${k}`),
          along: "x",
        },
        equals: umbrellaSpan("x"),
        within: 1e-6,
      },
      {
        name: "opened, the ribs span the canopy's width plus the runner's diameter front to back, with the rib's corner leaning out",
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
      AutoMovieArchetypeUmbrella.create(
        {
          location: {
            file: "src/executable/cases/containerCases.ts",
            line: 280,
            column: 7,
          },
          open: false,
          model: "exec",
          ...ACCESSORY_INPUTS.umbrella,
        },
        2,
      ),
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
    create: () => AutoMovieArchetypeBox.create({ location: { file: "src/executable/cases/containerCases.ts", line: 305, column: 19 },  width: 0.43, height: 0.33, depth: 0.36, mass: 0.6, load: -1 }, 3),
    refused: "Value outside A carton holds nothing or something.",
  },
  "container-cup": {
    create: () =>
      AutoMovieArchetypePourVessel.create(
        {
          location: {
            file: "src/executable/cases/containerCases.ts",
            line: 329,
            column: 7,
          },
          kind: "cup",
          height: 0.055,
          diameter: 0.082,
        },
        1,
      ),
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
      AutoMovieArchetypePourVessel.create(
        {
          location: {
            file: "src/executable/cases/containerCases.ts",
            line: 356,
            column: 7,
          },
          kind: "pitcher",
          height: 0.17,
          diameter: 0.11,
        },
        1,
      ),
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
      AutoMovieArchetypePourVessel.create({
        location: { file: "src/executable/cases/containerCases.ts", line: 408, column: 7 },
        kind: "pitcher",
        sizes: "specimen",
        height: 0.3,
        diameter: 0.18,
        mass: 2.1,
        build: { base: 0.7, loop: 0.1, spout: { reach: 0.5, shoulder: 0.4 } },
      }),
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
        read: { type: "size", site: "handle", of: "length" },
        equals: 0.1,
      },
    ],
  },
  "container-pitcher-model": {
    create: () =>
      AutoMovieArchetypePourVessel.create({
        location: { file: "src/executable/cases/containerCases.ts", line: 459, column: 7 },
        kind: "pitcher",
        model: "alcoa",
      }),
    promises: [
      {
        name: "a named jug has its maker's height",
        read: { type: "extent", along: "y" },
        equals: 0.21,
      },
      {
        name: "and that maker's mass",
        read: { type: "mass" },
        equals: 0.9,
      },
    ],
  },
  "container-pitcher-of-two-makers": {
    create: () =>
      AutoMovieArchetypePourVessel.create(
        {
          location: { file: "src/executable/cases/containerCases.ts", line: 480, column: 7 },
          kind: "pitcher",
          height: 0.17,
          mass: 0.9,
        },
        1,
      ),
    refused: true,
  },
  "container-cup-loop-on-the-table": {
    create: () =>
      AutoMovieArchetypePourVessel.create({
        location: { file: "src/executable/cases/containerCases.ts", line: 448, column: 7 },
        kind: "cup",
        sizes: "specimen",
        height: 0.04,
        diameter: 0.09,
        mass: 0.12,
      }),
    refused: true,
  },
  "container-bowl": {
    create: () =>
      AutoMovieArchetypeBowl.create(
        {
          location: {
            file: "src/executable/cases/containerCases.ts",
            line: 382,
            column: 7,
          },
        },
        1,
      ),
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
        read: { type: "angle", from: { site: "rim", axis: "y" }, to: "y" },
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
      AutoMovieArchetypeVase.create(
        {
          location: {
            file: "src/executable/cases/containerCases.ts",
            line: 433,
            column: 7,
          },
          diameter: 0.155,
          height: 0.3,
          mass: 1.2,
        },
        1,
      ),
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
        read: { type: "angle", from: { site: "rim", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "container-vase-height-outside-band": {
    create: () =>
      AutoMovieArchetypeVase.create(
        {
          location: {
            file: "src/executable/cases/containerCases.ts",
            line: 477,
            column: 7,
          },
          diameter: 0.155,
          height: 0.25,
          mass: 1.2,
        },
        1,
      ),
    refused: "Value outside IKEA BERÄKNA vase, 30 cm high",
  },
  "container-vase-negative-diameter": {
    create: () =>
      AutoMovieArchetypeVase.create(
        {
          location: {
            file: "src/executable/cases/containerCases.ts",
            line: 481,
            column: 7,
          },
          diameter: -0.1,
          mass: 1.2,
        },
        1,
      ),
    refused: "Value outside Author-supplied vase rim diameter",
  },
  "container-molded-crate": {
    create: () => AutoMovieArchetypeMoldedCrate.create({ location: { file: "src/executable/cases/containerCases.ts", line: 466, column: 19 } }, 1),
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
    create: () => AutoMovieArchetypeDrinkware.create({ location: { file: "src/executable/cases/containerCases.ts", line: 505, column: 19 },  ...CUP_INPUTS, fill: 1.5 }),
    refused: "Value outside a share of the capacity, from empty to full",
  },
  "container-cup-fill-below-empty": {
    create: () =>
      AutoMovieArchetypeDrinkware.create({ location: { file: "src/executable/cases/containerCases.ts", line: 510, column: 7 },  ...CUP_INPUTS, fill: -0.5 }),
    refused: "Value outside a share of the capacity, from empty to full",
  },
};
