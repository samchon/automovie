import type {
  IAutoMovieBodyMeasure,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export interface IAerialInput {
  readonly parts: readonly IHumanAction.Part[];
  readonly entry: Frame;
  readonly velocity?: IAutoMovieVector3;
  readonly pushSeconds?: number;
  readonly performer?: string;
  readonly measure?: (name: keyof IAutoMovieBodyMeasure) => number | undefined;
  readonly station?: (entity: string, site?: string) => Frame | undefined;
}
