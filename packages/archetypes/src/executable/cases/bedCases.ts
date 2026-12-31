import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import * as furniture from "../../internal/models/furniture";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { AutoMovieArchetypeBunkBed } from "../../templates/furniture/AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeCrib } from "../../templates/furniture/AutoMovieArchetypeCrib";
import { AutoMovieArchetypeGurney } from "../../templates/furniture/AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHospitalBed } from "../../templates/furniture/AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypePlatformBed } from "../../templates/furniture/AutoMovieArchetypePlatformBed";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { liesOn } from "./internal/liesOn";
import { siteOnTop } from "./internal/siteOnTop";
import { siteSpans } from "./internal/siteSpans";
import { asPartCase } from "./internal/asPartCase";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/** Read a published fixed size or lower bound from a model's `BANDS`. */
const bandValue = (
  size: IAutoMovieModelBand | IAutoMovieModelValue,
): number => ("value" in size ? size.value : size.minimum);

/** Each caster rolls on the floor: its axle stands its radius above it. */
const castersOnFloor = (diameter: number): IArchetypePromise[] =>
  [1, 2, 3, 4].map((k) => ({
    name: `the axle of caster ${k} stands its radius above the floor`,
    read: {
      type: "distance",
      from: { at: { y: 0 } },
      to: { site: `caster${k}Roll` },
      along: "y",
    },
    equals: diameter / 2,
    within: 1e-9,
  }));

/** The three stages of each column still reach into one another. */
const COLUMNS: readonly IArchetypePromise[] = ["head", "foot"].flatMap((at) =>
  (
    [
      ["inner", "middle"],
      ["middle", "outer"],
    ] as const
  ).map(([upper, lower]) => ({
    name: `the ${upper} stage of the ${at} column stands at least 2 cm in the ${lower} one`,
    read: {
      type: "distance",
      from: { parts: [`column-${upper}-${at}`], align: { y: "min" } },
      to: { parts: [`column-${lower}-${at}`], align: { y: "max" } },
      along: "y",
    },
    least: 0.02,
  })),
);

/** A height over the floor. */
const stands = (
  name: string,
  to: { site: string } | { parts: string[]; align: { y: "min" | "max" } },
  height: number,
): IArchetypePromise => ({
  name,
  read: { type: "distance", from: { at: { y: 0 } }, to, along: "y" },
  equals: height,
  within: 1e-9,
});

const mattressOnSupport = (support: string, mattress: string): IArchetypePromise =>
  liesOn(mattress, support);

const surfaceOnMattress: typeof siteOnTop = siteOnTop;
const surfaceAsMattress: typeof siteSpans = siteSpans;

/** The crib's slat rows: each slat stands between the lower rail and the top rail. */
function slatRow(row: string, lower: string, upper: string): IArchetypePromise[] {
  return [
    {
      name: `a ${row} slat starts at its lower rail's top`,
      each: `slat-${row}-`,
      read: {
        type: "distance",
        from: { parts: [lower], align: { y: "max" } },
        to: { parts: ["$"], align: { y: "min" } },
        along: "y",
      },
      equals: 0,
      within: 1e-9,
    },
    {
      name: `a ${row} slat ends at the top rail's underside`,
      each: `slat-${row}-`,
      read: {
        type: "distance",
        from: { parts: ["$"], align: { y: "max" } },
        to: { parts: [upper], align: { y: "min" } },
        along: "y",
      },
      equals: 0,
      within: 1e-9,
    },
    {
      name: `no clear gap between ${row} slats exceeds 2 3/8 in (16 CFR 1508.4)`,
      each: `slat-${row}-`,
      read: { type: "gap", from: ["$"], to: ["$next"] },
      most: (2 + 3 / 8) * INCH,
    },
  ];
}

