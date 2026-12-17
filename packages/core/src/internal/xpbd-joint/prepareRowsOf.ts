import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";
import { rotationVectorLog } from "../physical-rotation-vector/rotationVectorLog";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { normalize as normalizeQuaternion } from "../rotation/quaternion/normalize";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { add as addVector3 } from "../vectors/vector3/add";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import type { IProjectXpbdJointTreeJointRows } from "./IProjectXpbdJointTreeJointRows";
import type { IProjectXpbdJointTreeTurnRow } from "./IProjectXpbdJointTreeTurnRow";
import type { IProjectXpbdJointTreeVisit } from "./IProjectXpbdJointTreeVisit";
import { inverseProjectXpbdJointTree } from "./inverseProjectXpbdJointTree";

/**
 * A joint's rows at the present poses: the three anchor rows; one row per
 * locked coordinate, always; one per free coordinate while it lies past one of
 * its bounds, MuJoCo's per-degree-of-freedom joint limit
 * (`mj_instantiateLimit`: the distance `side (range - q)`, instantiated below
 * its zero margin); and, for a swing-twist gate or a clinical swing-twist
 * limit, one row along the turn into it, as MuJoCo's ball-joint limit is one
 * row along the rotation's axis (the same function, lines 1349-1363). A
 * coordinate's row is its gradient in the joint's motion subspace: the dual of
 * the basis of its free directions (`readXpbdJointDirections`) completed by the
 * locked ones, so a step moves each coordinate by its own error and no other.
 */
export function prepareRowsOf(
  v: IProjectXpbdJointTreeVisit,
): () => () => IProjectXpbdJointTreeJointRows {
  const { joint, parent, child } = v;
  const { range } = joint.joint;
  const parentRotation: IAutoMovieQuaternion = joint.parentFrame().rotation;
  const childRotation: IAutoMovieQuaternion = joint.childFrame().rotation;
  const parentAnchor: IAutoMovieVector3 = joint.parentFrame().position;
  const childAnchor: IAutoMovieVector3 = joint.childFrame().position;
  return () => {
    const parentOffset: IAutoMovieVector3 =
      subtractVector3(parentAnchor, parent.centerOfMass);
    const childOffset: IAutoMovieVector3 =
      subtractVector3(childAnchor, child.centerOfMass);
    return (): IProjectXpbdJointTreeJointRows => {
      // The world anchor arms, from each body's centre of mass.
      const rp: IAutoMovieVector3 = rotateVectorQuaternion(
        parent.orientation,
        parentOffset,
      );
      const rc: IAutoMovieVector3 = rotateVectorQuaternion(
        child.orientation,
        childOffset,
      );
      const gap: IAutoMovieVector3 = subtractVector3(
        addVector3(parent.center, rp),
        addVector3(child.center, rc),
      );
      const base: IAutoMovieQuaternion = multiplyQuaternion(
        parent.orientation,
        parentRotation,
      );
      const relative: IAutoMovieQuaternion = normalizeQuaternion(
        multiplyQuaternion(
          inverseQuaternion(base),
          multiplyQuaternion(child.orientation, childRotation),
        ),
      );
      const boxed: IAutoMovieQuaternion = joint.project(relative);
      const e: IAutoMovieVector3 = rotationVectorLog(
        multiplyQuaternion(boxed, inverseQuaternion(relative)),
      );
      const turns: IProjectXpbdJointTreeTurnRow[] = [];
      if (range !== undefined) {
        const turn: number = lengthVector3(e);
        if (turn > 0)
          turns.push({
            local: scaleVector3(e, 1 / turn),
            value: turn,
          });
      } else {
        const angles: readonly number[] | undefined =
          joint.chart?.nearest(relative);
        const basis: IAutoMovieVector3[] = joint.directions(relative, angles);
        const dual: IAutoMovieVector3[] | null = inverseProjectXpbdJointTree(
          basis,
        );
        if (dual !== null)
          for (const [i, local] of dual.entries()) {
            const axis: AutoMovieCoreXpbdJoint.IAxis | undefined = joint.axes[i];
            if (axis !== undefined) {
              const { declared } = axis;
              const q: number | null = axis.coordinate(relative, angles);
              if (
                q === null ||
                (q >= declared.minimum &&
                q <= declared.maximum)
              )
                continue;
            }
            turns.push({ local, value: dotVector3(local, e) });
          }
      }
      if (joint.limit !== undefined) {
        const turned: IAutoMovieVector3 =
          rotationVectorLog(
            multiplyQuaternion(joint.limit(boxed), inverseQuaternion(boxed)),
          );
        const turn: number = lengthVector3(turned);
        if (turn > 0)
          turns.push({
            local: scaleVector3(turned, 1 / turn),
            value: turn,
          });
      }
      const normals: IAutoMovieVector3[] = turns.map(
        (turn: IProjectXpbdJointTreeTurnRow): IAutoMovieVector3 =>
          rotateVectorQuaternion(base, turn.local),
      );
      return {
        parent: [
          [1, 0, 0, 0, rp.z, -rp.y],
          [0, 1, 0, -rp.z, 0, rp.x],
          [0, 0, 1, rp.y, -rp.x, 0],
          ...normals.map((n: IAutoMovieVector3): number[] => [
            0,
            0,
            0,
            -n.x,
            -n.y,
            -n.z,
          ]),
        ],
        child: [
          [-1, 0, 0, 0, -rc.z, rc.y],
          [0, -1, 0, rc.z, 0, -rc.x],
          [0, 0, -1, -rc.y, rc.x, 0],
          ...normals.map((n: IAutoMovieVector3): number[] => [
            0,
            0,
            0,
            n.x,
            n.y,
            n.z,
          ]),
        ],
        right: [
          -gap.x,
          -gap.y,
          -gap.z,
          ...turns.map((turn: IProjectXpbdJointTreeTurnRow): number => turn.value),
        ],
      };
    };
  };
}
