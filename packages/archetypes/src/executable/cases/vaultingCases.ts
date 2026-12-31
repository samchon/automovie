import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { AutoMovieArchetypeLandingMat } from "../../templates/sport/equipment/AutoMovieArchetypeLandingMat";
import { AutoMovieArchetypeVaultingPole } from "../../templates/sport/equipment/AutoMovieArchetypeVaultingPole";
import * as OriginalVaultingPole from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { AutoMovieArchetypeVaultingTable } from "../../templates/sport/AutoMovieArchetypeVaultingTable";
import type { IArchetypeCase } from "./IArchetypeCase";
import { asPartCase } from "./internal/asPartCase";

/** One inch, metres. */
const INCH: number = AutoMovieArchetypeUnits.INCH;

const highJumpMat = (
  change: Partial<AutoMovieArchetypeLandingMat.IPartParams>,
) =>
  asPartCase("case", AutoMovieArchetypeLandingMat.part(
    { ...SPORT_INPUTS.landingMat, kind: "highJump", ...change }), { seed: 2 });

const paddedMat = (change: Partial<AutoMovieArchetypeLandingMat.IPartParams>) =>
  asPartCase("case", AutoMovieArchetypeLandingMat.part(
    {
      ...SPORT_INPUTS.landingMat,
      kind: "poleVault",
      frontPads: true,
      ...change,
    }), { seed: 2 });

const menTable = (change: Partial<AutoMovieArchetypeVaultingTable.IPartParams>) =>
  asPartCase("case", AutoMovieArchetypeVaultingTable.part(
    { ...SPORT_INPUTS.vaultingTable, massKg: SPORT_INPUTS.vaultingTable.mass, kind: "men", height: 1.35, length: 1.2, width: 0.9, ...change }), { seed: 1 });

