import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { IOarBuild } from "../../watercraft-geometry/IOarBuild";
import type { OarColored } from "../../watercraft-geometry/OarColored";
import type { OarPartDimension } from "../../watercraft-geometry/OarPartDimension";

type Bound = IAutoMovieModelDeclaration.IBind<number, string>;

/** What one oar in its lock takes beside its sizes. */
export interface IOarPartInput extends Partial<Record<OarPartDimension, Bound>> {
  /** How it is made, over the reference making. */
  readonly build?: Readonly<Partial<IOarBuild>>;
  /** What differs from the authored colors, as `#rrggbb`. */
  readonly colors?: Readonly<Partial<Record<OarColored, string>>>;
  /** High-detail forms by `loom`, `grip`, `blade` and the lock's bars. */
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
