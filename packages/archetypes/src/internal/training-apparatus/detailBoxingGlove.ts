import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { dressModel } from "../detail-forms/dressModel";
import { turnedForm } from "../detail-forms/turnedForm";

/**
 * A stuffed glove: the fist swells between the sizes that its sections state and turns round
 * at the knuckles, a welt stands round the wrist and the cuff has a bound mouth and a strap.
 * The thumb is thickest at its middle. A part that gives under a blow keeps its plain form.
 */
export function detailBoxingGlove(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeBoxingGlove.Affordance, Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): typeof model {
  if (detail !== "high") return model;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const wrist = quantity<Dimension>("cuffShare");
  const knuckles = quantity<Dimension>("knuckles");
  /** Sections along local Z, each a share of the glove's width and height. */
  const padded = (
    length: Length,
    rows: readonly (readonly [at: number, size: Length, power: number])[],
  ) =>
    AutoMovieArchetypeSketch.sweep<Dimension>({
      correspondence: "parameter",
      spine: {
        points: [-0.5, 0.5].map((side) => ({
          x: 0,
          y: 0,
          z: scaled(side, length),
        })),
        normal: { x: 1, y: 0, z: 0 },
      },
      stations: rows.map(([at, size, power]) => {
        const half = (side: Length): Length => ({
          operator: "*",
          left: scaled(0.5, side),
          right: size,
        });
        return {
          at,
          section: {
            type: "superellipse",
            right: half(width),
            left: half(width),
            up: half(height),
            down: half(height),
            exponents: {
              upperRight: power,
              upperLeft: power,
              lowerLeft: power,
              lowerRight: power,
            },
          },
        };
      }),
    });
  /** The size a share of the way from one size to another. */
  const toward = (from: Length, to: Length, share: number): Length =>
    sum(from, scaled(share, difference(to, from)));
  const drawn = (id: string): boolean => model.parts.some(
    (part) => part.id === id && !part.yields,
  );
  return dressModel(model, detail, [
    [/^thumb$/, turnedForm([
      [0, 0], [0.24, 0, 0.034], [0.46, 0, 0.134], [0.66, 0, 0.294], [0.8, 0, 0.5], [0.89, 0, 0.75],
      [0.94, 0, 1.1], [1, 0.5], [0.94, 1, -1.1], [0.89, 1, -0.75], [0.8, 1, -0.5], [0.66, 1, -0.294],
      [0.46, 1, -0.134], [0.24, 1, -0.034], [0, 1],
    ])],
  ], () => [
    ...(drawn("fist") ? [{ part: "fist", form: padded(quantity<Dimension>("length"), [
      [0, wrist, 3], [0.03, toward(wrist, 1, 0.1), 3], [0.12, toward(wrist, 1, 0.45), 3], [0.24, toward(wrist, 1, 0.82), 3],
      [0.38, 1, 3.2], [0.56, 1, 3.2], [0.72, toward(1, knuckles, 0.2), 3], [0.86, toward(1, knuckles, 0.6), 2.8],
      [0.95, knuckles, 2.6], [0.985, scaled(0.8, knuckles), 2.5], [1, scaled(0.5, knuckles), 2.4],
    ]) }] : []),
    { part: "cuff", form: padded(quantity<Dimension>("cuff"), [
      [0, scaled(0.94, wrist), 3], [0.02, wrist, 3], [0.07, wrist, 3], [0.09, scaled(0.95, wrist), 3],
      [0.3, scaled(0.95, wrist), 3], [0.31, wrist, 3], [0.74, wrist, 3], [0.75, scaled(0.95, wrist), 3],
      [0.92, scaled(0.95, wrist), 3], [0.95, wrist, 3], [1, wrist, 3],
    ]) },
  ]);
}
type Dimension = AutoMovieArchetypeBoxingGlove.Dimension;

type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
