import type {
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { declareWorkLine } from "../../internal/templates/declareWorkLine";

export namespace AutoMovieEnvironmentWorkLine {
  export interface IStation {
    readonly cell: IAutoMoviePartSpace.IChildFramed | IAutoMoviePartSpace.IChildPlaced;
    /** Port of this station where the load waits for the next transfer. */
    readonly wait: string;
  }

  export interface IProps {
    readonly id: string;
    readonly load: IAutoMoviePartSpace.IChildCommon;
    readonly stations: readonly [IStation, IStation, ...IStation[]];
  }

  /** Stand a load at the first waiting port and link consecutive handovers in order. */
  export function compose(props: IProps): IAutoMoviePartSpace {
    return declareWorkLine(props);
  }
}
