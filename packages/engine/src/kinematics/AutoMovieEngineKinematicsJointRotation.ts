import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import {
  decomposeJointRotationOnBasisKinematicsJointRotation,
} from "./internal/decomposeJointRotationOnBasisKinematicsJointRotation";
import {
  jointToQuaternionOnBasisKinematicsJointRotation,
} from "./internal/jointToQuaternionOnBasisKinematicsJointRotation";

/** Clinical joint rotation conversion on an admitted basis. */
export namespace AutoMovieEngineKinematicsJointRotation {
  /** Destination for the selected joint-ROM overshoot. */
  export interface IScore {
    /** Selected ROM overshoot in degrees, when present. */
    overshoot: number | undefined;
  }

  /** Compose a clinical joint record on one prepared basis. */
  export type IComposer = (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ) => IAutoMovieQuaternion;

  /** Read angles for a rotation on its admitted clinical basis. */
  export function decomposeJointRotationOnBasis(
    q: IAutoMovieQuaternion,
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
    domain?: IAutoMovieJointRotationDomain,
  ): IAutoMovieResolvedJointAngles {
    return decomposeJointRotationOnBasisKinematicsJointRotation.run(
      q,
      basis,
      frame,
      domain,
    );
  }

  /** Prepare the angles of any rotation on one admitted clinical basis. */
  export function prepareDecomposeJointRotation(
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
    domain?: IAutoMovieJointRotationDomain,
  ): (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
    return decomposeJointRotationOnBasisKinematicsJointRotation.prepare(
      basis,
      frame,
      domain,
    );
  }

  /** Decompose and write the selected ROM overshoot into the supplied record. */
  export function scoreDecomposedJointRotation(
    q: IAutoMovieQuaternion,
    basis: IAutoMovieJointAxes,
    frame: IAutoMovieRestFrame | undefined,
    domain: IAutoMovieJointRotationDomain | undefined,
    into: IScore,
  ): IAutoMovieResolvedJointAngles {
    return decomposeJointRotationOnBasisKinematicsJointRotation.scored(
      q,
      basis,
      frame,
      domain,
      into,
    );
  }

  /** Compose clinical joint angles into a quaternion on an admitted basis. */
  export function jointToQuaternionOnBasis(
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
  ): IAutoMovieQuaternion {
    return jointToQuaternionOnBasisKinematicsJointRotation.run(joint, basis, frame);
  }

  /** Prepare a composer for repeated angles on one fixed basis. */
  export function prepareJointToQuaternionOnBasis(
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
  ): IComposer {
    return jointToQuaternionOnBasisKinematicsJointRotation.prepare(basis, frame);
  }
}