/** The pole, the table and the mat of the vaults and jumps. */
export const vaultingCases: Readonly<Record<string, IArchetypeCase>> = {
  "vaulting-landing-mat-high-jump": {
    create: () => asPartCase("case", AutoMovieArchetypeLandingMat.part({ ...SPORT_INPUTS.landingMat, kind: "highJump" }), { seed: 2 }),
    promises: [
      {
        name: "the bed is the rule's 4 m long",
        read: { type: "extent", along: "z" },
        equals: 4,
        within: 1e-9,
      },
      {
        name: "the bed is the rule's 6 m wide",
        read: { type: "extent", along: "x" },
        equals: 6,
        within: 1e-9,
      },
      {
        name: "the bed rests on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "vaulting-landing-mat-pole-vault": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeLandingMat.part({ ...SPORT_INPUTS.landingMat, kind: "poleVault", frontPads: true }), { seed: 2 }),
    promises: [
      {
        name: "the mat with its front pads is 8 m long",
        read: { type: "extent", along: "z" },
        equals: 8,
        within: 1e-9,
      },
      {
        name: "the landing surface is as wide as the bed",
        read: { type: "size", site: "top", of: "width" },
        equals: 6,
        within: 1e-9,
      },
      {
        name: "the landing surface leaves the pads out",
        read: { type: "size", site: "top", of: "depth" },
        equals: 6,
        within: 1e-9,
      },
      partReaches("bed", "z", "min", -2),
      partReaches("bed", "z", "max", 4),
      partReaches("leftPad", "z", "min", -4),
      partReaches("leftPad", "z", "max", -2),
      partReaches("leftPad", "x", "min", 0.45),
      partReaches("leftPad", "x", "max", 3),
      partReaches("rightPad", "x", "max", -0.45),
    ],
  },
  "vaulting-landing-mat-wide": {
    create: () => highJumpMat({ length: 5, width: 8, height: 0.9 }),
    promises: [
      RESTING_PROMISE,
      partReaches("bed", "z", "max", 2.5),
      partReaches("bed", "x", "min", -4),
      ...placedAt("top", { x: 0, y: 0.9, z: 0 }),
    ],
  },
  "vaulting-landing-mat-long-pads": {
    create: () =>
      paddedMat({ length: 7, width: 7, height: 0.85, padLength: 2.5, boxGap: 1.2 }),
    promises: [
      RESTING_PROMISE,
      partReaches("bed", "z", "min", -2.25),
      partReaches("bed", "z", "max", 4.75),
      partReaches("rightPad", "x", "max", -0.6),
      partReaches("rightPad", "z", "min", -4.75),
      ...placedAt("top", { x: 0, y: 0.85, z: 1.25 }),
    ],
  },
  "vaulting-landing-mat-of-its-author": {
    create: () => highJumpMat({ kind: undefined, length: 2, width: 3, height: 0.4 }),
    promises: [
      RESTING_PROMISE,
      partReaches("bed", "x", "max", 1.5),
      ...placedAt("top", { x: 0, y: 0.4, z: 0 }),
    ],
  },
  "vaulting-landing-mat-smaller-than-the-rule": {
    create: () => highJumpMat({ length: 3, height: 0.6 }),
    promises: [
      RESTING_PROMISE,
      partReaches("bed", "z", "max", 1.5),
      ...placedAt("top", { x: 0, y: 0.6, z: 0 }),
    ],
  },
  "vaulting-landing-mat-foam": {
    create: () =>
      highJumpMat({
        foam: {
          area: 0.5,
          readings: [
            { load: 500, depth: 0.1 },
            { load: 2000, depth: 0.3 },
          ],
          greatest: 0.45,
          source: "Authored for this test.",
        },
      }),
    promises: [RESTING_PROMISE, partReaches("bed", "z", "max", 2)],
  },
  ...faultyCases(paddedMat, {
    "vaulting-landing-mat-gap-too-wide": [
      { boxGap: 6.5 },
      "Expected a positive width.",
    ],
  }),
  "vaulting-pole-235-own-bend": {
    create: () =>
      OriginalVaultingPole.AutoMovieArchetypeVaultingPole.create(
        {
          ...SPORT_INPUTS.vaultingPole,
          series: "235",
          hold: 0.15,
          diameter: 0.028,
          bend: { shortest: 0.8, longest: 0.5 },
        },
        1,
      ),
    // What bends is 92 in less the hold, halved three times.
    promises: [
      RESTING_PROMISE,
      partReaches("link", "y", "max", 92 * INCH),
      ...placedAt("bend1", { x: 0, y: (92 * INCH - 0.15) / 8, z: 0 }),
      ...placedAt("bend7", { y: ((92 * INCH - 0.15) * 7) / 8 }),
    ],
  },
  "vaulting-pole-of-an-own-length": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeVaultingPole.part(
        { ...SPORT_INPUTS.vaultingPole, length: 3.9 }), { seed: 1 }),
    promises: [RESTING_PROMISE, partReaches("link", "y", "max", 3.9)],
  },
  "vaulting-pole-305": {
    create: () => asPartCase("case", AutoMovieArchetypeVaultingPole.part({ ...SPORT_INPUTS.vaultingPole, series: "305" }), { seed: 1 }),
    promises: [
      {
        name: "the pole is the series' 10 ft long",
        read: { type: "extent", along: "y" },
        equals: 10 * 12 * INCH,
        within: 1e-9,
      },
      {
        name: "the plant end stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "vaulting-table-men": {
    create: () => menTable({}),
    promises: [
      RESTING_PROMISE,
      partReaches("top", "y", "max", 1.35),
      partReaches("top", "z", "min", -0.6),
      partReaches("top", "z", "max", 0.6),
      partReaches("top", "x", "max", 0.45),
      // The level part starts 0.3 m in from the run.
      ...placedAt("top", { x: 0, y: 1.35, z: 0.15 }),
      {
        name: "the hands have the level 0.9 m",
        read: { type: "size", site: "top", of: "depth" },
        equals: 0.9,
        within: 1e-9,
      },
    ],
  },
  "vaulting-table-men-long-nose": {
    create: () =>
      menTable({ noseLength: 0.5, noseDrop: 0.2, topThickness: 0.3, baseThickness: 0.08, columnDiameter: 0.2 }),
    promises: [
      RESTING_PROMISE,
      partReaches("top", "y", "min", 1.05),
      partReaches("column", "y", "min", 0.08),
      partReaches("column", "x", "max", 0.1, 1e-3),
      ...placedAt("top", { y: 1.35, z: 0.25 }),
    ],
  },
  ...faultyCases(menTable, {
    "vaulting-table-nose-below-top": [
      { noseDrop: 0.3 },
      "The nose curves down within the top.",
    ],
    "vaulting-table-all-nose": [
      { noseLength: 1.3 },
      "The top is level behind its nose.",
    ],
    "vaulting-table-top-in-its-base": [{ topThickness: 1.32 }, "into top"],
    "vaulting-table-column-wider-than-its-base": [
      { columnDiameter: 0.96 },
      "over the edge of a face of base",
    ],
  }),
  "vaulting-table-of-its-author": {
    create: () =>
      AutoMovieArchetypeVaultingTable.part({ ...SPORT_INPUTS.vaultingTable, massKg: SPORT_INPUTS.vaultingTable.mass, height: 1.1, length: 1, width: 0.8 }),
    promises: [RESTING_PROMISE, partReaches("top", "y", "max", 1.1)],
  },
  "vaulting-table-women-at-men-height": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeVaultingTable.part({ ...SPORT_INPUTS.vaultingTable, massKg: SPORT_INPUTS.vaultingTable.mass, kind: "women", height: 1.35 }), { seed: 1 }),
    promises: [RESTING_PROMISE, partReaches("top", "y", "max", 1.35)],
  },
  "vaulting-table-women": {
    create: () => asPartCase("case", AutoMovieArchetypeVaultingTable.part({ ...SPORT_INPUTS.vaultingTable, massKg: SPORT_INPUTS.vaultingTable.mass, kind: "women" }), { seed: 2 }),
    promises: [
      {
        name: "the column carries the top without a gap",
        read: { type: "gap", from: ["column"], to: ["top"] },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the base stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["base"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
};
