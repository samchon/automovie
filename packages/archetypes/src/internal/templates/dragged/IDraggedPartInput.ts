import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { DraggedColored } from "./DraggedColored";
import type { DraggedDimension } from "./DraggedDimension";
import type { DraggedKind } from "./DraggedKind";
import type { IDraggedTines } from "./IDraggedTines";

export interface IDraggedPartInput
  extends Readonly<Partial<Record<DraggedDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly kind?: DraggedKind;
  readonly tines?: IDraggedTines;
  readonly colors?: Readonly<Partial<Record<DraggedColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
