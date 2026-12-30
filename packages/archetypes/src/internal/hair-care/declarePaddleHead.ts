import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IHairbrushHead } from "./IHairbrushHead";
import { bristleStation } from "./bristleStation";
import { declareHairbrushPin } from "./declareHairbrushPin";

/**
 * A flat oval paddle whose bristles stand on a domed rubber cushion.
 *
 * @param counts The number of bristles in each column across the cushion, from
 *   `-X` to `+X`; the columns share the cushion's width evenly.
 * @param form How the head is made.
 * @param colors The brush's colors.
 */
export function declarePaddleHead(
  counts: readonly number[],
  form: AutoMovieArchetypeHairCare.IPaddleBuild,
  colors: Readonly<Record<AutoMovieArchetypeHairCare.PaddleColored, string>>,
): IHairbrushHead {
  const stations = bristleStation(counts.length);
  const columns = counts.map((count, index) => ({
    id: `bristle${index + 1}`,
    // One column is centred. The outer two span the stated fraction of the paddle.
    share: scaled<never>(form.field, stations.at(index)),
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
  const dome = scaled<Dimension>(form.dome, headThickness);
  const top = sum<Dimension>(dome, quantity<Dimension>("bristleLength"));
  return {
    butt: { part: null, offset: { y: axis } },
    neck: {
      part: null,
      offset: { y: axis, z: sum(handleLength, scaled(form.neck, headLength)) },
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
            },
          ],
          depth: headThickness,
        },
        color: colors.head,
        surface: "plastic",
      },
      {
        id: "cushion",
        shape: {
          type: "ellipsoid",
          radii: {
            x: scaled(scaled<never>(0.5, form.cushion), headWidth),
            y: dome,
            z: scaled(scaled<never>(0.5, form.cushion), headLength),
          },
        },
        color: colors.cushion,
        surface: "rubber",
      },
      ...columns.map((column) =>
        declareHairbrushPin(
          column.id,
          { part: null },
          { part: null, offset: { y: top } },
          colors.bristle,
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
      at: {
        part: "cushion",
        offset: { y: sum(top, quantity<Dimension>("bristleRadius")) },
      },
      width: stations.width<Dimension>(scaled(form.field, headWidth), quantity<Dimension>("bristleRadius")),
      depth: scaled(form.face, headLength),
    },
  };
}

type Dimension = AutoMovieArchetypeHairCare.Dimension;
