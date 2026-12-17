import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBunkBed } from "../../furniture/AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeCrib } from "../../furniture/AutoMovieArchetypeCrib";
import { AutoMovieArchetypeHospitalBed } from "../../furniture/AutoMovieArchetypeHospitalBed";
import type { IArchetypeCase } from "./IArchetypeCase";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/** The facts that make each bed right beyond what every model keeps. */
export const bedCases: Readonly<Record<string, IArchetypeCase>> = {
  "bed-crib": {
    create: () =>
      AutoMovieArchetypeCrib.create(
        { width: 28 * INCH, length: (52 + 3 / 8) * INCH },
        2,
      ),
    promises: [
      {
        name: "no clear gap between side slats exceeds 2 3/8 in (16 CFR 1508.4)",
        read: { type: "gap", from: ["slat-side-a-1"], to: ["slat-side-a-2"] },
        most: (2 + 3 / 8) * INCH,
      },
      {
        name: "no clear gap between end slats exceeds 2 3/8 in (16 CFR 1508.4)",
        read: { type: "gap", from: ["slat-end-a-1"], to: ["slat-end-a-2"] },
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
    ],
  },
  "bed-bunk": {
    create: () => AutoMovieArchetypeBunkBed.create({ thickness: 0.15 }, 4),
    promises: [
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
        name: "the guardrails top 5 in over the thickest 19 cm mattress (16 CFR 1513.3)",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["guard-left"], align: { y: "max" } },
          along: "y",
        },
        equals: 0.2 + 0.91 + 0.19 + 0.13,
        within: 1e-9,
      },
      {
        name: "the climbing side stops 15 in short of the foot end (16 CFR 1513.3)",
        read: {
          type: "distance",
          from: { parts: ["guard-right"], align: { z: "max" } },
          to: { parts: ["guard-left"], align: { z: "max" } },
          along: "z",
        },
        equals: 0.38,
        within: 1e-9,
      },
    ],
  },
  "bed-hospital": {
    create: () => AutoMovieArchetypeHospitalBed.create({ litter: 0.5 }, 3),
    promises: [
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
    ],
  },
};
