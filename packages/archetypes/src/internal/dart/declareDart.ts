import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeDart } from "../../models/sport/equipment/AutoMovieArchetypeDart";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { DART_COLORS } from "./DART_COLORS";

/**
 * A dart along `+Y` from the end of its flight to its point: a stem with four
 * vanes a quarter turn apart, the barrel and the needle.
 */
export function declareDart(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeDart.IParams,
  build: AutoMovieArchetypeDart.IBuild,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDart.Affordance, Dimension> {
  const colors = { ...DART_COLORS, ...params.colors };
  const { needle, stem, flight } = build;
  const length = quantity<Dimension>("length");
  const point = quantity<Dimension>("pointLength");
  const barrel = quantity<Dimension>("barrelLength");
  const diameter = quantity<Dimension>("barrelDiameter");
  const span = quantity<Dimension>("flightWidth");
  const front = difference(length, point);
  const rear = difference(front, barrel);
  const root = scaled<Dimension>(scaled<Dimension>(0.5, needle), diameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "dart",
    name: "dart",
    draw,
    parts: [
      roundPart<Dimension>("stem", scaled(scaled<Dimension>(0.5, stem), diameter), rear, colors.stem),
      {
        id: "vane",
        color: colors.flight,
        surface: "plastic",
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: 0 },
            ...flight.edge.map(({ out, up }) => ({
              x: scaled<Dimension>(scaled<Dimension>(0.5, out), span),
              y: scaled<Dimension>(scaled<Dimension>(up, flight.long), span),
            })),
            { x: 0, y: scaled<Dimension>(flight.long, span) },
          ],
          depth: scaled(flight.thick, span),
        },
      },
      roundPart<Dimension>("barrel", scaled(0.5, diameter), barrel, colors.barrel),
      {
        id: "needle",
        color: colors.point,
        surface: "steel",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: root },
            { y: difference(point, diameter), outer: root },
            { y: point, outer: 0 },
          ],
        },
      },
    ],
    repeats: [{ parts: ["vane"], course: { type: "circle" }, count: 4 }],
    connections: [
      placeAt("stem", {}),
      placeAt("barrel", { y: rear }),
      placeAt("needle", { y: front }),
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "barrel",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: diameter,
        length: barrel,
      },
      { id: "tip", at: { part: "needle", align: { y: "max" } } },
      {
        id: "tail",
        at: {
          part: "stem",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}

type Dimension = AutoMovieArchetypeDart.Dimension;
