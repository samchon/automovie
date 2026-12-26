import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { piecedForm } from "../detail-forms/piecedForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { bladeForm } from "../stage-prop-geometry/bladeForm";

type Dimension = AutoMovieArchetypeProjectile.Dimension;

/** A socket that carries a point with four hollow sides. */
const POINT = piecedForm(
  {
    dress: turnedForm([[0, 0], [0.94, 0], [1, 0.06], [1, 0.16], [0.94, 0.22], [0.7, 1], [0, 1]]),
    size: [0.72, 0.34, 0.72],
    at: [0, -0.33, 0],
  },
  {
    dress: bladeForm(0.36, [
      [0, 0.44, 0.44], [0.1, 0.9, 0.9], [0.16, 1, 1], [0.4, 0.82, 0.82], [0.7, 0.44, 0.44], [1, 0.03, 0.03],
    ]),
    size: [1, 0.74, 1],
    at: [0, 0.13, 0],
  },
);

/** The head of a bolt or of an arrow that has one. */
export function drawProjectileHead(): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension> {
  const height = quantity<Dimension>("head");
  const width = quantity<Dimension>("headWidth");
  return {
    part: "head",
    form: POINT<Dimension>({ size: { x: width, y: height, z: width }, middle: scaled(0.5, height) }),
  };
}
