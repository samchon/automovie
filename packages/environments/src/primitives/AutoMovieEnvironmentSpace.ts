import type {
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { declareSpace } from "../internal/primitives/declareSpace";

export namespace AutoMovieEnvironmentSpace {
  /** The same cell at each named position, with optional replacements by key. */
  export interface ICells extends IAutoMoviePartSpace.IChildCommon {
    readonly keys: readonly string[];
    readonly byKey?: IAutoMoviePartSpace.IChildRepeat["byKey"];
  }

  export type IProps = Pick<IAutoMoviePartSpace, "id" | "places" | "layout" | "children">;

  /** Place parts and child spaces in a shared frame over an optional layout. */
  export function compose(props: IProps): IAutoMoviePartSpace {
    return declareSpace(props);
  }
}
