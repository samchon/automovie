import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The high jump and the pole vault: standards, the bar across them, the box. */
export const highJumpCases: Readonly<Record<string, IArchetypeCase>> = {
  "high-jump-2-m": {
    create: () =>
      AutoMovieArchetypeHighJump.create({ location: { file: "src/executable/cases/highJumpCases.ts", line: 9, column: 7 },  kind: "highJump", ...SPORT_INPUTS.highJump, height: 2, length: 4, span: 4.02, diameter: 0.03 },
        3,
      ),
    promises: [
      {
        name: "the crossbar is 4 m long",
        read: { type: "extent", parts: ["crossbar"], along: "x" },
        equals: 4,
        within: 1e-9,
      },
      {
        name: "the crossbar's top is the set height above the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["crossbar"], align: { y: "max" } },
          along: "y",
        },
        equals: 2,
        within: 1e-9,
      },
      {
        name: "the crossbar is 30 mm through",
        read: { type: "extent", parts: ["crossbar"], along: "y" },
        equals: 0.03,
        within: 1e-9,
      },
      {
        name: "the grip takes the bar's thickness",
        read: { type: "size", site: "bar", of: "aperture" },
        equals: 0.03,
        within: 1e-9,
      },
      {
        name: "the left standard stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["upright-left"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
      {
        name: "the crossbar's left end lies on the left standard",
        read: {
          type: "distance",
          from: { parts: ["crossbar"], align: { x: "max" } },
          to: { parts: ["upright-left"], align: { x: "min" } },
          along: "x",
        },
        most: 0,
        within: 1e-9,
      },
      {
        name: "the crossbar's right end lies on the right standard",
        read: {
          type: "distance",
          from: { parts: ["crossbar"], align: { x: "min" } },
          to: { parts: ["upright-right"], align: { x: "max" } },
          along: "x",
        },
        least: 0,
        within: 1e-9,
      },
    ],
  },
  "pole-vault-4-m": {
    create: () =>
      AutoMovieArchetypeHighJump.create({ location: { file: "src/executable/cases/highJumpCases.ts", line: 79, column: 7 },  ...SPORT_INPUTS.poleVault, kind: "poleVault",
          height: 4,
          length: 4.5,
          span: 4.3,
          diameter: 0.03,
          setback: 0.5, },
        3,
      ),
    promises: [
      {
        name: "the crossbar is 4.5 m long",
        read: { type: "extent", parts: ["crossbar"], along: "x" },
        equals: 4.5,
        within: 1e-9,
      },
      {
        name: "the pegs are the set span apart",
        read: {
          type: "distance",
          from: { parts: ["arm-right"], align: { x: "max" } },
          to: { parts: ["arm-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 4.3,
        within: 1e-9,
      },
      {
        name: "the bar lies the set distance beyond the zero line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "bar" },
          along: "z",
        },
        equals: 0.5,
        within: 1e-9,
      },
      {
        name: "the left standard stands clear of the bar's end",
        read: {
          type: "distance",
          from: { parts: ["crossbar"], align: { x: "max" } },
          to: { parts: ["upright-left"], align: { x: "min" } },
          along: "x",
        },
        least: 0,
        within: 1e-9,
      },
      {
        name: "the right standard stands clear of the bar's end",
        read: {
          type: "distance",
          from: { parts: ["upright-right"], align: { x: "max" } },
          to: { parts: ["crossbar"], align: { x: "min" } },
          along: "x",
        },
        least: 0,
        within: 1e-9,
      },
      {
        name: "the standards stand on the runway",
        read: {
          type: "distance",
          from: { at: {} },
          to: {
            parts: ["upright-left", "upright-right"],
            align: { y: "min" },
          },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
      {
        name: "the box socket is sunk 0.2 m under the runway",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "box" },
          along: "y",
        },
        equals: -0.2,
        within: 1e-9,
      },
      {
        name: "the stop board is 0.224 m from the socket to the zero line",
        read: { type: "distance", from: { at: {} }, to: { site: "box" } },
        equals: 0.224,
        within: 1e-3,
      },
    ],
  },
};
