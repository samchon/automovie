import type {
  IAutoMovieRigidTransform,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export interface IRelease {
  readonly row: Reader.IAction;
  readonly props: Extract<IHumanAction.Part, { type: "custodyLaunch" }>["props"];
  readonly prop: string;
  readonly time: number;
  readonly frame: IAutoMovieRigidTransform;
  /** The film second at which a hand takes the prop again; open when absent. */
  readonly caught?: number;
}
