import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { ITurnstileAssembly } from "./ITurnstileAssembly";

type Dimension = AutoMovieArchetypeTurnstile.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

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
  const cabinetLength = quantity<Dimension>("cabinetLength");
  const plinthHeight = quantity<Dimension>("plinthHeight");
  const lidThickness = quantity<Dimension>("lidThickness");
  const endRadius = quantity<Dimension>("endRadius");
  const readerWidth = quantity<Dimension>("readerWidth");
  const readerLength = quantity<Dimension>("readerLength");
  const recess: Value = scaled(2, quantity<Dimension>("cabinetRecess"));
  const halfPassage: Value = scaled(0.5, quantity<Dimension>("passageWidth"));
  const halfLength: Value = scaled(0.5, cabinetLength);
  const backLength: Value = scaled(-0.5, cabinetLength);
  const crown: Value = difference(
    quantity<Dimension>("cabinetHeight"),
    sum(plinthHeight, sum(lidThickness, endRadius)),
  );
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
                center: { x: difference(halfLength, endRadius), y: crown },
                radii: { x: endRadius, y: endRadius },
                from: 0,
                to: 90,
                segments: 8,
              },
              {
                center: { x: difference(endRadius, halfLength), y: crown },
                radii: { x: endRadius, y: endRadius },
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
            width: difference(cabinetWidth, recess),
            height: plinthHeight,
            depth: difference(cabinetLength, recess),
          },
        },
        {
          id: `lid-${name}`,
          color: "#22252a",
          roughness: 0.15,
          surface: "glass",
          shape: {
            type: "box",
            width: difference(cabinetWidth, recess),
            height: lidThickness,
            depth: difference(cabinetLength, scaled(2, endRadius)),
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
              offset: { x: scaled(sign, halfPassage), y: plinthHeight },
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
          offset: { z: quantity<Dimension>("readerInset") },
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
        terms: {
          cabinetHeight: 1,
          plinthHeight: -1,
          lidThickness: -1,
          endRadius: -1,
        },
        minimum: 0,
        reason: "The body stands between its plinth and its lid.",
      },
    ],
    relations: [{ type: "on", things: ["reader"], of: "lid-right" }],
  };
}
