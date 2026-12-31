import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { roundSection } from "../container-geometry/roundSection";

type Dimension = AutoMovieArchetypeLure.Dimension;

/** One pin through the head whose domed ends are the two eyes: shares of its radius and of its length. */
const EYES = [
  [0.3, 0],
  [0.8, 0.03],
  [1, 0.08],
  [1, 0.92],
  [0.8, 0.97],
  [0.3, 1],
] as const;

/** The body curved through the sections that its build states, with an eye on either side. */
export function drawLureBody(
  parts: IAutoMovieModelDeclaration<string, Dimension>["parts"],
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const length = quantity<Dimension>("length");
  const thickness = quantity<Dimension>("thickness");
  return parts.flatMap(({ id, shape }) =>
    id === "body" && shape.type === "tube"
      ? [
          {
            part: id,
            form: AutoMovieArchetypeSketch.group<Dimension>([
              {
                form: AutoMovieArchetypeSketch.loft<Dimension>(
                  shape.stations.map(({ y, outer }) =>
                    roundSection<Dimension>(y, outer),
                  ),
                ),
              },
              {
                form: AutoMovieArchetypeSketch.revolve<Dimension>(
                  EYES.map(([across, along]) => ({
                    x: scaled(scaled<never>(0.13, across), thickness),
                    y: scaled(scaled<never>(0.9, difference<never>(along, 0.5)), thickness),
                  })),
                ),
                offset: { y: scaled(0.78, length) },
                turn: { z: 90 },
              },
            ]),
          },
        ]
      : [],
  );
}
