import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelEdge,
  IAutoMovieModelShapeExtrusion,
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import { declarePlateBetween } from "../../internal/primitives/plate/declarePlateBetween";
import { declarePlatePart } from "../../internal/primitives/plate/declarePlatePart";
import type { AutoMovieArchetypeOutline } from "./AutoMovieArchetypeOutline";
import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";

/** Flat plates, cut from an outline in local X and Y and thickened along Z. */
export namespace AutoMovieArchetypePlate {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  type Point =
    | readonly [Measure, Measure, Measure]
    | IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;
  type End =
    | Point
    | IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;

  /** A plate extruded along Z from its back face to its front face. */
  export interface IPart extends IAutoMovieArchetypeSolid {
    readonly outline: AutoMovieArchetypeOutline.Ring;
    readonly holes?: readonly AutoMovieArchetypeOutline.Ring[];
    readonly rectangularHoles?: readonly IAutoMovieModelDeclaration.IBind<
      IAutoMovieModelShapeExtrusion.IRectangle,
      string
    >[];
    readonly holeGrid?: IAutoMovieModelDeclaration.IBind<
      IAutoMovieModelShapeExtrusion.IHoleGrid,
      string
    >;
    readonly thickness: Measure;
    readonly edge?: IAutoMovieModelDeclaration.IBind<IAutoMovieModelEdge, string>;
    /** Face that carries the mount. `"back"` when absent. */
    readonly by?: "back" | "front";
  }

  /** A flat board running between two local points or anchors. */
  export interface IBetween extends IAutoMovieArchetypeSolid {
    readonly from: End;
    readonly to: End;
    readonly width: Measure;
    readonly thickness: Measure;
    /** Direction its width lies along. */
    readonly across?: Point;
  }

  /** Declare a plate from an outline, with optional openings and worked edges. */
  export function part(input: IPart): IAutoMoviePartLeaf {
    return declarePlatePart(input);
  }

  /** Declare a flat board between two local points or anchors. */
  export function between(input: IBetween): IAutoMoviePartLeaf {
    return declarePlateBetween(input);
  }
}
