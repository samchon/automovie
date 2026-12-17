import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TWIST_SEGMENTS } from "../body-rig/HUMAN_TWIST_SEGMENTS";
import type { IHumanTwistSegment } from "../body-rig/IHumanTwistSegment";
import { HUMAN_BODY_WEIGHTS_SOMA } from "../body-weights/HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyTemplateRegistration } from "../body-weights/IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightRows } from "../body-weights/IHumanBodyWeightRows";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";
import { foldHumanBodyWeightRows } from "../body-weights/foldHumanBodyWeightRows";
import { shareHumanTemplateTriangle } from "../body-weights/shareHumanTemplateTriangle";
import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import { HUMAN_BODY_CORRECTIVES_SOMA } from "./HUMAN_BODY_CORRECTIVES_SOMA";
import { decodeHumanBodyCorrectiveSource } from "./decodeHumanBodyCorrectiveSource";
import { fitHumanTemplateJoints } from "./fitHumanTemplateJoints";

const Q = AutoMovieCoreQuaternion;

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
 * @param positions The skin's rest vertices, xyz triples in metres.
 * @param restBones The rest skeleton's resolved bones.
 * @param registration `HUMAN_BODY_WEIGHTS_SOMA` registered on that skeleton.
 */
export function bindHumanBodyCorrectives(
  positions: ArrayLike<number>,
  restBones: readonly IAutoMovieResolvedBone[],
  registration: IHumanBodyTemplateRegistration,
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

  // The template's joints without its twist joints, which fold into segments.
  const { joints: source }: IHumanBodyWeightSource = HUMAN_BODY_WEIGHTS_SOMA;
  const kept: number[] = [];
  const folds: number[] = source.map(
    ({ carrier }: IHumanBodyWeightSource.IJoint, i: number): number =>
      /Twist\d$/u.test(carrier) ? -1 : kept.push(i) - 1,
  );
  source.forEach(({ parent }: IHumanBodyWeightSource.IJoint, i: number): void => {
    if (folds[i] === -1) folds[i] = folds[parent]!;
  });
  const joints: IHumanBodyWeightSource.IJoint[] = kept.map(
    (i: number): IHumanBodyWeightSource.IJoint => ({
      ...source[i]!,
      parent: folds[source[i]!.parent] ?? -1,
    }),
  );
  const rows: IHumanBodyWeightRows = foldHumanBodyWeightRows(
    registration.template.joints,
    folds,
  );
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

  const { hidden, output } = decodeHumanBodyCorrectiveSource(
    HUMAN_BODY_CORRECTIVES_SOMA,
  );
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
  for (let v: number = 0; 3 * v < positions.length; ++v) {
    registration.surface.queryWithin(
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
      Infinity,
      undefined,
      nearest,
    );
    for (let k: number = 0; k < 3; ++k)
      corner[k] = registration.template.indices[3 * nearest.triangle + k]!;
    if (corner.every((c: number): boolean => reached[c] === 0)) continue;
    shareHumanTemplateTriangle(
      registration.positions,
      corner,
      nearest.point,
      share,
    );
    moved.push(v);
    corners.push(...corner);
    shares.push(...share);
  }

  return {
    network: {
      vertices: reached.length,
      hidden,
      output,
      blend: {
        starts: rows.starts,
        columns: Uint32Array.from(rows.slots),
        values: rows.weights,
      },
    },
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
    // Both stand upright, so a uniform scale of the body is that of its height.
    scale:
      measureHeight(registration.positions) /
      measureHeight(registration.template.positions),
    moved: Uint32Array.from(moved),
    corners: Uint16Array.from(corners),
    shares: Float32Array.from(shares),
  };
}

/** The extent of xyz triples along Y. */
function measureHeight(positions: ArrayLike<number>): number {
  let low: number = Infinity;
  let high: number = -Infinity;
  for (let i: number = 1; i < positions.length; i += 3) {
    low = Math.min(low, positions[i]!);
    high = Math.max(high, positions[i]!);
  }
  return high - low;
}
