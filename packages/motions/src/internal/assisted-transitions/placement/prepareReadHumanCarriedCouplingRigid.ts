import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingFit,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import type { IHumanCarriedCouplingRigidRead } from "./IHumanCarriedCouplingRigidRead";
import { prepareHumanCarriedCouplingPoseKey } from "./prepareHumanCarriedCouplingPoseKey";
import { prepareHumanCarriedCouplingPoseRegion } from "./prepareHumanCarriedCouplingPoseRegion";
import { prepareResolveHumanTrunk } from "../../trunk-pose/prepareResolveHumanTrunk";

/**
 * Place the borne key posture's resting region on the bearer's and fit its
 * turn to the row's hold places.
 * Parameter bearer: The bearer's body.
 * Parameter borne: The borne body.
 * Parameter row: The carry's row.
 * Parameter held: The borne region held by each hand, left then right.
 * Parameter keyBones: The borne key pose's bones; all of them when absent.
 * Returns: The reader, at the bearer's bones in the fitted stance at the origin,
 * the borne legs' three angles, degrees, the bearer's inclination in degrees and
 * fractional squat depth, and the rotation in degrees about the support normal
 * through the fixed resting point, of the placement and the borne key pose's
 * bones it was read on.
 */
export function prepareReadHumanCarriedCouplingRigid(
  bearer: IAutoMovieMotionHumanBody,
  borne: IAutoMovieMotionHumanBody,
  row: IAutoMovieMotionHumanCarried.IRow,
  held: readonly [
    AutoMovieHumanoidRegion | null,
    AutoMovieHumanoidRegion | null,
  ],
  keyBones: (
    posture: IAutoMovieMotionHumanPosture,
    joints?: IAutoMovieMotionHumanPosture["joints"],
  ) => IAutoMovieResolvedBones = prepareResolveHumanTrunk(borne),
): (
  theirs: IAutoMovieResolvedBones,
  legs: readonly [number, number, number],
  stance: IAutoMovieMotionHumanCarriedCouplingFit.IFit["stance"],
  swivel?: number,
) => IHumanCarriedCouplingRigidRead {
  const key: ReturnType<typeof prepareHumanCarriedCouplingPoseKey> =
    prepareHumanCarriedCouplingPoseKey(row);
  const arm: number = bearer.measure.upperArm + bearer.measure.forearm;
  const rise: IAutoMovieVector3 = { x: 0, y: (row.rise ?? 0) * arm, z: 0 };
  const resting: Region = prepareHumanCarriedCouplingPoseRegion(
    bearer,
    row.theirs,
  );
  const rested: Region = prepareHumanCarriedCouplingPoseRegion(borne, row.mine);
  function prepareHold(
    hold: IAutoMovieMotionHumanCarried.IHold | null,
    region: AutoMovieHumanoidRegion | null,
    out: number,
  ): readonly IHold[] {
    return hold === null || region === null
      ? []
      : [
          {
            theirs: prepareHumanCarriedCouplingPoseRegion(bearer, hold.region),
            mine: prepareHumanCarriedCouplingPoseRegion(borne, region),
            offset: {
              x: out * hold.offset.out * arm,
              y: hold.offset.up * arm,
              z: hold.offset.forward * arm,
            },
          },
        ];
  }
  const holds: readonly IHold[] = [
    ...prepareHold(row.holds[0] ?? null, held[0] ?? null, 1),
    ...prepareHold(row.holds[1] ?? null, held[1] ?? null, -1),
  ];
  const support: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
    bearer.surfaces.regions[row.theirs];
  const supported: number = AutoMovieEngineBoneIndex[support.bone];
  return (
    theirs: IAutoMovieResolvedBones,
    legs: readonly [number, number, number],
    stance: IAutoMovieMotionHumanCarriedCouplingFit.IFit["stance"],
    swivel: number = 0,
  ): IHumanCarriedCouplingRigidRead => {
    const keyed: IAutoMovieMotionHumanPosture = key(legs);
    const mine: IAutoMovieResolvedBones = keyBones(keyed);
    const restT: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      resting(theirs),
      rise,
    );
    const restB: IAutoMovieVector3 = rested(mine);
    const directions: IDirection[] = holds.map((hold: IHold): IDirection => {
      const target: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        hold.theirs(theirs),
        hold.offset,
      );
      return {
        mine: AutoMovieEngineVector3.subtract(hold.mine(mine), restB),
        theirs: AutoMovieEngineVector3.subtract(target, restT),
      };
    });

  // One direction cannot decide the full orientation.
    if (directions.length < 2) {
      const heading: IAutoMovieQuaternion = humanPostureHeading(keyed);
      for (const axis of [
        { x: arm, y: 0, z: 0 },
        { x: 0, y: 0, z: arm },
      ]) {
        const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          heading,
          axis,
        );
        directions.push({ mine: turned, theirs: turned });
      }
    }
    const registered: IAutoMovieQuaternion =
    AutoMovieEngineMath.prepareFitRigidMeshTransform(
      directions.flatMap((d: IDirection): number[] => mirrored(restB, d.mine)),
      Array.from(
        { length: 2 * directions.length },
        (_: unknown, i: number): number => i,
      ),
    )(
      directions.flatMap((d: IDirection): number[] =>
        mirrored(restT, d.theirs),
      ),
    ).rotation;
    const turn: IAutoMovieQuaternion =
    swivel === 0
      ? registered
      : AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.prepareAxisAngle(
              AutoMovieEngineQuaternion.rotateVector(
                theirs[supported]!.worldRotation,
                support.normal,
              ),
            )(swivel),
            registered,
          ),
        );
    const fit: IAutoMovieMotionHumanCarriedCouplingFit.IFit = {
      stance,
      legs,
      turn,
      place: (point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          restT,
          AutoMovieEngineQuaternion.rotateVector(
            turn,
            AutoMovieEngineVector3.subtract(point, restB),
          ),
        ),
    };
    return { fit, bones: mine };
  };
}

/**
 * A direction's two ends about an origin.
 */
function mirrored(origin: IAutoMovieVector3, d: IAutoMovieVector3): number[] {
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.add(origin, d);
  const b: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(origin, d);
  return [a.x, a.y, a.z, b.x, b.y, b.z];
}

type Region = ReturnType<typeof prepareHumanCarriedCouplingPoseRegion>;

/**
 * A hold: where the bearer describes it, the borne region held there and how
 * far off the described region it lies.
 */
interface IHold {
  theirs: Region;
  mine: Region;
  offset: IAutoMovieVector3;
}

/**
 * A direction from the resting point, on the borne body and on the bearer.
 */
interface IDirection {
  mine: IAutoMovieVector3;
  theirs: IAutoMovieVector3;
}
