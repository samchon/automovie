import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

import type { IHairbrushHead } from "./IHairbrushHead";
import { declareHairbrushPin } from "./declareHairbrushPin";

type Dimension = AutoMovieArchetypeHairCare.Dimension;

/** The outer columns' distance from the cushion's middle, a share of `headWidth`. */
const OUTER: number = 0.28;
/**
 * A flat oval paddle whose bristles stand on a domed rubber cushion.
 *
 * @param counts The number of bristles in each column across the cushion, from
 *   `-X` to `+X`; the columns share the cushion's width evenly.
 */
export function declarePaddleHead(
  counts: readonly number[],
): IHairbrushHead {
  const columns = counts.map((count, index) => ({
    id: `bristle${String.fromCharCode(65 + index)}`,
    share:
      counts.length === 1
        ? 0
        : OUTER * ((2 * index) / (counts.length - 1) - 1),
    count,
  }));
  const handleLength = quantity<Dimension>("handleLength");
  const headLength = quantity<Dimension>("headLength");
  const headWidth = quantity<Dimension>("headWidth");
  const headThickness = quantity<Dimension>("headThickness");
  // The thicker of handle and paddle lies on the table.
  const axis = {
    operator: "max" as const,
    left: scaled(0.5, quantity<Dimension>("handleThickness")),
    right: scaled(0.5, headThickness),
  };
  const middle = sum<Dimension>(handleLength, scaled(0.5, headLength));
  const seat = sum<Dimension>(axis, scaled(0.5, headThickness));
  const top = sum<Dimension>(
    scaled(0.5, headThickness),
    quantity<Dimension>("bristleLength"),
  );
  return {
    butt: { part: null, offset: { y: axis } },
    neck: {
      part: null,
      offset: { y: axis, z: sum(handleLength, scaled(0.14, headLength)) },
    },
    parts: [
      {
        id: "head",
        shape: {
          type: "extrusion",
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: { x: scaled(0.5, headWidth), y: scaled(0.5, headLength) },
              from: 0,
              to: 360,
              segments: 32,
            },
          ],
          depth: headThickness,
        },
        color: "#5a2a3a",
        surface: "plastic",
      },
      {
        id: "cushion",
        shape: {
          type: "ellipsoid",
          radii: {
            x: scaled(0.42, headWidth),
            y: scaled(0.5, headThickness),
            z: scaled(0.42, headLength),
          },
          latitudes: 8,
          longitudes: 24,
        },
        color: "#c9899b",
        surface: "rubber",
      },
      ...columns.map((column) =>
        declareHairbrushPin(
          column.id,
          { part: null },
          { part: null, offset: { y: top } },
        ),
      ),
    ],
    repeats: columns.map((column) => ({
      parts: [column.id],
      at: {
        part: null,
        offset: { x: scaled(column.share, headWidth), y: seat, z: middle },
      },
      course: { type: "line", along: "z", align: "center" },
      count: column.count,
      spacing: quantity<Dimension>("bristleSpacing"),
    })),
    connections: [
      {
        parent: { part: null, offset: { y: axis, z: middle }, turn: { x: 90 } },
        child: { part: "head" },
      },
      {
        parent: { part: null, offset: { y: seat, z: middle } },
        child: { part: "cushion" },
      },
    ],
    face: {
      id: "bristleFace",
      kind: "surface",
      direction: "normal",
      at: {
        part: "cushion",
        offset: { y: sum(top, quantity<Dimension>("bristleRadius")) },
      },
      width: scaled(0.56, headWidth),
      depth: scaled(0.64, headLength),
    },
  };
}
