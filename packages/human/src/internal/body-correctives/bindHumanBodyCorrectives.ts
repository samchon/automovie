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
import { HUMAN_BODY_WEIGHTS_SOMA } from "../body-weights/HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyTemplateRegistration } from "../body-weights/IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightBinding } from "../body-weights/IHumanBodyWeightBinding";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";
import { transferHumanTemplateVertices } from "../body-weights/transferHumanTemplateVertices";
import { HUMAN_BODY_CORRECTIVES_SOMA } from "./HUMAN_BODY_CORRECTIVES_SOMA";
import type { IHumanBodyCorrectiveTemplate } from "./IHumanBodyCorrectiveTemplate";
import { fitHumanTemplateJoints } from "./fitHumanTemplateJoints";
import { measureHumanTemplateScales } from "./measureHumanTemplateScales";
import { readHumanBodyCorrectiveTemplate } from "./readHumanBodyCorrectiveTemplate";

const Q = AutoMovieGeometryQuaternion;

/**
 * Bind SOMA-X's corrective network to a Human's skin.
 *
 * The network reads the template's joints, each of which rides one of our
 * bones from its place in the registered rest pose. Each skin vertex takes the
 * template's displacements as it takes its weights
 * (`transferHumanTemplateVertices`). At rest the template's twist joints turn
 * with their segments, as in NVIDIA SOMA-X (01ab5b5, Apache-2.0)
 * `soma/body/soma.py` `_repose_public_bind_pose`. In a pose the twist helpers
 * that carry the skin turn them. They grow with the limb
 * (`measureHumanTemplateScales`).
 *
 * @param skin The skin of the weight transfer.
 * @param restBones The rest skeleton's resolved bones.
 * @param registration `HUMAN_BODY_WEIGHTS_SOMA` registered on that skeleton
 *   and laid on the skin.
 */
export function bindHumanBodyCorrectives(
  skin: IHumanBodyWeightBinding,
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

  const slots: readonly IHumanBodyWeightSource.IJoint[] =
    HUMAN_BODY_WEIGHTS_SOMA.joints;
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
  const { vertices, rows: followed }: ReturnType<
    typeof transferHumanTemplateVertices
  > = transferHumanTemplateVertices(skin, registration, reached);
  const moved: number[] = [];
  const starts: number[] = [0];
  const columns: number[] = [];
  const values: number[] = [];
  skin.coincident.forEach((first: number, v: number): void => {
    // Round the running sum, so the shares add up to at most one.
    let sum: number = 0;
    let written: number = 0;
    const start: number = followed.starts[first]!;
    for (let k: number = start; k < start + followed.counts[first]!; ++k) {
      const slot: number = followed.slots[k]!;
      if (slot === vertices.length) continue;
      sum += PARTS * followed.weights[k]!;
      const parts: number = Math.round(sum) - written;
      if (parts === 0) continue;
      written += parts;
      columns.push(vertices[slot]!);
      values.push((parts * (65_535 / PARTS)) / 65_535);
    }
    if (written === 0) return;
    moved.push(v);
    starts.push(columns.length);
  });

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
    turns: folds.flatMap((j: number): number[] => {
      const { x, y, z, w }: IAutoMovieQuaternion = Q.normalize(
        Q.multiply(fitted[j]!, Q.inverse(bound[j]!)),
      );
      return [x, y, z, w];
    }),
    scales: measureHumanTemplateScales(slots, registration),
    carriers: slots.map(({ carrier }: IHumanBodyWeightSource.IJoint) => carrier),
    moved: Uint32Array.from(moved),
    places: {
      starts: Uint32Array.from(starts),
      columns: Uint32Array.from(columns),
      values: Float32Array.from(values),
    },
  };
}

/**
 * Parts of one that a share comes in: the largest divisor of the archive's
 * 65,535 that keeps a thousandth. A row's vertices lie within a few edges of
 * each other, so half a part of what separates their displacements stays
 * within hundredths of a millimetre, and the far tail of the smoothing, two
 * thirds of all entries, falls away.
 */
const PARTS: number = 1285;
