import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { prepareDecomposeJointRotationOnBasis } from "../../internal/kinematics/joint-rotation/prepareDecomposeJointRotationOnBasis";
import { prepareJointToQuaternionOnBasis as prepareJointToQuaternionOnBasisOwner } from "../../internal/kinematics/joint-rotation/prepareJointToQuaternionOnBasis";
import { prepareScoreDecomposedJointRotation as prepareScoreDecomposedJointRotationOwner } from "../../internal/kinematics/joint-rotation/prepareScoreDecomposedJointRotation";

/** Clinical joint rotation conversion on an admitted basis. */
export namespace AutoMovieGeometryKinematicsJointRotation {
  /** Angles read off a rotation, with their chart choice's own score. */
  export interface IScore {
    /** The angles read. */
    angles: IAutoMovieResolvedJointAngles;

    /** Selected ROM overshoot in degrees, when present. */
    overshoot: number | undefined;
  }

  /** Compose a clinical joint record on one prepared basis. */
  export type IComposer = (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ) => IAutoMovieQuaternion;

  /**
   * Prepare the reading of any quaternion on one admitted basis, frame and
   * domain.
   */
  export function prepareDecomposeJointRotation(
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
    domain?: IAutoMovieJointRotationDomain,
  ): (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
    return prepareDecomposeJointRotationOnBasis(basis, frame, domain);
  }

  /**
   * Prepare the same decomposition with the ROM overshoot its chart choice
   * scored for the reading it returns: the gate's own sum
   * (`prepareJointRomOvershoot`) of the returned angles under the domain's
   * constraint, which a caller ranking the reading by that sum need not scan
   * again. Undefined where the choice scored no such sum: no domain or a null
   * constraint, or a constraint gated by swing and twist, whose readings are
   * ranked by its box alone.
   * @param basis Orthonormal clinical axis basis, as `normalizeJointAxes`
   * returns it.
   * @param frame Rest frame lifting rest-relative angles to clinical ones.
   * @param domain Bone and resolved ROM that choose among equivalent charts.
   * @returns The reader of a bone-local articulation rotation, unit length
   * expected: the angles `prepareDecomposeJointRotation`'s reader returns and
   * the overshoot, degrees, or undefined.
   */
  export function prepareScoreDecomposedJointRotation(
    basis: IAutoMovieJointAxes,
    frame: IAutoMovieRestFrame | undefined,
    domain: IAutoMovieJointRotationDomain | undefined,
  ): (q: IAutoMovieQuaternion) => IScore {
    return prepareScoreDecomposedJointRotationOwner(basis, frame, domain);
  }

  /**
   * Prepare a composer for changing clinical coordinates on the same admitted
   * basis and frame: the three axes' directions and lengths are read once, and
   * each call converts the coordinates and composes them in the basis's order.
   * Every result is a fresh quaternion.
   */
  export function prepareJointToQuaternionOnBasis(
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
  ): IComposer {
    return prepareJointToQuaternionOnBasisOwner(basis, frame);
  }
}