/** A stretcher at any litter height: casters, deck at the litter height, mattress on it. */
const GURNEY: readonly IArchetypePromise[] = [
  ...castersOnFloor(0.2),
  ...COLUMNS,
  {
    name: "the litter's deck stands the litter height over the floor",
    read: {
      type: "distance",
      from: { at: { y: 0 } },
      to: { parts: ["base"], align: { y: "max" } },
      along: "y",
    },
    equals: { read: { type: "dimension", id: "litter" } },
    within: 1e-9,
  },
  mattressOnSupport("base", "mattress"),
  surfaceOnMattress("top", "mattress"),
  ...surfaceAsMattress("top", "mattress"),
  {
    name: "the mattress is as thick as the bed states",
    read: { type: "extent", parts: ["mattress"], along: "y" },
    equals: { read: { type: "dimension", id: "thickness" } },
    within: 1e-9,
  },
  {
    name: "the sides stand at the edges of the surface",
    read: {
      type: "distance",
      from: { site: "rightSide" },
      to: { site: "leftSide" },
      along: "x",
    },
    equals: { read: { type: "size", site: "top", of: "width" } },
    within: 1e-9,
  },
];

/** The two crib sides and ends within the interior limits of 16 CFR 1508. */
function crib(
  width: number,
  length: number,
): Readonly<Record<string, IArchetypeCase>> {
  const name: string = `bed-crib-${width}x${length}`;
  return {
    [name]: {
      create: () =>
        asPartCase("case", AutoMovieArchetypeCrib.part(
          { ...FURNITURE_INPUTS.bed.crib, width: width * INCH, length: length * INCH }), { seed: 2 }),
      promises: [
        ...slatRow("side-a", "base-side-a", "rail-left"),
        ...slatRow("side-b", "base-side-b", "rail-right"),
        ...slatRow("end-a", "base-end-a", "rail-end-a"),
        ...slatRow("end-b", "base-end-b", "rail-end-b"),
        {
          name: "the first side slat stands within 2 3/8 in of its post (16 CFR 1508.4)",
          read: { type: "gap", from: ["post-3"], to: ["slat-side-a-1"] },
          most: (2 + 3 / 8) * INCH,
        },
        {
          name: "the first end slat stands within 2 3/8 in of its post (16 CFR 1508.4)",
          read: { type: "gap", from: ["post-2"], to: ["slat-end-a-1"] },
          most: (2 + 3 / 8) * INCH,
        },
        {
          name: "the mattress support lies 26 in under the rails in its lowest setting (16 CFR 1508.3)",
          read: {
            type: "distance",
            from: { parts: ["support"], align: { y: "max" } },
            to: { parts: ["rail-left"], align: { y: "max" } },
            along: "y",
          },
          equals: 26 * INCH,
          within: 1e-9,
        },
        {
          name: "the side rail tops 35 in (ASTM F1169 via 16 CFR 1219)",
          read: {
            type: "distance",
            from: { at: { y: 0 } },
            to: { parts: ["rail-left"], align: { y: "max" } },
            along: "y",
          },
          equals: 35 * INCH,
          within: 1e-9,
        },
      ],
    },
  };
}

