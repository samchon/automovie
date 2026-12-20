import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export interface IRelease {
  readonly row: Reader.IAction;
  readonly props: Extract<IHumanAction.Part, { type: "custodyLaunch" }>["props"];
  readonly prop: string;
  readonly time: number;
  readonly frame: IAutoMovieRigidTransform;
}
