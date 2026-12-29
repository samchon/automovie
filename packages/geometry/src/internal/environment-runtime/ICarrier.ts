import type {
  IAutoMovieEnvironmentCarrierCar,
  IAutoMovieEnvironmentCarrierStop,
  IAutoMovieModelProducts,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ICarrierCourse } from "./ICarrierCourse";
import type { ICarrierEdge } from "./ICarrierEdge";
import type { IEnvironmentInput } from "./IEnvironmentInput";

/** A carrier as it is read before it is placed. */
export interface ICarrier {
  readonly course: ICarrierCourse;
  readonly cars: readonly ICarrier.ICar[];
  readonly stops: readonly ICarrier.IStop[];

  /** The ids that are taken in the entry. */
  readonly names: Set<string>;
}

export namespace ICarrier {
  export interface ICar {
    readonly car: IAutoMovieEnvironmentCarrierCar;
    readonly model: IEnvironmentInput.IModel;

    /** The model with its joints open. */
    readonly opened: IEnvironmentInput.IModel;

    /** The model in the frame that runs on the way. */
    readonly offset: IAutoMovieRigidTransform;

    /** Its box with its joints at rest, and the one of both states. */
    readonly closed: IAutoMovieModelProducts.IExtent;
    readonly box: IAutoMovieModelProducts.IExtent;
  }

  export interface IStop {
    readonly stop: IAutoMovieEnvironmentCarrierStop;

    /** The cars that stop here, at least one. */
    readonly served: ReadonlyMap<ICar, ICarrierEdge>;
    readonly edge: ICarrierEdge;

    /** The edge in the frame that runs on the way. */
    readonly carried: IAutoMovieRigidTransform;
  }
}
