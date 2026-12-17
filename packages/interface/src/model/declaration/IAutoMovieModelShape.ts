import type { IAutoMovieBoxShape } from "../IAutoMovieBoxShape";
import type { IAutoMovieCapsuleShape } from "../IAutoMovieCapsuleShape";
import type { IAutoMovieConeShape } from "../IAutoMovieConeShape";
import type { IAutoMovieCylinderShape } from "../IAutoMovieCylinderShape";
import type { IAutoMovieSphereShape } from "../IAutoMovieSphereShape";
import type { IAutoMovieModelShapeAssembly } from "./IAutoMovieModelShapeAssembly";
import type { IAutoMovieModelShapeConvex } from "./IAutoMovieModelShapeConvex";
import type { IAutoMovieModelShapeExtrusion } from "./IAutoMovieModelShapeExtrusion";
import type { IAutoMovieModelShapeLoft } from "./IAutoMovieModelShapeLoft";
import type { IAutoMovieModelShapePath } from "./IAutoMovieModelShapePath";
import type { IAutoMovieModelShapeRevolution } from "./IAutoMovieModelShapeRevolution";
import type { IAutoMovieModelShapeRing } from "./IAutoMovieModelShapeRing";
import type { IAutoMovieModelShapeSkin } from "./IAutoMovieModelShapeSkin";
import type { IAutoMovieModelShapeStrut } from "./IAutoMovieModelShapeStrut";
import type { IAutoMovieModelShapeSweep } from "./IAutoMovieModelShapeSweep";
import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";

/**
 * The shape of a declared part, in the part's own frame and in metres.
 *
 * `sweep`, `revolution` and `skin` are drawn surfaces without mass or collider.
 * `assembly` places a whole declared model as one part. Every other shape is a
 * solid with both.
 */
export type IAutoMovieModelShape =
  | IAutoMovieBoxShape
  | IAutoMovieSphereShape
  | IAutoMovieCapsuleShape
  | IAutoMovieCylinderShape
  | IAutoMovieConeShape
  | IAutoMovieModelShapeStrut
  | IAutoMovieModelShapePath
  | IAutoMovieModelShapeConvex
  | IAutoMovieModelShapeExtrusion
  | IAutoMovieModelShapeLoft
  | IAutoMovieModelShapeRing
  | IAutoMovieModelShapeTube
  | IAutoMovieModelShapeSweep
  | IAutoMovieModelShapeRevolution
  | IAutoMovieModelShapeSkin
  | IAutoMovieModelShapeAssembly;
