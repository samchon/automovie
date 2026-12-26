import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { roundSection } from "../container-geometry/roundSection";
import { turnedForm } from "../detail-forms/turnedForm";

type Dimension = AutoMovieArchetypeLure.Dimension;

/** One pin through the head whose domed ends are the two eyes. */
const EYES = turnedForm([[0.3, 0], [0.8, 0.03], [1, 0.08], [1, 0.92], [0.8, 0.97], [0.3, 1]]);

/** The body curved through the sections that its build states, with an eye on either side. */
export function drawLureBody(
  parts: IAutoMovieModelDeclaration<string, Dimension>["parts"],
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const length = quantity<Dimension>("length");
  const thickness = quantity<Dimension>("thickness");
  const eye = scaled<Dimension>(0.26, thickness);
  return parts.flatMap(({ id, shape }) => id === "body" && shape.type === "tube"
    ? [{ part: id, form: Sketch.group<Dimension>([
        { form: Sketch.loft<Dimension>(shape.stations.map(({ y, outer }) => roundSection<Dimension>(y, outer))) },
        {
          form: EYES<Dimension>({ size: { x: eye, y: scaled(0.9, thickness), z: eye } }) as ReturnType<typeof Sketch.revolve<Dimension>>,
          offset: { y: scaled(0.78, length) },
          turn: { z: 90 },
        },
      ]) }]
    : []);
}
