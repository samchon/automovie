import type { IHumanInteractionMeshSideSide } from "./IHumanInteractionMeshSideSide";
import type { IHumanInteractionMeshStepRow } from "./IHumanInteractionMeshStepRow";
import type { IInteractionMeshAnchorAxis } from "./IInteractionMeshAnchorAxis";
import type { IInteractionMeshBone } from "./IInteractionMeshBone";
import type { IInteractionMeshBoneRead } from "./IInteractionMeshBoneRead";
import type { IInteractionMeshContactAxis } from "./IInteractionMeshContactAxis";
import type { IInteractionMeshEvaluation } from "./IInteractionMeshEvaluation";
import type { IInteractionMeshLaplace } from "./IInteractionMeshLaplace";
import type { IInteractionMeshModel } from "./IInteractionMeshModel";
import { INTERACTION_MESH_ANCHOR } from "./INTERACTION_MESH_ANCHOR";
import { INTERACTION_MESH_CONTACT } from "./INTERACTION_MESH_CONTACT";
import type { InteractionMeshEvaluate } from "./InteractionMeshEvaluate";
import { prepareHumanInteractionMeshSideGradient } from "./prepareHumanInteractionMeshSideGradient";
import { prepareHumanInteractionMeshSideValue } from "./prepareHumanInteractionMeshSideValue";

/**
 * The deformation's two readers.
 *
 * @param laplace The Laplacian rows.
 * @param bones The bones.
 * @param contacts Each contact's axes.
 * @param anchors Each fixed point's axes.
 * @param sides The recorded sides.
 * @param nearBelow The altitude below which a side is near its barrier.
 * @returns The energy reader and the model reader at a deformation.
 */
export function prepareInteractionMeshEvaluate(
  laplace: readonly IInteractionMeshLaplace[],
  bones: readonly IInteractionMeshBone[],
  contacts: readonly IInteractionMeshContactAxis[],
  anchors: readonly IInteractionMeshAnchorAxis[],
  sides: readonly IHumanInteractionMeshSideSide[],
  nearBelow: number,
): InteractionMeshEvaluate {
  const values: readonly ReturnType<
    typeof prepareHumanInteractionMeshSideValue
  >[] = sides.map(
    (
      side: IHumanInteractionMeshSideSide,
    ): ReturnType<typeof prepareHumanInteractionMeshSideValue> =>
      prepareHumanInteractionMeshSideValue(side),
  );
  const gradients: readonly ReturnType<
    typeof prepareHumanInteractionMeshSideGradient
  >[] = sides.map(
    (
      side: IHumanInteractionMeshSideSide,
    ): ReturnType<typeof prepareHumanInteractionMeshSideGradient> =>
      prepareHumanInteractionMeshSideGradient(side),
  );
  return {
    energy: (
      x: Float64Array,
      penalty: number,
      stiffness: number,
      near: readonly (number | undefined)[],
    ): IInteractionMeshEvaluation => {
      let energy: number = 0;
      let barrier: number = 0;
      let worst: number = 0;
      for (const { read, goal } of laplace) {
        const residual: number = read(x) - goal;
        energy += (residual * residual) / 2;
      }
      for (const bone of bones) {
        const { miss }: IInteractionMeshBoneRead = bone.read(x);
        worst = Math.max(worst, Math.abs(miss));
        energy += (penalty * miss * miss) / 2;
      }
      for (const { a, b, offset } of contacts) {
        const miss: number = x[a]! - x[b]! - offset;
        worst = Math.max(worst, Math.abs(miss));
        energy += (penalty * miss * miss) / 2;
      }
      for (const { index, target } of anchors) {
        const miss: number = x[index[0]]! - target;
        worst = Math.max(worst, Math.abs(miss));
        energy += (penalty * miss * miss) / 2;
      }
      let flipped: number = 0;
      let closing: boolean = false;
      for (const [place, side] of sides.entries()) {
        const altitude: number = values[place]!(x);
        if (altitude < nearBelow && altitude < (near[place] ?? -Infinity))
          closing = true;
        if (altitude <= 0) ++flipped;
        else if (altitude < side.activation) {
          const log: number = Math.log(altitude / side.activation);
          const gap: number = altitude - side.activation;
          barrier -= gap * gap * log;
        }
      }
      return {
        energy: flipped === 0 ? energy + stiffness * barrier : Infinity,
        barrier,
        worst,
        flipped,
        closing,
      };
    },
    model: (
      x: Float64Array,
      penalty: number,
      stiffness: number,
    ): IInteractionMeshModel => {
      let energy: number = 0;
      let barrier: number = 0;
      let worst: number = 0;
      const terms: IHumanInteractionMeshStepRow[] = [];
      for (const { read, goal, index, coef } of laplace) {
        const residual: number = read(x) - goal;
        energy += (residual * residual) / 2;
        terms.push({ index, coef, slope: residual, curvature: 1 });
      }
      for (const bone of bones) {
        const { dx, dy, dz, length, miss }: IInteractionMeshBoneRead = bone.read(x);
        worst = Math.max(worst, Math.abs(miss));
        const unit: readonly number[] =
          length > 0 ? [dx / length, dy / length, dz / length] : [0, 1, 0];
        energy += (penalty * miss * miss) / 2;
        terms.push({
          index: bone.index,
          coef: [unit[0]!, unit[1]!, unit[2]!, -unit[0]!, -unit[1]!, -unit[2]!],
          slope: penalty * miss,
          curvature: penalty,
        });
      }
      for (const { a, b, offset, index } of contacts) {
        const miss: number = x[a]! - x[b]! - offset;
        worst = Math.max(worst, Math.abs(miss));
        energy += (penalty * miss * miss) / 2;
        terms.push({
          index,
          coef: INTERACTION_MESH_CONTACT,
          slope: penalty * miss,
          curvature: penalty,
        });
      }
      for (const { index, target } of anchors) {
        const miss: number = x[index[0]]! - target;
        worst = Math.max(worst, Math.abs(miss));
        energy += (penalty * miss * miss) / 2;
        terms.push({
          index,
          coef: INTERACTION_MESH_ANCHOR,
          slope: penalty * miss,
          curvature: penalty,
        });
      }
      let flipped: number = 0;
      const near: (number | undefined)[] = [];
      for (const [place, side] of sides.entries()) {
        const altitude: number = values[place]!(x);
        if (altitude < nearBelow) near[place] = altitude;
        if (altitude <= 0) ++flipped;
        else if (altitude < side.activation) {
          const log: number = Math.log(altitude / side.activation);
          const gap: number = altitude - side.activation;
          barrier -= gap * gap * log;

          // The positive term of the barrier's projected Hessian is the
          // rank-one curvature along the altitude's exact gradient.
          const ratio: number = gap / altitude;
          terms.push({
            ...gradients[place]!(x),
            slope: -stiffness * gap * (2 * log + ratio),
            curvature: stiffness * (-2 * log - 4 * ratio + ratio * ratio),
          });
        }
      }
      return {
        evaluation: {
          energy: flipped === 0 ? energy + stiffness * barrier : Infinity,
          barrier,
          worst,
          flipped,
          closing: false,
        },
        terms,
        near,
      };
    },
  };
}
