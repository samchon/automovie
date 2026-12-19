import { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";
import { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import type { IArchetypeCase } from "./IArchetypeCase";

/** One inch, metres. */
const INCH: number = 0.0254;

/** The pole, the table and the mat of the vaults and jumps. */
export const vaultingCases: Readonly<Record<string, IArchetypeCase>> = {
  "vaulting-landing-mat-high-jump": {
    create: () => AutoMovieArchetypeLandingMat.create({ kind: "highJump" }, 2),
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
      AutoMovieArchetypeLandingMat.create(
        { kind: "poleVault", layout: "with front pads" },
        2,
      ),
    promises: [
      {
        name: "the layout with front pads is 8 m long",
        read: { type: "extent", along: "z" },
        equals: 8,
        within: 1e-9,
      },
      {
        name: "the landing surface is as wide as the bed",
        read: { type: "size", site: "surface", of: "width" },
        equals: 6,
        within: 1e-9,
      },
    ],
  },
  "vaulting-pole-305": {
    create: () => AutoMovieArchetypeVaultingPole.create({ series: "305" }, 1),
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
  "vaulting-table-women-at-men-height": {
    create: () =>
      AutoMovieArchetypeVaultingTable.create({ kind: "women", height: 1.35 }, 1),
    refused: true,
  },
  "vaulting-table-women": {
    create: () => AutoMovieArchetypeVaultingTable.create({ kind: "women" }, 2),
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
