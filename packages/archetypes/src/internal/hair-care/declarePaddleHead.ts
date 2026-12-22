import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { HAIRBRUSH_PIN } from "./HAIRBRUSH_PIN";
import type { IHairbrushHead } from "./IHairbrushHead";
import { declareHairbrushPin } from "./declareHairbrushPin";

type Dimension = AutoMovieArchetypeHairCare.Dimension;

/**
 * The bristle columns: each one's place across the cushion, a share of
 * `headWidth`, and how many bristles fit along the oval there.
 */
const COLUMNS = [
  { id: "bristleA", share: -0.28, count: 5 },
  { id: "bristleB", share: -0.19, count: 7 },
  { id: "bristleC", share: -0.095, count: 9 },
  { id: "bristleD", share: 0, count: 9 },
  { id: "bristleE", share: 0.095, count: 9 },
  { id: "bristleF", share: 0.19, count: 7 },
  { id: "bristleG", share: 0.28, count: 5 },
] as const;

/** A flat oval paddle whose bristles stand on a domed rubber cushion. */
export function declarePaddleHead(): IHairbrushHead {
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
      ...COLUMNS.map((column) =>
        declareHairbrushPin(
          column.id,
          { part: null },
          { part: null, offset: { y: top } },
        ),
      ),
    ],
    repeats: COLUMNS.map((column) => ({
      parts: [column.id],
      at: {
        part: null,
        offset: { x: scaled(column.share, headWidth), y: seat, z: middle },
      },
      course: { type: "line", along: "z", align: "center" },
      count: column.count,
      spacing: scaled(0.08, headLength),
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
      at: { part: "cushion", offset: { y: sum(top, HAIRBRUSH_PIN) } },
      width: scaled(0.56, headWidth),
      depth: scaled(0.64, headLength),
    },
  };
}
