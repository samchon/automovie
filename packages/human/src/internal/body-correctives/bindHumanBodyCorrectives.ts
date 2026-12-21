import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TWIST_SEGMENTS } from "../body-rig/HUMAN_TWIST_SEGMENTS";
import type { IHumanTwistSegment } from "../body-rig/IHumanTwistSegment";
import type { IHumanBodyTemplateRegistration } from "../body-weights/IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";
import { shareHumanTemplateTriangle } from "../body-weights/shareHumanTemplateTriangle";
import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import { HUMAN_BODY_CORRECTIVES_SOMA } from "./HUMAN_BODY_CORRECTIVES_SOMA";
import type { IHumanBodyCorrectiveTemplate } from "./IHumanBodyCorrectiveTemplate";
import { fitHumanTemplateJoints } from "./fitHumanTemplateJoints";
import { readHumanBodyCorrectiveTemplate } from "./readHumanBodyCorrectiveTemplate";

const Q = AutoMovieGeometryQuaternion;

/**
 * Bind SOMA-X's corrective network to a Human's skin.
 *
 * The network reads the template's joints, each of which rides one of our
 * bones from its place in the registered rest pose. Each skin vertex takes the
 * displacement of its closest point on the registered template, as
 * `soma/geometry/barycentric_interp.py` `BarycentricInterpolator` (NVIDIA
 * SOMA-X 01ab5b5, Apache-2.0) carries a surface onto another. The template's
 * twist joints count as their segments, as in `soma/body/soma.py`
 * `_repose_public_bind_pose`.
 *
 * At the template surface the network gives the full displacement v.
 * Away from it the nearest point can jump across a fold. For a separation
 * d, minimize h² |u - v|² + d² |u|², where h is the registered template's
 * RMS edge length. This leaves the residual on the uncorrected skinned
 * point. A common sampling scale keeps the gain continuous across triangle
 * boundaries and invariant under a change of units.
 *
 * @param positions The skin's rest vertices, xyz triples in metres.
 * @param restBones The rest skeleton's resolved bones.
 * @param registration `HUMAN_BODY_WEIGHTS_SOMA` registered on that skeleton.
 * @param confidence Additional transfer confidence at a packed skin vertex.
 */
