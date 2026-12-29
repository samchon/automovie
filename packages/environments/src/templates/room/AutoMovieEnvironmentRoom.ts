import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPieceRow,
} from "@automovie/interface";

import type { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import { declareFurnishedRoom } from "../../internal/templates/declareFurnishedRoom";

export namespace AutoMovieEnvironmentRoom {
  type Row<R> = R extends unknown ? Omit<R, "pieces"> & {
    readonly pieces: readonly AutoMovieEnvironmentFixture.IProps[];
  } : never;

  export interface IProps extends Omit<IAutoMovieEnvironmentFurnishing, "type" | "pieces" | "rows"> {
    readonly pieces?: readonly AutoMovieEnvironmentFixture.IProps[];
    readonly rows?: readonly Row<IAutoMovieEnvironmentPieceRow>[];
  }

  /** Furnish a room with independent pieces and repeated groups of supplied parts. */
  export function furnishedRoom(props: IProps): IAutoMovieEnvironmentFurnishing {
    return declareFurnishedRoom(props);
  }
}
