import type { IAutoMovieEntity, IAutoMovieRigidTransform } from "@automovie/interface";

/** One rail vehicle's body and its occupied span along the track. */
export interface IRailCar<Link extends string> {
  /** The entity whose root takes this car's frame. */
  entity: IAutoMovieEntity<Link>;

  /** Track distance between the leading and trailing reference points, metres. */
  length: number;

  /** Track distance behind this car before the next one begins, metres. */
  gap?: number;

  /** The entity's root in the leading frame. Omit for a leading-point origin. */
  mount?: IAutoMovieRigidTransform;
}