export function bindHumanBodyCorrectives(
  positions: ArrayLike<number>,
  restBones: readonly IAutoMovieResolvedBone[],
  registration: IHumanBodyTemplateRegistration,
  confidence?: (vertex: number, corners: Int32Array, shares: Float64Array) => number,
): IAutoMovieMeshSkinCorrectives {
  const rest: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map(
    restBones.map(
      (
        bone: IAutoMovieResolvedBone,
      ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [bone.bone, bone],
    ),
  );
  function restOf(bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone {
    const found: IAutoMovieResolvedBone | undefined = rest.get(bone);
    if (found === undefined)
      throw new Error(`The correctives read "${bone}", which the rest lacks.`);
    return found;
  }

  const { joints, folds, rows, network }: IHumanBodyCorrectiveTemplate =
    readHumanBodyCorrectiveTemplate(registration.template);
  const fitted: IAutoMovieQuaternion[] = fitHumanTemplateJoints(
    joints,
    rows,
    registration,
  );
  const bound: IAutoMovieQuaternion[] = joints.map(
    ({ rotation: [x, y, z, w] }: IHumanBodyWeightSource.IJoint) => ({
      x,
      y,
      z,
      w,
    }),
  );

  const { output }: IAutoMovieMeshSkinCorrectives.INetwork = network;
  const inputs: IAutoMovieMeshSkinCorrectives.IJoint[] =
    HUMAN_BODY_CORRECTIVES_SOMA.inputs.map(
      (input: number): IAutoMovieMeshSkinCorrectives.IJoint => {
        const j: number = folds[input]!;
        const p: number = joints[j]!.parent;
        if (p < 0) throw new Error("The correctives read the template's root.");
        const bone = joints[j]!.carrier as AutoMovieHumanoidBone;
        const parent = joints[p]!.carrier as AutoMovieHumanoidBone;
        // The joint's rotation from its parent, less the bind pose's.
        return {
          bone,
          parent,
          before: Q.multiply(
            Q.multiply(Q.inverse(bound[j]!), bound[p]!),
            Q.multiply(Q.inverse(fitted[p]!), restOf(parent).worldRotation),
          ),
          after: Q.multiply(Q.inverse(restOf(bone).worldRotation), fitted[j]!),
        };
      },
    );

  const reached: Uint8Array = new Uint8Array(rows.starts.length - 1);
  for (let k: number = 0; k < output.columns.length; k += 3)
    reached[output.columns[k]! / 3] = 1;
  const nearest: IHumanTongueLiningQuery.INearest = {
    triangle: 0,
    point: new Float64Array(3),
  };
  const corner: Int32Array = new Int32Array(3);
  const share: Float64Array = new Float64Array(3);
  const moved: number[] = [];
  const corners: number[] = [];
  const shares: number[] = [];
  const spacing2: number = meanSquaredEdge(registration);
  const precomputed = registration.nearest;
  for (let v: number = 0; 3 * v < positions.length; ++v) {
    const cachedTri: number =
      precomputed !== undefined && v < precomputed.triangles.length
        ? precomputed.triangles[v]!
        : -1;
    let distance: number;
    if (cachedTri >= 0) {
      distance = precomputed!.distances[v]!;
      nearest.triangle = cachedTri;
      const o: number = 3 * v;
      nearest.point[0] = precomputed!.points[o]!;
      nearest.point[1] = precomputed!.points[o + 1]!;
      nearest.point[2] = precomputed!.points[o + 2]!;
    } else {
      distance = registration.surface.queryWithin(
        positions[3 * v]!,
        positions[3 * v + 1]!,
        positions[3 * v + 2]!,
        Infinity,
        undefined,
        nearest,
      );
    }
    for (let k: number = 0; k < 3; ++k)
      corner[k] = registration.template.indices[3 * nearest.triangle + k]!;
    if (corner.every((c: number): boolean => reached[c] === 0)) continue;
    shareHumanTemplateTriangle(
      registration.positions,
      corner,
      nearest.point,
      share,
    );
    // Round the total once so the three archive shares cannot overshoot it.
    const total: number = Math.round(
      65_535 * spacing2 / (spacing2 + distance * distance) * (confidence?.(v, corner, share) ?? 1),
    );
    if (total === 0) continue;
    moved.push(v);
    corners.push(...corner);
    const second: number = Math.round(total * share[1]!);
    const third: number = Math.min(
      Math.round(total * share[2]!),
      total - second,
    );
    for (const part of [total - second - third, second, third])
      shares.push(part / 65_535);
  }

  return {
    network,
    joints: inputs,
    swings: HUMAN_TWIST_SEGMENTS.filter(
      (segment: IHumanTwistSegment): boolean => segment.carriesEnd,
    ).flatMap(
      (segment: IHumanTwistSegment): IAutoMovieMeshSkinCorrectives.ISwing[] =>
        (["left", "right"] as const).map(
          (side: "left" | "right"): IAutoMovieMeshSkinCorrectives.ISwing => {
            const bone = `${side}${segment.start}` as AutoMovieHumanoidBone;
            const start: IAutoMovieResolvedBone = restOf(bone);
            const end: IAutoMovieVector3 = restOf(
              `${side}${segment.tip}` as AutoMovieHumanoidBone,
            ).worldPosition;
            const { x, y, z }: IAutoMovieVector3 = Q.rotateVector(
              Q.inverse(start.worldRotation),
              {
                x: end.x - start.worldPosition.x,
                y: end.y - start.worldPosition.y,
                z: end.z - start.worldPosition.z,
              },
            );
            const length: number = Math.hypot(x, y, z);
            return {
              bone,
              parent: `${side}${segment.parent}` as AutoMovieHumanoidBone,
              axis: { x: x / length, y: y / length, z: z / length },
            };
          },
        ),
    ),
    turns: fitted.flatMap((turn: IAutoMovieQuaternion, j: number): number[] => {
      const { x, y, z, w }: IAutoMovieQuaternion = Q.normalize(
        Q.multiply(turn, Q.inverse(bound[j]!)),
      );
      return [x, y, z, w];
    }),
    moved: Uint32Array.from(moved),
    corners: Uint16Array.from(corners),
    shares: Float32Array.from(shares),
  };
}

/** Count each directed edge once per incident template triangle. */
function meanSquaredEdge(registration: IHumanBodyTemplateRegistration): number {
  const { positions, template: { indices } } = registration;
  let sum: number = 0;
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i % 3 === 2 ? i - 2 : i + 1]!;
    for (let axis: number = 0; axis < 3; ++axis) {
      const delta: number = positions[a + axis]! - positions[b + axis]!;
      sum += delta * delta;
    }
  }
  return sum / indices.length;
}
