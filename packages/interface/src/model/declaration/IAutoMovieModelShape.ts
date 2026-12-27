import type { IAutoMovieCapsuleShape } from "../IAutoMovieCapsuleShape";
import type { IAutoMovieConeShape } from "../IAutoMovieConeShape";
import type { IAutoMovieCylinderShape } from "../IAutoMovieCylinderShape";
import type { IAutoMovieMeshGeometry } from "../IAutoMovieMeshGeometry";
import type { IAutoMovieSphereShape } from "../IAutoMovieSphereShape";
import type { IAutoMovieModelShapeAssembly } from "./IAutoMovieModelShapeAssembly";
import type { IAutoMovieModelShapeBar } from "./IAutoMovieModelShapeBar";
import type { IAutoMovieModelShapeBlade } from "./IAutoMovieModelShapeBlade";
import type { IAutoMovieModelShapeBox } from "./IAutoMovieModelShapeBox";
import type { IAutoMovieModelShapeConvex } from "./IAutoMovieModelShapeConvex";
import type { IAutoMovieModelShapeDome } from "./IAutoMovieModelShapeDome";
import type { IAutoMovieModelShapeDrape } from "./IAutoMovieModelShapeDrape";
import type { IAutoMovieModelShapeEllipsoid } from "./IAutoMovieModelShapeEllipsoid";
import type { IAutoMovieModelShapeExtrusion } from "./IAutoMovieModelShapeExtrusion";
import type { IAutoMovieModelShapeLoft } from "./IAutoMovieModelShapeLoft";
import type { IAutoMovieModelShapeOval } from "./IAutoMovieModelShapeOval";
import type { IAutoMovieModelShapePath } from "./IAutoMovieModelShapePath";
import type { IAutoMovieModelShapePattern } from "./IAutoMovieModelShapePattern";
import type { IAutoMovieModelShapePlate } from "./IAutoMovieModelShapePlate";
import type { IAutoMovieModelShapeRevolution } from "./IAutoMovieModelShapeRevolution";
import type { IAutoMovieModelShapeRing } from "./IAutoMovieModelShapeRing";
import type { IAutoMovieModelShapeSheet } from "./IAutoMovieModelShapeSheet";
import type { IAutoMovieModelShapeSkin } from "./IAutoMovieModelShapeSkin";
import type { IAutoMovieModelShapeStone } from "./IAutoMovieModelShapeStone";
import type { IAutoMovieModelShapeStrap } from "./IAutoMovieModelShapeStrap";
import type { IAutoMovieModelShapeStrut } from "./IAutoMovieModelShapeStrut";
import type { IAutoMovieModelShapeTorus } from "./IAutoMovieModelShapeTorus";
import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";

/**
 * The shape of a declared part, in the part's own frame and in metres.
 *
 * `strut`, `plate`, `oval`, `strap`, `drape`, `skin` and a scattered `pattern`
 * are laid by what they name, so no connection places them. `revolution`,
 * `sheet`, `blade`, `skin` and a `pattern` that is scattered, has no element or
 * copies one of these are drawn surfaces without mass or collider, unless a part
 * states that it is `hollow` and gives its surface a mass. `assembly` places a whole declared model as one part. Every
 * other shape is a solid unless its element explicitly requests drawing only.
 * Never infer volume or collision geometry from an open drawing.
 */
export type IAutoMovieModelShape =
  | IAutoMovieMeshGeometry
  | IAutoMovieModelShapeBox
  | IAutoMovieSphereShape
  | IAutoMovieCapsuleShape
  | IAutoMovieCylinderShape
  | IAutoMovieConeShape
  | IAutoMovieModelShapeStrut
  | IAutoMovieModelShapePlate
  | IAutoMovieModelShapeOval
  | IAutoMovieModelShapeStrap
  | IAutoMovieModelShapeDrape
  | IAutoMovieModelShapePath
  | IAutoMovieModelShapeBar
  | IAutoMovieModelShapeBlade
  | IAutoMovieModelShapeConvex
  | IAutoMovieModelShapeDome
  | IAutoMovieModelShapeEllipsoid
  | IAutoMovieModelShapeStone
  | IAutoMovieModelShapeExtrusion
  | IAutoMovieModelShapeLoft
  | IAutoMovieModelShapeRing
  | IAutoMovieModelShapeTorus
  | IAutoMovieModelShapeTube
  | IAutoMovieModelShapeRevolution
  | IAutoMovieModelShapeSheet
  | IAutoMovieModelShapePattern
  | IAutoMovieModelShapeSkin
  | IAutoMovieModelShapeAssembly;
