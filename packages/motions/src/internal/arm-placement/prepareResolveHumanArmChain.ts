import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadHumanArmJointRotation } from "../../internal/arm-trajectory/kinematics/prepareReadHumanArmJointRotation";
import { prepareSolveHumanArmShoulder } from "./prepareSolveHumanArmShoulder";

/**
 * Parent-first arm-chain forward kinematics for one set of coordinates.
 *
 * A distal correction can keep the resolved upper arm and elbow. The next
 * read continues at the forearm, as ozz LocalToModelJob resumes below the
 * retained parent (744eb9d9, src/animation/runtime/local_to_model_job.cc).
 *
 * Parameter setup: The unchanged arm rig metadata.
 * Returns: The stage of the current parent frame and optional completed
 * same-frame shoulder point. Its reader gives the nine arm coordinates' fresh
 * world joint positions and segment rotations, without probes.
 */
export function prepareResolveHumanArmChain(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): (at: IAutoMovieMotionHumanArmGeometry.IFrame) => IReadChain {
  const rest: IAutoMovieMotionHumanArmGeometry.ISetup["rest"] = setup.rest;
  const shoulder = prepareSolveHumanArmShoulder(setup);
  const lower = prepareReadHumanArmJointRotation(setup, setup.bones.lower);
  const hand = prepareReadHumanArmJointRotation(setup, setup.bones.hand);
  return (at: IAutoMovieMotionHumanArmGeometry.IFrame) => {
    const parent: IAutoMovieMotionHumanArmGeometry.IFrame["parent"] = at.parent;
    const origin: IAutoMovieVector3 =
      at.shoulder === undefined
        ? AutoMovieCoreVector3.add(
            parent.position,
            AutoMovieCoreQuaternion.rotateVector(
              parent.rotation,
              rest.upper.translation,
            ),
          )
        : at.shoulder;
    function upperAt(c: readonly number[]): IAutoMovieQuaternion {
      return AutoMovieCoreQuaternion.multiply(
        parent.rotation,
        AutoMovieCoreQuaternion.multiply(rest.upper.rotation, shoulder(c)),
      );
    }
    function elbowAt(upper: IAutoMovieQuaternion): IAutoMovieVector3 {
      return AutoMovieCoreVector3.add(
        origin,
        AutoMovieCoreQuaternion.rotateVector(upper, rest.lower.translation),
      );
    }
    function proximal(c: readonly number[]): IProximal {
      const upper: IAutoMovieQuaternion = upperAt(c);
      return { upper, elbow: elbowAt(upper) };
    }
    function forearm(c: readonly number[]): IAutoMovieQuaternion {
      return AutoMovieCoreQuaternion.multiply(
        rest.lower.rotation,
        lower([c[3]!, c[4]!, c[5]!]),
      );
    }
    function palm(c: readonly number[]): IAutoMovieQuaternion {
      return AutoMovieCoreQuaternion.multiply(
        rest.hand.rotation,
        hand([c[6]!, c[7]!, c[8]!]),
      );
    }
    function wristAt(
      elbow: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieVector3 {
      return AutoMovieCoreVector3.add(
        elbow,
        AutoMovieCoreQuaternion.rotateVector(rotation, rest.hand.translation),
      );
    }
    function compose(
      c: readonly number[],
      fixed?: IProximal,
      fixedLower?: IAutoMovieQuaternion,
      fixedHand?: IAutoMovieQuaternion,
    ): IChain {
      const wu: IAutoMovieQuaternion = fixed?.upper ?? upperAt(c);
      const pu: IAutoMovieVector3 = { x: origin.x, y: origin.y, z: origin.z };
      const wl: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        wu,
        fixedLower ?? forearm(c),
      );
      const pl: IAutoMovieVector3 = fixed?.elbow ?? elbowAt(wu);
      const wh: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        wl,
        fixedHand ?? palm(c),
      );
      const ph: IAutoMovieVector3 = wristAt(pl, wl);
      return {
        shoulder: pu,
        elbow: pl,
        upper: wu,
        lower: wl,
        wrist: ph,
        hand: wh,
      };
    }
    function prepareSwivel(c: readonly number[]): Swivel {
      const fixedLower: IAutoMovieQuaternion = forearm(c);
      const fixedHand: IAutoMovieQuaternion = palm(c);
      return (q: readonly number[]): IChain => compose(
        q,
        undefined,
        fixedLower,
        fixedHand,
      );
    }
    // MoveIt RobotState::updateLinkTransforms (5399d2990c18) updates only
    // descendants of the changed joint. Keep unchanged local rotations in
    // their original multiplication order, including the clinical clamps.
    function prepareDifference(c: readonly number[], base: IChain): Difference {
      const fixedLower: IAutoMovieQuaternion = forearm(c);
      const fixedHand: IAutoMovieQuaternion = palm(c);
      return (coordinate: number, step: number): IChain => {
        const q: number[] = [...c];
        q[coordinate] = q[coordinate]! + step;
        const { upper, elbow }: IProximal = coordinate < 3 ? proximal(q) : base;
        const rotation: IAutoMovieQuaternion = coordinate >= 6
          ? base.lower
          : AutoMovieCoreQuaternion.multiply(
              upper,
              coordinate < 3 ? fixedLower : forearm(q),
            );
        return {
          shoulder: base.shoulder,
          upper,
          elbow,
          lower: rotation,
          wrist: coordinate >= 6 ? base.wrist : wristAt(elbow, rotation),
          hand: AutoMovieCoreQuaternion.multiply(
            rotation,
            coordinate < 6 ? fixedHand : palm(q),
          ),
        };
      };
    }
    // A coordinate reader is also passed to Array.map. Keep its index and
    // source array out of the partial-chain arguments.
    function resolve(c: readonly number[]): IChain {
      return compose(c);
    }
    return Object.assign(resolve, {
      origin,
      upperAt,
      proximal,
      fromProximal: compose,
      prepareDifference,
      prepareSwivel,
    });
  };
}

type IChain = Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes">;

/** The coordinates and rotation upstream of forearm articulation. */
type IProximal = Pick<IChain, "elbow" | "upper">;

/** Move one coordinate from the same unperturbed iterate. */
type Difference = (coordinate: number, step: number) => IChain;

/** Move the shoulder with the distal angles held fixed. */
type Swivel = (q: readonly number[]) => IChain;

/** Close the chain from its coordinates or its unchanged proximal placement. */
interface IReadChain {
  (c: readonly number[]): IChain;

  /** The shoulder origin depends on the parent frame alone. */
  readonly origin: IAutoMovieVector3;

  /** Upper arm orientation without elbow or hand placement. */
  upperAt: (c: readonly number[]) => IAutoMovieQuaternion;

  /** Bind a swivel branch's projected elbow and wrist angles. */
  prepareSwivel: (c: readonly number[]) => Swivel;

  /** Resolve the upper arm and elbow before changing distal coordinates. */
  proximal: (c: readonly number[]) => IProximal;

  /** Finish the forearm and hand from the current frame's unchanged prefix. */
  fromProximal: (c: readonly number[], fixed: IProximal) => IChain;

  /** Bind an iterate and its resolved chain for forward differences. */
  prepareDifference: (c: readonly number[], base: IChain) => Difference;
}
