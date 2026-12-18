import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A wrist pose and the conversion of wrist-local motion into grip coordinates. */
export interface IWristAttachment {
  wrist: IAutoMovieRigidTransform;
  displacement(wristLocal: IAutoMovieRigidTransform): IAutoMovieRigidTransform;
}
