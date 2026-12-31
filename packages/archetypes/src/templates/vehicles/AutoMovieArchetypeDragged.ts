import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { DRAGGED_COLORS } from "../../internal/templates/dragged/DRAGGED_COLORS";
import { DRAGGED_CONSTRAINTS } from "../../internal/templates/dragged/DRAGGED_CONSTRAINTS";
import { DRAGGED_KINDS } from "../../internal/templates/dragged/DRAGGED_KINDS";
import { DRAGGED_LIMITS } from "../../internal/templates/dragged/DRAGGED_LIMITS";
import { DRAGGED_REFERENCE } from "../../internal/templates/dragged/DRAGGED_REFERENCE";
import { DRAGGED_UNITS } from "../../internal/templates/dragged/DRAGGED_UNITS";
import type { DraggedColored } from "../../internal/templates/dragged/DraggedColored";
import type { DraggedDimension } from "../../internal/templates/dragged/DraggedDimension";
import type { DraggedKind } from "../../internal/templates/dragged/DraggedKind";
import type { IDraggedTines } from "../../internal/templates/dragged/IDraggedTines";
import { declareDraggedPart } from "../../internal/templates/dragged/declareDraggedPart";

/** A load dragged along the ground toward `+Z` (`plough`, `harrow`, `log`, `sledge`). */
export namespace AutoMovieArchetypeDragged {
  export type Kind = DraggedKind;
  export type Colored = DraggedColored;
  export type Dimension = DraggedDimension;
  export type ITines = IDraggedTines;
  export type Affordance = "coupling" | "leftGrip" | "rightGrip" | "share" | "inside";

  export const KINDS: readonly Kind[] = DRAGGED_KINDS;
  export const COLORS: Readonly<Record<Colored, string>> = DRAGGED_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = DRAGGED_UNITS;
  export const REFERENCE: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = DRAGGED_REFERENCE;
  export const LIMITS: Readonly<Record<Kind, NonNullable<IAutoMovieModelDraw<Dimension>["limits"]>>> = DRAGGED_LIMITS;
  export const CONSTRAINTS: Readonly<Record<Kind, readonly IAutoMovieModelConstraint<Dimension>[]>> = DRAGGED_CONSTRAINTS;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly kind?: Kind;
    readonly tines?: ITines;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDraggedPart(params);
  }
}