/** The facts that make each bed right beyond what every model keeps. */
export const bedCases: Readonly<Record<string, IArchetypeCase>> = {
  ...crib(28, 52 + 3 / 8),
  ...crib(27.375, 51.75),
  ...crib(28.625, 53),
  "bed-platform-single": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePlatformBed.part(
        { kind: "single", ...FURNITURE_INPUTS.bed.single }), { seed: 1 }),
    promises: [
      siteOnTop("top", "mattress"),
      ...siteSpans("top", "mattress"),
      {
        name: "the single platform bed's base stands on the floor",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["base"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "bed-bunk": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeBunkBed.part(
        { ...FURNITURE_INPUTS.bed.bunk, thickness: 0.15 }), { seed: 4 }),
    promises: [
      {
        name: "a post stands on the floor",
        each: "post-",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["$"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      mattressOnSupport("base-lower", "mattress-lower"),
      mattressOnSupport("base-upper", "mattress-upper"),
      surfaceOnMattress("top", "mattress-lower"),
      surfaceOnMattress("upperTop", "mattress-upper"),
      {
        name: "the upper mattress stands 0.91 m over the lower (IKEA MYDAL)",
        read: {
          type: "distance",
          from: { site: "top" },
          to: { site: "upperTop" },
          along: "y",
        },
        equals: bandValue(AutoMovieArchetypeBunkBed.BANDS.gap!),
        within: 1e-9,
      },
      {
        name: "a guardrail tops 5 in over the thickest 19 cm mattress (16 CFR 1513.3)",
        each: "guard-",
        read: {
          type: "distance",
          from: { parts: ["base-upper"], align: { y: "max" } },
          to: { parts: ["$"], align: { y: "max" } },
          along: "y",
        },
        least: 0.19 + 5 * INCH,
      },
      {
        name: "the climbing side stops no more than 15 in short of the foot end (16 CFR 1513.3)",
        read: {
          type: "distance",
          from: { parts: ["guard-right"], align: { z: "max" } },
          to: { parts: ["guard-left"], align: { z: "max" } },
          along: "z",
        },
        most: 15 * INCH,
        least: 0,
      },
      {
        name: "the head ends of both guardrails agree",
        read: {
          type: "distance",
          from: { parts: ["guard-left"], align: { z: "min" } },
          to: { parts: ["guard-right"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      stands("the ladder's stile stands on the floor", { parts: ["ladder"], align: { y: "min" } }, 0),
      {
        name: "no step of the ladder is longer than 0.3 m",
        each: "rung-",
        read: {
          type: "distance",
          from: { parts: ["$"], align: { y: "max" } },
          to: { parts: ["$next"], align: { y: "max" } },
          along: "y",
        },
        most: 0.3,
        least: 0.2,
      },
      {
        name: "a rung reaches from the stile to the foot's post",
        each: "rung-",
        read: {
          type: "distance",
          from: { parts: ["$"], align: { z: "max" } },
          to: { parts: ["post-1"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the ladder stands clear of the upper bed's frame",
        read: {
          type: "distance",
          from: { parts: ["base-upper"], align: { x: "max" } },
          to: { parts: ["rung-0"], align: { x: "min" } },
          along: "x",
        },
        least: 0.004,
      },
    ],
  },
  "bed-bunk-specimen": {
    create: () =>
      furniture.AutoMovieArchetypeBunkBed.create({
        sizes: "specimen",
        width: 0.8,
        length: 1.9,
        overallLength: 2,
        overallWidth: 0.88,
        height: 1.7,
        gap: 1,
        clearance: 0.3,
        thickness: 0.12,
        mass: 60,
        build: { post: 0.06, guardMattress: 0.14, rung: 0.034, rungSpacing: 0.25 },
      }),
    promises: [
      stands("the lower support stands at the author's clearance", { parts: ["base-lower"], align: { y: "max" } }, 0.3),
      stands("the upper support stands the author's gap above it", { parts: ["base-upper"], align: { y: "max" } }, 1.3),
      {
        name: "the guard tops 0.13 m over the author's thickest mattress",
        each: "guard-",
        read: {
          type: "distance",
          from: { parts: ["base-upper"], align: { y: "max" } },
          to: { parts: ["$"], align: { y: "max" } },
          along: "y",
        },
        least: 0.14 + 0.13 - 1e-3,
        most: 0.14 + 0.13 + 1e-9,
      },
      {
        name: "no step of the ladder is longer than the author's 0.25 m",
        each: "rung-",
        read: {
          type: "distance",
          from: { parts: ["$"], align: { y: "max" } },
          to: { parts: ["$next"], align: { y: "max" } },
          along: "y",
        },
        most: 0.25,
      },
    ],
  },
  "bed-crib-specimen": {
    create: () =>
      furniture.AutoMovieArchetypeCrib.create({
        sizes: "specimen",
        width: 0.6,
        length: 1.2,
        height: 0.95,
        rail: 0.65,
        thickness: 0.1,
        mass: 18,
        build: { slat: 0.016, slatGap: 0.05 },
      }),
    promises: [
      stands("the support lies the author's rail below the top", { parts: ["support"], align: { y: "max" } }, 0.3),
      {
        name: "no clear gap between slats exceeds the author's 5 cm",
        each: "slat-side-a-",
        read: { type: "gap", from: ["$"], to: ["$next"] },
        most: 0.05,
      },
    ],
  },
  "bed-mattress-specimen": {
    create: () =>
      furniture.AutoMovieArchetypeMattress.create({
        sizes: "specimen",
        width: 1.6,
        length: 2,
        thickness: 0.3,
        mass: 35,
      }),
    promises: [
      stands("the surface lies the author's thickness up", { site: "top" }, 0.3),
      {
        name: "the mattress is as wide as the author's",
        read: { type: "extent", parts: ["mattress"], along: "x" },
        equals: 1.6,
        within: 1e-9,
      },
    ],
  },
  "bed-mattress-foot-lifted": {
    create: () =>
      furniture.AutoMovieArchetypeMattress.create({
        sizes: "specimen",
        width: 0.9,
        length: 1.9,
        thickness: 0.18,
        mass: 14,
        footLift: 0.125,
      }),
    state: { footLift: 1 },
    promises: [
      stands("the rest of the mattress stays on the floor", { parts: ["mattress"], align: { y: "min" } }, 0),
      ...["frontLeftGrip", "frontRightGrip"].map((site): IArchetypePromise => ({
        name: `${site} comes up with the foot edge`,
        read: { type: "distance", from: { at: { y: 0 } }, to: { site }, along: "y" },
        least: 0.09,
        most: 0.125,
      })),
    ],
  },
  "bed-mattress-specimen-of-a-catalogue-size": {
    create: () =>
      furniture.AutoMovieArchetypeMattress.create({
        sizes: "specimen",
        size: "double",
        width: 1.6,
        length: 2,
        thickness: 0.3,
        mass: 35,
      }),
    faults: "Unknown option on size",
  },
  "bed-gurney-lifted": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeGurney.part(
        { ...FURNITURE_INPUTS.bed.gurney, litter: 0.527 }), { seed: 5 }),
    state: { lift: 0.864 - 0.527 },
    promises: [
      ...castersOnFloor(0.2),
      ...COLUMNS,
      stands("the raised litter stands at the sheet's 0.864 m", { parts: ["base"], align: { y: "max" } }, 0.864),
      siteOnTop("top", "mattress"),
    ],
  },
  "bed-gurney-lifted-too-far": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeGurney.part(
        { ...FURNITURE_INPUTS.bed.gurney, litter: 0.6 }), { seed: 5 }),
    state: { lift: 0.3 },
    faults: true,
  },
  "bed-gurney-specimen": {
    create: () =>
      furniture.AutoMovieArchetypeGurney.create({
        sizes: "specimen",
        width: 0.6,
        length: 1.9,
        overallLength: 2,
        overallWidth: 0.64,
        litter: 0.7,
        thickness: 0.08,
        mass: 60,
        build: {
          lowest: 0.6,
          highest: 0.9,
          caster: 0.15,
          siderail: { rise: 0.3, thickness: 0.03 },
        },
      }),
    promises: [
      ...castersOnFloor(0.15),
      ...COLUMNS,
      stands("the litter stands at the author's height", { parts: ["base"], align: { y: "max" } }, 0.7),
      stands("the left rail tops the author's rise over the mattress", { site: "leftRailGrip" }, 0.7 + 0.08 + 0.3),
    ],
  },
  "bed-gurney": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeGurney.part(
        { ...FURNITURE_INPUTS.bed.gurney, litter: 0.6 }), { seed: 5 }),
    promises: GURNEY,
  },
  "bed-gurney-raised": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeGurney.part(
        { ...FURNITURE_INPUTS.bed.gurney, litter: 0.8 }), { seed: 5 }),
    promises: GURNEY,
  },
  "bed-platform-double": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePlatformBed.part(
        { kind: "double", ...FURNITURE_INPUTS.bed.double, height: 0.5, thickness: 0.2 }), { seed: 6 }),
    promises: [
      mattressOnSupport("base", "mattress"),
      surfaceOnMattress("top", "mattress"),
      ...surfaceAsMattress("top", "mattress"),
      {
        name: "the base stands on the floor",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["base"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the surface stands at the bed's height",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the headboard stands against the head end of the base",
        read: {
          type: "distance",
          from: { parts: ["base"], align: { z: "min" } },
          to: { parts: ["headboard"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the headboard rises at least to the mattress's top; how far above it is authored",
        read: {
          type: "distance",
          from: { parts: ["mattress"], align: { y: "max" } },
          to: { parts: ["headboard"], align: { y: "max" } },
          along: "y",
        },
        least: 0,
      },
    ],
  },
  "bed-platform-specimen": {
    create: () =>
      furniture.AutoMovieArchetypePlatformBed.create({
        kind: "double",
        sizes: "specimen",
        width: 1.8,
        length: 2,
        height: 0.45,
        thickness: 0.22,
        footHeight: 0.1,
        mass: 80,
        build: { headboardRise: 0.6, footRadius: 0.025 },
      }),
    promises: [
      stands("the surface stands at the author's height", { site: "top" }, 0.45),
      stands("the headboard tops the author's rise above it", { parts: ["headboard"], align: { y: "max" } }, 1.05),
      stands("a side board hangs the author's foot height over the floor", { parts: ["side-board-left"], align: { y: "min" } }, 0.1),
      {
        name: "the mattress is as wide as the author's",
        read: { type: "extent", parts: ["mattress"], along: "x" },
        equals: 1.8,
        within: 1e-9,
      },
    ],
  },
  "bed-hospital-sat-up": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHospitalBed.part(
        { ...FURNITURE_INPUTS.bed.hospital, litter: 0.5 }), { seed: 3 }),
    state: { backrestTurn: 60 },
    promises: [
      {
        name: "the head section's far edge rises by its length at 60 degrees (GoBed II)",
        read: {
          type: "distance",
          from: { site: "top" },
          to: { parts: ["mattressBack"], align: { y: "max" } },
          along: "y",
        },
        equals:
          AutoMovieArchetypeHospitalBed.BUILD.backrest *
          bandValue(AutoMovieArchetypeHospitalBed.BANDS.length!) *
          AutoMovieGeometryMath.sin((AutoMovieArchetypeHospitalBed.BUILD.backrestTurn * Math.PI) / 180),
        within: 1e-9,
      },
      siteOnTop("top", "mattress"),
    ],
  },
  "bed-hospital-turned-too-far": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHospitalBed.part(
        { ...FURNITURE_INPUTS.bed.hospital, litter: 0.5 }), { seed: 3 }),
    state: { backrestTurn: 61 },
    faults: true,
  },
  "bed-single-low": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePlatformBed.part(
        { kind: "single", ...FURNITURE_INPUTS.bed.single, height: 0.35 }), { seed: 6 }),
    promises: [
      mattressOnSupport("base", "mattress"),
      surfaceOnMattress("top", "mattress"),
      {
        name: "the mattress's top stands as low as its author says",
        read: { type: "distance", from: { at: {} }, to: { site: "top" }, along: "y" },
        equals: 0.35,
      },
    ],
  },
  "bed-hospital-lowered-rails-down": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHospitalBed.part(
        { ...FURNITURE_INPUTS.bed.hospital, litter: 0.737 }), { seed: 3 }),
    state: { lift: 0.368 - 0.737, leftRailDrop: 0.22, rightRailDrop: 0.22 },
    promises: [
      ...castersOnFloor(0.152),
      ...COLUMNS,
      stands("the lowered litter stands at the sheet's 0.368 m", { parts: ["base"], align: { y: "max" } }, 0.368),
      ...(["left", "right"] as const).flatMap((side): IArchetypePromise[] => [
        {
          name: `the dropped ${side} rail is level with the mattress`,
          read: {
            type: "distance",
            from: { site: "top" },
            to: { site: `${side}RailGrip` },
            along: "y",
          },
          equals: 0,
          within: 1e-9,
        },
        {
          name: `the dropped ${side} rail stays over the floor`,
          read: {
            type: "distance",
            from: { at: { y: 0 } },
            to: { parts: [`rail-${side}`], align: { y: "min" } },
            along: "y",
          },
          least: 0.12,
        },
      ]),
    ],
  },
  "bed-hospital-specimen": {
    create: () =>
      furniture.AutoMovieArchetypeHospitalBed.create({
        sizes: "specimen",
        width: 0.85,
        length: 2,
        overallLength: 2.2,
        overallWidth: 0.95,
        litter: 0.45,
        thickness: 0.12,
        rail: 0.25,
        mass: 140,
        build: {
          lowest: 0.4,
          highest: 0.8,
          caster: 0.126,
          casterSpread: 0.3,
          backrest: 0.45,
          backrestTurn: 70,
        },
      }),
    state: { backrestTurn: 70 },
    promises: [
      ...castersOnFloor(0.126),
      ...COLUMNS,
      stands("the patient surface stands at the author's height", { site: "top" }, 0.57),
      stands("the left rail tops the author's rise over it", { site: "leftRailGrip" }, 0.82),
      {
        name: "the head section's far edge rises by its length at the author's 70 degrees",
        read: {
          type: "distance",
          from: { site: "top" },
          to: { parts: ["mattressBack"], align: { y: "max" } },
          along: "y",
        },
        equals: 0.45 * 2 * AutoMovieGeometryMath.sin((70 * Math.PI) / 180),
        within: 1e-9,
      },
    ],
  },
  "bed-hospital-below-its-lift": {
    create: () =>
      furniture.AutoMovieArchetypeHospitalBed.create({
        ...FURNITURE_INPUTS.bed.hospital,
        width: 0.91,
        length: 2.13,
        overallLength: 2.394,
        overallWidth: 1.016,
        rail: 0.22,
        litter: 0.4,
        build: { lowest: 0.45 },
      }),
    faults: "Negative travel",
  },
  "bed-hospital": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHospitalBed.part(
        { ...FURNITURE_INPUTS.bed.hospital, litter: 0.5 }), { seed: 3 }),
    promises: [
      ...castersOnFloor(0.152),
      ...COLUMNS,
      mattressOnSupport("base", "mattress"),
      mattressOnSupport("backrest", "mattressBack"),
      surfaceOnMattress("top", "mattress"),
      surfaceOnMattress("top", "mattressBack"),
      ...(["x", "z"] as const).map(
        (along): IArchetypePromise => ({
          name: `the surface spans both mattress sections along ${along}`,
          read: { type: "extent", parts: ["mattress", "mattressBack"], along },
          equals: {
            read: {
              type: "size",
              site: "top",
              of: along === "x" ? "width" : "depth",
            },
          },
          within: 1e-9,
        }),
      ),
      {
        name: "each siderail tops 0.22 m over the patient surface (GoBed II)",
        read: {
          type: "distance",
          from: { site: "top" },
          to: { site: "leftRailGrip" },
          along: "y",
        },
        equals: bandValue(AutoMovieArchetypeHospitalBed.BANDS.rail!),
        within: 1e-9,
      },
      {
        name: "both siderails top the same height",
        read: {
          type: "distance",
          from: { parts: ["rail-left"], align: { y: "max" } },
          to: { parts: ["rail-right"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "a siderail is as long as the surface",
        read: { type: "size", site: "leftRailGrip", of: "length" },
        equals: { read: { type: "size", site: "top", of: "depth" } },
        within: 1e-9,
      },
      {
        name: "the siderails stand against the edges of the base, outside the surface",
        read: {
          type: "distance",
          from: { parts: ["base"], align: { x: "max" } },
          to: { parts: ["rail-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
};
