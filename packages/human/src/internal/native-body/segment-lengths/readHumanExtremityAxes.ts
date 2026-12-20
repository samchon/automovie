import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieHumanSegmentLengthSpec,
} from "@automovie/interface";

import { humanSegmentFramePerpendicular } from "../../kinematics/segment-frame/humanSegmentFramePerpendicular";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import type { IHumanExtremityAxes } from "./IHumanExtremityAxes";

/**
 * Derive orthonormal longitudinal and transverse spread axes for the hand and
 * foot directly from a skeleton chain, local point table, and sole normal.
 *
 * Mathematical basis (`Derived`):
 * - Hand: longitudinal axis along wrist-to-3rd-MCP (`middle.proximal`),
 *   transverse axis orthogonalized from 5th-to-2nd-MCP (`index.proximal -
 *   pinky.proximal`) via Gram-Schmidt.
 * - Foot: longitudinal axis is `footEnd` projected perpendicular to the sole
 *   normal (`leg.fan.up`), and transverse axis is `bigtoe.proximal -
 *   littletoe.proximal` projected perpendicular to both sole normal and
 *   longitudinal axis, keeping foot spread strictly in the sole plane.
 */
export function readHumanExtremityAxes(
  chain: readonly IAutoMovieHumanSegmentJoint[],
  points: Readonly<Record<string, IAutoMovieHumanSegmentLengthSpec.IPlaced>>,
  directions: Readonly<Record<string, IAutoMovieHumanSegmentLengthSpec.IPlaced>>,
): IHumanExtremityAxes {
  function jointOffset(name: string): AutoMovieVector3Tuple {
    const found: IAutoMovieHumanSegmentJoint | undefined = chain.find(
      (j: IAutoMovieHumanSegmentJoint): boolean => j.name === name,
    );
    if (found === undefined)
      throw new Error("segment lengths: missing joint " + name);
    return found.offset;
  }
  const footUpEntry: IAutoMovieHumanSegmentLengthSpec.IPlaced | undefined =
    directions["leg.fan.up"];
  if (footUpEntry === undefined)
    throw new Error("segment lengths: missing direction leg.fan.up");
  const footEndEntry: IAutoMovieHumanSegmentLengthSpec.IPlaced | undefined =
    points["footEnd"];
  if (footEndEntry === undefined)
    throw new Error("segment lengths: missing point footEnd");

  const handAlong: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    jointOffset("middle.proximal"),
  );
  const handAcross: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(
    AutoMovieGeometrySolidVector.sub(
      jointOffset("index.proximal"),
      jointOffset("pinky.proximal"),
    ),
    handAlong,
  );
  const up: AutoMovieVector3Tuple = humanSegmentFrameUnit(footUpEntry.local);
  const footAlong: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(
    footEndEntry.local,
    up,
  );
  const footAcross: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(
    humanSegmentFramePerpendicular(
      AutoMovieGeometrySolidVector.sub(
        jointOffset("bigtoe.proximal"),
        jointOffset("littletoe.proximal"),
      ),
      up,
    ),
    footAlong,
  );
  return { hand: [handAlong, handAcross], foot: [footAlong, footAcross] };
}
