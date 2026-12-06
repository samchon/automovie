import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameHeading } from "../../reference-frames/humanFrameHeading";
import type { IHumanCarriedCouplingFitRead } from "./IHumanCarriedCouplingFitRead";
import { prepareHumanCarriedCouplingPoseRegion } from "./prepareHumanCarriedCouplingPoseRegion";

/**
 * A borne body pitched forward over its supports. The key's rigid registration
 * turns the borne body until its held regions point at the bearer's hands, and
 * a straddling ride on the shoulders came out leaning back about 20 degrees,
 * its centre of mass behind its seat, the rearmost of its supports. No share of
 * weight among supports all ahead of the centre can hold it (the shares' centre
 * must lie under the centre of mass). Where a straddling body, off its feet,
 * has its centre behind every support, the whole borne body is pitched forward
 * about the rearmost one, by the angle that brings the centre over it, in
 * closed form: the centre's lever about that point in the bearer's sagittal
 * plane, turned until its forward reach is nil. A body already over its
 * supports is left as the fit put it.
 * Parameter borne: The borne body.
 * Parameter row: The carry's row.
 * Parameter held: The borne regions the bearer's hands hold.
 * Returns: The reader, at the fitted key, its placement and both bodies' key
 * bones, of the key, pitched forward when the centre lies behind every support.
 */
export function prepareHumanCarriedPitch(
  borne: IAutoMovieMotionHumanBody,
  row: IAutoMovieMotionHumanCarried.IRow,
  held: readonly [
    AutoMovieHumanoidRegion | null,
    AutoMovieHumanoidRegion | null,
  ],
): (read: IHumanCarriedCouplingFitRead) => IHumanCarriedCouplingFitRead {
  // Only a straddling ride is off its feet; a body walking beside its helper
  // stands on its own feet, which bear what its contacts on the helper do not.
  if (row.straddles !== true)
    return (read: IHumanCarriedCouplingFitRead): IHumanCarriedCouplingFitRead =>
      read;
  // The regions that support the borne body.
  const regions: AutoMovieHumanoidRegion[] = [row.mine, ...held].filter(
    (
      region: AutoMovieHumanoidRegion | null,
    ): region is AutoMovieHumanoidRegion => region !== null,
  );
  const placers: ReturnType<typeof prepareHumanCarriedCouplingPoseRegion>[] =
    regions.map(
      (
        region: AutoMovieHumanoidRegion,
      ): ReturnType<typeof prepareHumanCarriedCouplingPoseRegion> =>
        prepareHumanCarriedCouplingPoseRegion(borne, region),
    );
  const massCentre: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
    borne.massModel,
  );
  return (read: IHumanCarriedCouplingFitRead): IHumanCarriedCouplingFitRead => {
    const chest: IAutoMovieResolvedBone | undefined =
    read.theirs[AutoMovieEngineBoneIndex.chest];
    if (chest === undefined) return read;

  // The bearer's forward and left across the floor.
    const yaw: number = (humanFrameHeading(chest.worldRotation) * Math.PI) / 180;
    const forward: IAutoMovieVector3 = {
      x: Math.sin(yaw),
      y: 0,
      z: Math.cos(yaw),
    };
    const left: IAutoMovieVector3 = {
      x: Math.cos(yaw),
      y: 0,
      z: -Math.sin(yaw),
    };

  // The supports where the fit places them, and the borne centre of mass.
    const supports: IAutoMovieVector3[] = placers.map(
    (placer: ReturnType<typeof prepareHumanCarriedCouplingPoseRegion>): IAutoMovieVector3 =>
      read.fit.place(placer(read.mine)),
  );
    const centre: IAutoMovieVector3 = read.fit.place(massCentre(read.mine));
    const rearmost: IAutoMovieVector3 = supports.reduce(
    (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.dot(b, forward) <
      AutoMovieEngineVector3.dot(a, forward)
        ? b
        : a,
  );
    const lever: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      centre,
      rearmost,
    );
    const out: number = AutoMovieEngineVector3.dot(lever, forward);
    if (out >= 0 || lever.y <= 0) return read;

  // Pitch forward about the rearmost support, about the bearer's left: the
  // turn that carries up toward forward until the centre's reach is nil.
    const degrees: number = (Math.atan2(-out, lever.y) * 180) / Math.PI;
    const turn: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(left)(degrees);
    const { place }: IHumanCarriedCouplingFitRead["fit"] = read.fit;
    return {
      ...read,
      fit: {
        ...read.fit,
        turn: AutoMovieEngineQuaternion.multiply(turn, read.fit.turn),
        place: (point: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            rearmost,
            AutoMovieEngineQuaternion.rotateVector(
              turn,
              AutoMovieEngineVector3.subtract(place(point), rearmost),
            ),
          ),
      },
    };
  };
}
