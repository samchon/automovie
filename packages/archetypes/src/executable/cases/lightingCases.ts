import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTorch } from "../../models/props/equipment/AutoMovieArchetypeTorch";
import { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";
import { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { LIGHT_INPUTS } from "./internal/LIGHT_INPUTS";
import { TORCH_INPUTS } from "./internal/TORCH_INPUTS";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const { FOOT, INCH, POUND } = AutoMovieArchetypeUnits;

/** Dietz's lantern, with its handle extended as a museum measured it. */
const LANTERN: string =
  "Dietz #20 Junior, lanternnet.com and the Morehead State museum";

/** The sizes IKEA RINGSTA/SKAFTET gives a standing lamp, metres and kilograms. */
function standingLamp(
  overall: number,
  base: number,
  shade: number,
  shadeHeight: number,
  mass: number,
): readonly IArchetypePromise[] {
  return [
    {
      name: "the lamp stands as tall as IKEA gives",
      read: { type: "extent", along: "y" },
      equals: overall,
      within: 1e-9,
    },
    {
      name: "the base is as wide as IKEA gives",
      read: { type: "extent", parts: ["base"], along: "x" },
      equals: base,
      within: 1e-9,
    },
    {
      name: "the shade is as wide as IKEA gives",
      read: { type: "extent", parts: ["shade"], along: "x" },
      equals: shade,
      within: 1e-9,
    },
    {
      name: "the shade is as tall as IKEA gives",
      read: { type: "extent", parts: ["shade"], along: "y" },
      equals: shadeHeight,
      within: 1e-9,
    },
    {
      name: "the lamp weighs as much as IKEA gives",
      read: { type: "mass" },
      equals: mass,
      within: 1e-9,
    },
  ];
}

/** A lamp no kind names, in its author's sizes but for its shade's mass. */
const BEDSIDE = {
  form: { name: "bedside lamp" },
  overall: 0.32,
  stem: 0.24,
  base: 0.12,
  height: 0.13,
  shade: 0.16,
  wall: 0.001,
  plate: 0.012,
  post: 0.01,
  mass: 0.7,
} as const;

/** The facts that make each light and torch right beyond what every model keeps. */
export const lightingCases: Readonly<Record<string, IArchetypeCase>> = {
  "lighting-table-lamp": {
    create: () =>
      AutoMovieArchetypeLight.create(
        {
          location: {
            file: "src/executable/cases/lightingCases.ts",
            line: 59,
            column: 7,
          },
          ...LIGHT_INPUTS.tableLamp,
        },
        0,
      ),
    promises: standingLamp(0.41, 0.15, 0.19, 0.15, 0.62 + 0.19),
  },
  "lighting-floor-lamp": {
    create: () =>
      AutoMovieArchetypeLight.create(
        {
          location: {
            file: "src/executable/cases/lightingCases.ts",
            line: 74,
            column: 7,
          },
          ...LIGHT_INPUTS.floorLamp,
        },
        0,
      ),
    promises: standingLamp(1.53, 0.29, 0.42, 0.31, 3.06 + 0.49),
  },
  "lighting-lamp-of-its-own-form": {
    create: () =>
      AutoMovieArchetypeStandingLamp.create({
        location: {
          file: "src/executable/cases/lightingCases.ts",
          line: 90,
          column: 7,
        },
        ...BEDSIDE,
        shadeMass: 0.12,
      }),
    promises: [
      {
        name: "the lamp stands as tall as its author says",
        read: { type: "extent", along: "y" },
        equals: BEDSIDE.overall,
        within: 1e-9,
      },
      {
        name: "the lamp weighs what its author says",
        read: { type: "mass" },
        equals: BEDSIDE.mass,
        within: 1e-9,
      },
    ],
  },
  "lighting-lamp-of-its-own-form-without-a-size-faulty": {
    create: () =>
      AutoMovieArchetypeStandingLamp.create({
        location: {
          file: "src/executable/cases/lightingCases.ts",
          line: 114,
          column: 7,
        },
        ...BEDSIDE,
      }),
    faults: "The lamp has a shadeMass.",
  },
  "lighting-pendant": {
    create: () =>
      AutoMovieArchetypeLight.create(
        {
          location: {
            file: "src/executable/cases/lightingCases.ts",
            line: 89,
            column: 7,
          },
          ...LIGHT_INPUTS.pendant,
        },
        0,
      ),
    promises: [
      {
        name: "the shade hangs 4 ft 22 in under the hook (IKEA SKURUP)",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: -(4 * FOOT + 22 * INCH),
        within: 1e-9,
      },
      {
        name: "the shade is 15 in across (IKEA SKURUP)",
        read: { type: "extent", parts: ["shade"], along: "x" },
        equals: 15 * INCH,
        within: 1e-9,
      },
    ],
  },
  "lighting-lantern": {
    create: () =>
      AutoMovieArchetypeLight.create(
        {
          location: {
            file: "src/executable/cases/lightingCases.ts",
            line: 122,
            column: 7,
          },
          ...LIGHT_INPUTS.lantern,
        },
        0,
      ),
    promises: [
      {
        name: `the cap tops 12 in (${LANTERN})`,
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["cap"], align: { y: "max" } },
          along: "y",
        },
        equals: 12 * INCH,
        within: 1e-9,
      },
      {
        name: `the raised bail tops 16 in (${LANTERN})`,
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 16 * INCH,
        within: 1e-9,
      },
      {
        name: `the fount is 5 1/4 in across (${LANTERN})`,
        read: { type: "extent", parts: ["fount"], along: "x" },
        equals: (5 + 1 / 4) * INCH,
        within: 1e-9,
      },
      {
        name: `the globe is 5 1/2 in tall (${LANTERN})`,
        read: { type: "extent", parts: ["globe"], along: "y" },
        equals: (5 + 1 / 2) * INCH,
        within: 1e-9,
      },
      {
        name: `the globe is 2 13/16 in across (${LANTERN})`,
        read: { type: "extent", parts: ["globe"], along: "x" },
        equals: (2 + 13 / 16) * INCH,
        within: 1e-9,
      },
      {
        name: `the lantern weighs 2 lb (${LANTERN})`,
        read: { type: "mass" },
        equals: 2 * POUND,
        within: 1e-9,
      },
    ],
  },
  "lighting-lantern-lifted": {
    // A larger lantern in its author's own sizes, its globe raised to light it.
    create: () =>
      AutoMovieArchetypeLight.create(
        {
          location: {
            file: "src/executable/cases/lightingCases.ts",
            line: 188,
            column: 7,
          },
          kind: "lantern",
          size: "specimen",
          overall: 0.36,
          bail: 0.5,
          base: 0.17,
          height: 0.18,
          shade: 0.1,
          crown: 0.07,
          wall: 0.003,
          fount: 0.09,
          wire: 0.004,
          mass: 1.4,
          tube: 0.016,
          lift: 0.03,
        },
        0,
      ),
    state: travelEndState("lift"),
    promises: [
      travelPromise("lift"),
      {
        name: "the globe stands off the burner by its lift",
        read: {
          type: "distance",
          from: { parts: ["fount"], align: { y: "max" } },
          to: { parts: ["globe"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.03,
        within: 1e-9,
      },
      {
        name: "the raised globe carries its cap",
        read: {
          type: "distance",
          from: { parts: ["globe"], align: { y: "max" } },
          to: { parts: ["cap"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the raised cap passes under the bail",
        read: {
          type: "distance",
          from: { parts: ["cap"], align: { y: "max" } },
          to: { parts: ["bail"], align: { y: "min" } },
          along: "y",
        },
        least: 0,
      },
    ],
  },
  "lighting-torch-two-cell": {
    create: () =>
      AutoMovieArchetypeTorch.create({
        location: {
          file: "src/executable/cases/lightingCases.ts",
          line: 185,
          column: 7,
        },
        ...TORCH_INPUTS,
        model: "twoCellD",
      }),
    promises: [
      {
        name: "the Maglite 2-Cell D LED is 254 mm long",
        read: { type: "extent", along: "y" },
        equals: 0.254,
        within: 1e-9,
      },
      {
        name: "the Maglite 2-Cell D LED weighs 674 g",
        read: { type: "mass" },
        equals: 0.674,
        within: 1e-9,
      },
      {
        name: "its head is 57 mm across",
        read: { type: "extent", parts: ["head"], along: "x" },
        equals: 0.057,
        within: 1e-9,
      },
    ],
  },
  "lighting-torch-three-cell": {
    create: () =>
      AutoMovieArchetypeTorch.create({
        location: {
          file: "src/executable/cases/lightingCases.ts",
          line: 217,
          column: 7,
        },
        ...TORCH_INPUTS,
        model: "threeCellD",
      }),
    promises: [
      {
        name: "the Maglite 3-Cell D LED is 313 mm long",
        read: { type: "extent", along: "y" },
        equals: 0.313,
        within: 1e-9,
      },
      {
        name: "the Maglite 3-Cell D LED weighs 856 g",
        read: { type: "mass" },
        equals: 0.856,
        within: 1e-9,
      },
      {
        name: "its head is 57 mm across",
        read: { type: "extent", parts: ["head"], along: "x" },
        equals: 0.057,
        within: 1e-9,
      },
    ],
  },
};
