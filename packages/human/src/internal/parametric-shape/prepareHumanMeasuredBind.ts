import type {
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieHumanSegmentLengthSpec,
} from "@automovie/interface";

import { AutoMovieHumanHipSupportPlacement } from "../kinematics/hip-support/AutoMovieHumanHipSupportPlacement";
import { humanSegmentFrameWorld } from "../kinematics/segment-frame/humanSegmentFrameWorld";
import type { IHumanExtremityAxes } from "../native-body/segment-lengths/IHumanExtremityAxes";
import { readHumanExtremityAxes } from "../native-body/segment-lengths/readHumanExtremityAxes";
import { readHumanSegmentLengths } from "../native-body/segment-lengths/readHumanSegmentLengths";
import { scaleHumanSegmentLengthChain } from "../native-body/segment-lengths/scaleHumanSegmentLengthChain";
import type { IHumanNativeShapeProvider } from "./IHumanNativeShapeProvider";

/**
 * Prepare a bind from a supplied parent-first chain and its local landmarks.
 * The original bone lengths and spread axes belong to that chain. Each edit
 * scales the original offsets, preserving the supplied rest rotations and
 * floor height, then composes the resulting joint frames.
 */
export function prepareHumanMeasuredBind(
  spec: IAutoMovieHumanSegmentLengthSpec,
): IHumanNativeShapeProvider["extractSkeleton"] {
  const axes: IHumanExtremityAxes = readHumanExtremityAxes(
    spec.chain,
    spec.points,
    spec.directions,
  );
  const reference: IAutoMovieHumanNativeFields["lengths"] =
    readHumanSegmentLengths(
      spec.chain,
      spec.points,
      spec.directions,
      spec.fingers,
      axes,
    );
  return (fields: IAutoMovieHumanNativeFields) => {
    const scaled: ReturnType<typeof scaleHumanSegmentLengthChain> =
      scaleHumanSegmentLengthChain(
        fields.lengths,
        reference,
        spec,
        spec.chain,
        undefined,
        undefined,
        axes,
      );
    const chain: readonly IAutoMovieHumanSegmentJoint[] =
      AutoMovieHumanHipSupportPlacement.place(fields, scaled.chain, "femur");
    return {
      chain,
      frames: humanSegmentFrameWorld(chain, (): undefined => undefined),
      local: scaled.local,
    };
  };
}
