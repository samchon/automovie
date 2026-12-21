import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { AutoMovieArchetypeBunkBed } from "../../models/furniture/AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeCrib } from "../../models/furniture/AutoMovieArchetypeCrib";
import { AutoMovieArchetypeGurney } from "../../models/furniture/AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHospitalBed } from "../../models/furniture/AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypePlatformBed } from "../../models/furniture/AutoMovieArchetypePlatformBed";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { liesOn } from "./internal/liesOn";
import { siteOnTop } from "./internal/siteOnTop";
import { siteSpans } from "./internal/siteSpans";
import { standsOnFloor } from "./internal/standsOnFloor";

const INCH: number = AutoMovieArchetypeUnits.INCH;

const castersOnFloor: IArchetypePromise = standsOnFloor("caster-");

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
  castersOnFloor,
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
  surfaceOnMattress("surface", "mattress"),
  ...surfaceAsMattress("surface", "mattress"),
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
    equals: { read: { type: "size", site: "surface", of: "width" } },
    within: 1e-9,
  },
];

/** The two crib sides and ends within the interior limits of 16 CFR 1508. */
const location = {
  file: "src/executable/cases/bedCases.ts",
  line: 98,
  column: 1,
} as const;

function crib(
  width: number,
  length: number,
): Readonly<Record<string, IArchetypeCase>> {
  const name: string = `bed-crib-${width}x${length}`;
  return {
    [name]: {
      create: () =>
        AutoMovieArchetypeCrib.create(
          { location, ...FURNITURE_INPUTS.bed.crib, width: width * INCH, length: length * INCH },
          2,
        ),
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
  "bed-dispatch-single": {
    create: () =>
      AutoMovieArchetypeBed.create(
        { location, kind: "single", ...FURNITURE_INPUTS.bed.single },
        1,
      ),
    promises: [
      siteOnTop("surface", "mattress"),
      ...siteSpans("surface", "mattress"),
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
      AutoMovieArchetypeBunkBed.create(
        { location, ...FURNITURE_INPUTS.bed.bunk, thickness: 0.15 },
        4,
      ),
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
      surfaceOnMattress("surface", "mattress-lower"),
      surfaceOnMattress("upper", "mattress-upper"),
      {
        name: "the upper mattress stands 0.91 m over the lower (IKEA MYDAL)",
        read: {
          type: "distance",
          from: { site: "surface" },
          to: { site: "upper" },
          along: "y",
        },
        equals: 0.91,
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
    ],
  },
  "bed-gurney": {
    create: () =>
      AutoMovieArchetypeGurney.create(
        { location, ...FURNITURE_INPUTS.bed.gurney, litter: 0.6 },
        5,
      ),
    promises: GURNEY,
  },
  "bed-gurney-raised": {
    create: () =>
      AutoMovieArchetypeGurney.create(
        { location, ...FURNITURE_INPUTS.bed.gurney, litter: 0.8 },
        5,
      ),
    promises: GURNEY,
  },
  "bed-platform-double": {
    create: () =>
      AutoMovieArchetypePlatformBed.create(
        { location, kind: "double", ...FURNITURE_INPUTS.bed.double, height: 0.5, thickness: 0.2 },
        6,
      ),
    promises: [
      mattressOnSupport("base", "mattress"),
      surfaceOnMattress("surface", "mattress"),
      ...surfaceAsMattress("surface", "mattress"),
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
          to: { site: "surface" },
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
        name: "the headboard rises at least to the mattress's top; how far above it is a construction estimate no source states",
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
  "bed-hospital": {
    create: () =>
      AutoMovieArchetypeHospitalBed.create(
        { location, ...FURNITURE_INPUTS.bed.hospital, litter: 0.5 },
        3,
      ),
    promises: [
      castersOnFloor,
      mattressOnSupport("base", "mattress"),
      surfaceOnMattress("surface", "mattress"),
      ...surfaceAsMattress("surface", "mattress"),
      {
        name: "each siderail tops 0.22 m over the patient surface (GoBed II)",
        read: {
          type: "distance",
          from: { site: "surface" },
          to: { site: "leftRail" },
          along: "y",
        },
        equals: 0.22,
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
        read: { type: "size", site: "leftRail", of: "length" },
        equals: { read: { type: "size", site: "surface", of: "depth" } },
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
