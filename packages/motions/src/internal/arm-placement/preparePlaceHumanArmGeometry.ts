import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeHumanArmSurfaceProbe } from "../../internal/arm-contact/surface/placeHumanArmSurfaceProbe";

/**
 * Attach the existing axis and optional collider probes to a completed arm
 * chain. The chain must be the actual FK of this setup and instant's frame.
 * Parameter setup: The unchanged rig metadata and body measurements.
 * Parameter surface: Whether to include collider probes after the eight axis
 * probes.
 * Returns: The stage of the current frame carrying the fingertip and surface
 * probe offsets. Its reader gives the completed world joint positions and
 * segment rotations the same ordered world probes as full arm placement.
 */
export function preparePlaceHumanArmGeometry(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  surface: boolean,
): (
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
) => (
  chain: Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes">,
) => IAutoMovieMotionHumanArmGeometry.IPlaced {
  const { upperArmRadius, forearmRadius } = setup.body.measure;
  const between: number = (upperArmRadius + forearmRadius) / 2;
  const radii = {
    first: forearmRadius * 0.9,
    second: forearmRadius * 0.8,
    wrist: forearmRadius * 0.7,
    palm: forearmRadius * 0.6,
    tip: forearmRadius * 0.4,
  };
  return (at: IAutoMovieMotionHumanArmGeometry.IFrame) => {
    const { tip: fingertip } = at;
    const offsets: readonly IAutoMovieMotionHumanArmGeometry.IFrameProbe[] =
      surface ? at.surface : [];
    return (
      chain: Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes">,
    ): IAutoMovieMotionHumanArmGeometry.IPlaced => {
      const {
        shoulder: pu,
        elbow: pl,
        upper: wu,
        lower: wl,
        wrist: ph,
        hand: wh,
      }: Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes"> = chain;
      const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        ph,
        AutoMovieEngineQuaternion.rotateVector(wh, fingertip),
      );
      const upperProbe = AutoMovieEngineVector3.prepareLerp(pu, pl);
      const lowerProbe = AutoMovieEngineVector3.prepareLerp(pl, ph);
      const handProbe = AutoMovieEngineVector3.prepareLerp(ph, tip);
      const probes: (readonly [IAutoMovieVector3, number])[] = [
        [upperProbe(0.5), upperArmRadius],
        [upperProbe(0.8), between],
        [pl, forearmRadius],
        [lowerProbe(1 / 3), radii.first],
        [lowerProbe(2 / 3), radii.second],
        [ph, radii.wrist],
        [handProbe(0.5), radii.palm],
        [tip, radii.tip],
      ];
      for (let i: number = 0; i < offsets.length; ++i)
        probes.push([placeHumanArmSurfaceProbe(chain, offsets[i]!), 0]);
      return {
        probes,
        shoulder: pu,
        elbow: pl,
        upper: wu,
        lower: wl,
        wrist: ph,
        hand: wh,
      };
    };
  };
}
