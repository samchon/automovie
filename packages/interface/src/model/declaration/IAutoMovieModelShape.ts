import type { IAutoMovieBoxShape } from "../IAutoMovieBoxShape";
import type { IAutoMovieCapsuleShape } from "../IAutoMovieCapsuleShape";
import type { IAutoMovieConeShape } from "../IAutoMovieConeShape";
import type { IAutoMovieCylinderShape } from "../IAutoMovieCylinderShape";
import type { IAutoMovieMeshGeometry } from "../IAutoMovieMeshGeometry";
import type { IAutoMovieSphereShape } from "../IAutoMovieSphereShape";
import type { IAutoMovieModelShapeAssembly } from "./IAutoMovieModelShapeAssembly";
import type { IAutoMovieModelShapeBar } from "./IAutoMovieModelShapeBar";
import type { IAutoMovieModelShapeConvex } from "./IAutoMovieModelShapeConvex";
import type { IAutoMovieModelShapeDome } from "./IAutoMovieModelShapeDome";
import type { IAutoMovieModelShapeDrape } from "./IAutoMovieModelShapeDrape";
import type { IAutoMovieModelShapeEllipsoid } from "./IAutoMovieModelShapeEllipsoid";
import type { IAutoMovieModelShapeExtrusion } from "./IAutoMovieModelShapeExtrusion";
import type { IAutoMovieModelShapeFoliage } from "./IAutoMovieModelShapeFoliage";
import type { IAutoMovieModelShapeGrowth } from "./IAutoMovieModelShapeGrowth";
import type { IAutoMovieModelShapeLoft } from "./IAutoMovieModelShapeLoft";
import type { IAutoMovieModelShapeMasonry } from "./IAutoMovieModelShapeMasonry";
import type { IAutoMovieModelShapeNet } from "./IAutoMovieModelShapeNet";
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
import type { IAutoMovieModelShapeSweep } from "./IAutoMovieModelShapeSweep";
import type { IAutoMovieModelShapeTorus } from "./IAutoMovieModelShapeTorus";
import type { IAutoMovieModelShapeTrack } from "./IAutoMovieModelShapeTrack";
import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";

/**
 * The shape of a declared part, in the part's own frame and in metres.
 *
 * `strut`, `plate`, `oval`, `strap`, `drape`, `foliage`, `skin` and a scattered
 * `pattern` are laid by what they name, so no connection places them. `sweep`,
 * `revolution`, `net`, `track`, `sheet`, `growth`, `foliage`, `skin` and a
 * `pattern` that is scattered or copies one of these are drawn surfaces without
 * mass or collider. `assembly` places a whole declared model as one part. Every
 * other shape is a solid unless its element explicitly requests drawing only.
 * Never infer volume or collision geometry from an open drawing.
 */
export type IAutoMovieModelShape =
  | IAutoMovieMeshGeometry
  | IAutoMovieBoxShape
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
  | IAutoMovieModelShapeConvex
  | IAutoMovieModelShapeDome
  | IAutoMovieModelShapeEllipsoid
  | IAutoMovieModelShapeStone
  | IAutoMovieModelShapeExtrusion
  | IAutoMovieModelShapeLoft
  | IAutoMovieModelShapeMasonry
  | IAutoMovieModelShapeRing
  | IAutoMovieModelShapeTorus
  | IAutoMovieModelShapeTube
  | IAutoMovieModelShapeSweep
  | IAutoMovieModelShapeRevolution
  | IAutoMovieModelShapeNet
  | IAutoMovieModelShapeTrack
  | IAutoMovieModelShapeSheet
  | IAutoMovieModelShapeGrowth
  | IAutoMovieModelShapeFoliage
  | IAutoMovieModelShapePattern
  | IAutoMovieModelShapeSkin
  | IAutoMovieModelShapeAssembly;
