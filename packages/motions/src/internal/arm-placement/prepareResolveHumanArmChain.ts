import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
        ? AutoMovieEngineVector3.add(
            parent.position,
            AutoMovieEngineQuaternion.rotateVector(
              parent.rotation,
              rest.upper.translation,
            ),
          )
        : at.shoulder;
    function upperAt(c: readonly number[]): IAutoMovieQuaternion {
      return AutoMovieEngineQuaternion.multiply(
        parent.rotation,
        AutoMovieEngineQuaternion.multiply(rest.upper.rotation, shoulder(c)),
      );
    }
    function elbowAt(upper: IAutoMovieQuaternion): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        origin,
        AutoMovieEngineQuaternion.rotateVector(upper, rest.lower.translation),
      );
    }
    function proximal(c: readonly number[]): IProximal {
      const upper: IAutoMovieQuaternion = upperAt(c);
      return { upper, elbow: elbowAt(upper) };
    }
    function resolve(c: readonly number[], fixed?: IProximal): IChain {
      const wu: IAutoMovieQuaternion = fixed?.upper ?? upperAt(c);
      const pu: IAutoMovieVector3 = { x: origin.x, y: origin.y, z: origin.z };
      const wl: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        wu,
        AutoMovieEngineQuaternion.multiply(
          rest.lower.rotation,
          lower([c[3]!, c[4]!, c[5]!]),
        ),
      );
      const pl: IAutoMovieVector3 = fixed?.elbow ?? elbowAt(wu);
      const wh: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        wl,
        AutoMovieEngineQuaternion.multiply(
          rest.hand.rotation,
          hand([c[6]!, c[7]!, c[8]!]),
        ),
      );
      const ph: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        pl,
        AutoMovieEngineQuaternion.rotateVector(wl, rest.hand.translation),
      );
      return {
        shoulder: pu,
        elbow: pl,
        upper: wu,
        lower: wl,
        wrist: ph,
        hand: wh,
      };
    }
    return Object.assign(resolve, { proximal, fromProximal: resolve });
  };
}

type IChain = Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes">;

/** The coordinates and rotation upstream of forearm articulation. */
type IProximal = Pick<IChain, "elbow" | "upper">;

/** Close the chain from its coordinates or its unchanged proximal placement. */
interface IReadChain {
  (c: readonly number[]): IChain;

  /** Resolve the upper arm and elbow before changing distal coordinates. */
  proximal: (c: readonly number[]) => IProximal;

  /** Finish the forearm and hand from the current frame's unchanged prefix. */
  fromProximal: (c: readonly number[], fixed: IProximal) => IChain;
}
