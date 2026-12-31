import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanHelper } from "../skin-rig/IHumanHelper";
import { HUMAN_TWIST_SEGMENTS } from "./HUMAN_TWIST_SEGMENTS";
import type { IHumanTwistSegment } from "./IHumanTwistSegment";

const Q = AutoMovieGeometryQuaternion;

/**
 * Derive the twist helpers of a body's segments from its rest bones.
 *
 * Each helper stands on the line between its segment's two joints at its
 * fraction, and its rest X axis runs along that line
 * (`IHumanHelper.ISegmentTwist`). The helpers depend on the joints alone, so
 * they scale with the body.
 *
 * Source: the segments of NVIDIA SOMA-X (Apache-2.0) and how it aligns a joint at the bind.
 * SOMA-X projects the start joint's Y axis off the span, with its Z axis as the fallback. A
 * Human limb bone's Y axis runs along the limb, where SOMA-X's X does, so the X axis is
 * projected here and Z stays the fallback. A twist about the span does not depend on that
 * choice.
 *
 * A helper turns by its share of the twist alone and never by an angle of its own, so it
 * states no range.
 *
 * @reference [SOMA-X](https://github.com/NVlabs/SOMA-X): the twist joints aligned to
 * their segment
 * @param restBones The rest skeleton's resolved bones.
 * @param segments The segments that share their twist, one row each.
 * @returns The helpers in the order of the rows, which is the order of the palette.
 */
export function deriveHumanBodyRig(
  restBones: readonly IAutoMovieResolvedBone[],
  segments: readonly IHumanTwistSegment[] = HUMAN_TWIST_SEGMENTS,
): IHumanHelper[] {
  const rest: Map<string, IAutoMovieResolvedBone> = new Map(
    restBones.map(
      (
        bone: IAutoMovieResolvedBone,
      ): [string, IAutoMovieResolvedBone] => [bone.bone, bone],
    ),
  );
  function restOf(bone: string): IAutoMovieResolvedBone {
    const found: IAutoMovieResolvedBone | undefined = rest.get(bone);
    if (found === undefined)
      throw new Error(`deriveHumanBodyRig: the rest pose lacks "${bone}"`);
    return found;
  }
  return segments.flatMap((segment: IHumanTwistSegment): IHumanHelper[] => {
    const { start: bone, tip }: IHumanTwistSegment = segment;
    const start: IAutoMovieResolvedBone = restOf(bone);
    const end: IAutoMovieResolvedBone = restOf(tip);
    const span: AutoMovieVector3Tuple = [
      end.worldPosition.x - start.worldPosition.x,
      end.worldPosition.y - start.worldPosition.y,
      end.worldPosition.z - start.worldPosition.z,
    ];
    if (!(AutoMovieGeometrySolidVector.norm(span) > 0))
      throw new Error(
        `deriveHumanBodyRig: "${bone}" and "${tip}" rest at one place`,
      );
    const inverse: IAutoMovieQuaternion = Q.inverse(start.worldRotation);
    const reach: IAutoMovieVector3 = Q.rotateVector(inverse, {
      x: span[0],
      y: span[1],
      z: span[2],
    });
    const rotation: IAutoMovieQuaternion = alignSpan([
      reach.x,
      reach.y,
      reach.z,
    ]);
    const twist: Omit<IHumanHelper.ISegmentTwist, "fraction"> = {
      parent: segment.parent,
      end: segment.spreadsEnd ? tip : null,
      ...(segment.carriesEnd ? { carriesEnd: true } : {}),
    };
    return (segment.fractions ?? ENDS).map(
      (fraction: number, i: number): IHumanHelper => ({
        bone: `${bone}Twist${i + 1}`,
        parent: bone,
        rest: {
          translation: {
            x: fraction * reach.x,
            y: fraction * reach.y,
            z: fraction * reach.z,
          },
          rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        constraint: { flexion: null, abduction: null, twist: null },
        segmentTwist: { ...twist, fraction },
      }),
    );
  });
}

/** The helpers of a segment that states no places: one at each end. */
const ENDS: readonly number[] = [0, 1];

/** A frame in the start bone's axes whose X runs along a nonzero span. */
function alignSpan(span: AutoMovieVector3Tuple): IAutoMovieQuaternion {
  const x: AutoMovieVector3Tuple = unit(span);
  // The bone's X axis less its part along the span, else its Z axis's.
  const off: AutoMovieVector3Tuple = [
    1 - x[0] * x[0],
    -x[0] * x[1],
    -x[0] * x[2],
  ];
  const y0: AutoMovieVector3Tuple = unit(
    AutoMovieGeometrySolidVector.norm(off) > 1e-8 ? off : [-x[2] * x[0], -x[2] * x[1], 1 - x[2] * x[2]],
  );
  const z: AutoMovieVector3Tuple = unit(AutoMovieGeometrySolidVector.cross(x, y0));
  const y: AutoMovieVector3Tuple = unit(AutoMovieGeometrySolidVector.cross(z, x));
  return AutoMovieGeometryMath.quaternionFromBasis(
    { x: x[0], y: x[1], z: x[2] },
    { x: y[0], y: y[1], z: y[2] },
    { x: z[0], y: z[1], z: z[2] },
  );
}

function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const n: number = AutoMovieGeometrySolidVector.norm(a);
  return [a[0] / n, a[1] / n, a[2] / n];
}
