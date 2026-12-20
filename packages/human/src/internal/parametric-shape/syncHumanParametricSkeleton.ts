import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieVector3Tuple,
  IAutoMovieBone,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "../skin-rig/IHumanDerivedSkinRig";
import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import { deriveHumanSkinSkeleton } from "../skin-rig/deriveHumanSkinSkeleton";
import type { IHumanParametricSkeletonUpdate } from "./IHumanParametricSkeletonUpdate";

/**
 * Derive updated humanoid bone rest transforms and clinical rest frames from
 * live anatomical segment frames without re-rigging or re-binding skin weights
 * (#5154).
 *
 * When `baseFrames` is supplied, the jaw `pivot`, `incisor`, and `facialJaw`
 * landmarks are transported rigidly with the `head` segment frame (mapping
 * neutral head local coordinates into the updated head frame in metres) so
 * changing trunk or neck height carries the jaw joint and facial jaw landmark
 * seamlessly with the cranium. Registered joint axes, channel rotations and
 * displacements follow the same change of basis. Passing `frames === baseFrames`
 * leaves the jaw rig bit-identical.
 *
 * @param frames Live anatomical segment frames in millimetres.
 * @param jaw Neutral jaw rig (pivot and incisor in metres).
 * @param baseFrames Optional neutral segment frames for rigid jaw transport.
 * @param skeletonId Optional skeleton identifier (default `"human-realistic"`).
 * @param leftFrames Independent left eye and limb frames in world millimetres.
 */
export function syncHumanParametricSkeleton(
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  jaw: IHumanJawRig,
  baseFrames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  skeletonId: string = "human-realistic",
  leftFrames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
): IHumanParametricSkeletonUpdate {
  const effectiveJaw: IHumanJawRig = transportJawWithHead(
    jaw,
    baseFrames?.get("head"),
    frames.get("head"),
  );
  const derived: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    effectiveJaw,
    skeletonId,
    leftFrames,
  );
  const restTransforms: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieTransform>
  > = {};
  for (const bone of derived.skeleton.bones as readonly IAutoMovieBone[])
    restTransforms[bone.bone] = bone.rest;
  return {
    skeleton: derived.skeleton,
    restTransforms,
    restFrames: derived.restFrames,
    jointAxes: derived.jointAxes,
    jaw: effectiveJaw,
  };
}

function transportJawWithHead(
  jaw: IHumanJawRig,
  baseHead: IAutoMovieHumanSegmentFrame | undefined,
  nextHead: IAutoMovieHumanSegmentFrame | undefined,
): IHumanJawRig {
  if (
    baseHead === undefined ||
    nextHead === undefined ||
    baseHead === nextHead
  )
    return jaw;
  const moved: IHumanJawRig = {
    ...jaw,
    pivot: mapPointAcrossFrames(jaw.pivot, baseHead, nextHead),
    incisor: mapPointAcrossFrames(jaw.incisor, baseHead, nextHead),
    facialJaw: mapPointAcrossFrames(jaw.facialJaw, baseHead, nextHead),
  };
  if (jaw.registration === undefined) return moved;
  const { axes, metric } = jaw.registration;
  const direction = (v: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
    V.combine([
      [V.dot(v, baseHead.axes[0]), nextHead.axes[0]],
      [V.dot(v, baseHead.axes[1]), nextHead.axes[1]],
      [V.dot(v, baseHead.axes[2]), nextHead.axes[2]],
    ]);
  const forward: AutoMovieVector3Tuple = direction(axes[0]);
  moved.registration =
    { axes: [forward, direction(axes[1]), direction(axes[2])], metric };
  moved.headTurn = Math.atan2(forward[1], forward[0]) * (180 / Math.PI);
  moved.channels = jaw.channels.map((
    channel: IHumanJawRig.IChannel,
  ): IHumanJawRig.IChannel => {
    const [x, y, z, w] = channel.rotation;
    // Conjugating a rotation by a changed frame preserves its scalar part.
    return {
      ...channel,
      rotation: [...direction([x, y, z]), w],
      residual: direction(channel.residual),
      incisorShift: direction(channel.incisorShift),
    };
  });
  return moved;
}

function mapPointAcrossFrames(
  pointMetres: AutoMovieVector3Tuple,
  fromMm: IAutoMovieHumanSegmentFrame,
  toMm: IAutoMovieHumanSegmentFrame,
): AutoMovieVector3Tuple {
  const dx: number = pointMetres[0] - fromMm.origin[0] / 1000;
  const dy: number = pointMetres[1] - fromMm.origin[1] / 1000;
  const dz: number = pointMetres[2] - fromMm.origin[2] / 1000;
  const [fx, fy, fz] = fromMm.axes;
  const lx: number = dx * fx[0] + dy * fx[1] + dz * fx[2];
  const ly: number = dx * fy[0] + dy * fy[1] + dz * fy[2];
  const lz: number = dx * fz[0] + dy * fz[1] + dz * fz[2];
  const [tx, ty, tz] = toMm.axes;
  return [
    toMm.origin[0] / 1000 + lx * tx[0] + ly * ty[0] + lz * tz[0],
    toMm.origin[1] / 1000 + lx * tx[1] + ly * ty[1] + lz * tz[1],
    toMm.origin[2] / 1000 + lx * tx[2] + ly * ty[2] + lz * tz[2],
  ];
}
