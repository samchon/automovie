import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { ITurnstileAssembly } from "./ITurnstileAssembly";

type Dimension = AutoMovieArchetypeTurnstile.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Height of the recessed plinth, metres: authored. */
const PLINTH: number = 0.06;

/** Thickness of the dark lid the reader stands on, metres: authored. */
const LID: number = 0.006;

/** How far plinth and lid stand back from the body's faces, metres: authored. */
const INSET: number = 0.01;

/** Radius of the body's two upper ends, metres: authored. */
const END: number = 0.08;

/** The reader's place in from the lid's entrance end, metres: authored. */
const READER_INSET: number = 0.03;

/** Which side of the passage a cabinet stands on and its face toward it. */
interface ISide {
  name: "left" | "right";
  sign: 1 | -1;
  inner: "min" | "max";
}
const LEFT: ISide = { name: "left", sign: 1, inner: "min" };
const RIGHT: ISide = { name: "right", sign: -1, inner: "max" };
const SIDES: Readonly<
  Record<AutoMovieArchetypeTurnstile.Kind, readonly ISide[]>
> = { tripod: [RIGHT], flap: [LEFT, RIGHT] };

/**
 * The cabinets beside the passage: a body with rounded ends on a recessed
 * plinth under a dark lid, and the card reader at the right one's entrance.
 */
export function declareTurnstileCabinets(
  kind: AutoMovieArchetypeTurnstile.Kind,
): ITurnstileAssembly {
  const cabinetWidth = quantity<Dimension>("cabinetWidth");
  const cabinetHeight = quantity<Dimension>("cabinetHeight");
  const cabinetLength = quantity<Dimension>("cabinetLength");
  const readerWidth = quantity<Dimension>("readerWidth");
  const readerLength = quantity<Dimension>("readerLength");
  const halfPassage: Value = scaled(0.5, quantity<Dimension>("passageWidth"));
  const halfLength: Value = scaled(0.5, cabinetLength);
  const backLength: Value = scaled(-0.5, cabinetLength);
  const body: Value = difference(cabinetHeight, PLINTH + LID);
  const crown: Value = difference(body, END);
  const sides = SIDES[kind];
  return {
    parts: [
      ...sides.flatMap(({ name }): ITurnstileAssembly["parts"] => [
        {
          id: `cabinet-${name}`,
          color: "#b9bec4",
          roughness: 0.35,
          shape: {
            type: "extrusion",
            outer: [
              { x: backLength, y: 0 },
              { x: halfLength, y: 0 },
              {
                center: { x: difference(halfLength, END), y: crown },
                radii: { x: END, y: END },
                from: 0,
                to: 90,
                segments: 8,
              },
              {
                center: { x: difference(END, halfLength), y: crown },
                radii: { x: END, y: END },
                from: 90,
                to: 180,
                segments: 8,
              },
            ],
            depth: cabinetWidth,
          },
        },
        {
          id: `plinth-${name}`,
          color: "#3a3e43",
          shape: {
            type: "box",
            width: difference(cabinetWidth, 2 * INSET),
            height: PLINTH,
            depth: difference(cabinetLength, 2 * INSET),
          },
        },
        {
          id: `lid-${name}`,
          color: "#22252a",
          roughness: 0.15,
          surface: "glass",
          shape: {
            type: "box",
            width: difference(cabinetWidth, 2 * INSET),
            height: LID,
            depth: difference(cabinetLength, 2 * END),
          },
        },
      ]),
      {
        id: "reader",
        color: "#2f6fb0",
        surface: "plastic",
        shape: {
          type: "box",
          width: readerWidth,
          height: quantity<Dimension>("readerHeight"),
          depth: readerLength,
        },
      },
    ],
    connections: [
      ...sides.flatMap(
        ({ name, sign, inner }): ITurnstileAssembly["connections"] => [
          {
            // The body's outline runs along the passage, its depth across it.
            parent: {
              part: null,
              offset: { x: scaled(sign, halfPassage), y: PLINTH },
              turn: { y: 90 },
            },
            child: { part: `cabinet-${name}`, align: { y: "min", z: inner } },
          },
          {
            parent: {
              part: `cabinet-${name}`,
              align: { y: "min" },
              turn: { y: -90 },
            },
            child: { part: `plinth-${name}`, align: { y: "max" } },
          },
          {
            parent: {
              part: `cabinet-${name}`,
              align: { y: "max" },
              turn: { y: -90 },
            },
            child: { part: `lid-${name}`, align: { y: "min" } },
          },
        ],
      ),
      {
        parent: {
          part: "lid-right",
          align: { y: "max", z: "min" },
          offset: { z: READER_INSET },
        },
        child: { part: "reader", align: { y: "min", z: "min" } },
      },
    ],
    joints: [],
    sites: [
      {
        id: "cardReader",
        kind: "surface",
        at: { part: "reader", align: { y: "max" } },
        width: readerWidth,
        depth: readerLength,
      },
    ],
    constraints: [
      {
        terms: { cabinetHeight: 1 },
        minimum: PLINTH + LID + END,
        reason: "The body stands between its plinth and its lid.",
      },
      {
        terms: { cabinetWidth: 1, readerWidth: -1 },
        minimum: 2 * INSET,
        reason: "The reader fits across the lid.",
      },
      {
        terms: { cabinetLength: 1, readerLength: -1 },
        minimum: 2 * END + READER_INSET,
        reason: "The reader fits along the lid.",
      },
    ],
  };
}
