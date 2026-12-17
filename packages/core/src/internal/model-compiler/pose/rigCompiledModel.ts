import type {
  IAutoMovieAffordance,
  IAutoMovieArticulatedRig,
  IAutoMovieJoint,
  IAutoMovieJointCoupling,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { ARTICULATION_KINDS } from "../../affordance-admission/ARTICULATION_KINDS";
import { affordanceTravelRange } from "../../affordance-admission/affordanceTravelRange";
import { prepareRelative } from "../../rigid-transforms/rigidTransform/prepareRelative";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";

/** The link that no joint moves. */
export const MODEL_ROOT_LINK = "";

/**
 * A compiled model's joints as Core's articulated rig: one link for each joint,
 * named by it, at its frame.
 *
 * A turning kind is a revolute about `+Y`, a slider a prismatic along `+X` and a
 * pressed kind one along `-Y`, as `AutoMovieAffordanceKind` states them. A joint
 * hangs on the joint it rides, as a body of MuJoCo `da8449a12f` hangs on the
 * body that encloses it (`src/engine/engine_core_smooth.c`, `mj_kinematics1`).
 *
 * A pedal's plate stays level while its crank carries it round, so a link that
 * follows the crank backwards stands between the two. The turns cancel as
 * MuJoCo's joint equality with the coefficient -1 states them.
 */
export function rigCompiledModel(
  id: string,
  affordances: readonly IAutoMovieAffordance[],
): IAutoMovieArticulatedRig {
  const joints: Map<string, IAutoMovieAffordance> = new Map();
  for (const affordance of affordances)
    if (ARTICULATION_KINDS.includes(affordance.kind))
      joints.set(affordance.id, affordance);
  const bones: IAutoMovieArticulatedRig.IBone[] = [
    {
      bone: MODEL_ROOT_LINK,
      parent: null,
      rest: transform(MODEL_ORIGIN),
      joint: { type: "fixed" },
    },
  ];
  for (const joint of joints.values()) {
    const carrier: IAutoMovieAffordance | undefined =
      joint.rides === undefined ? undefined : joints.get(joint.rides);
    let parent: string = carrier?.id ?? MODEL_ROOT_LINK;
    let base: IAutoMovieRigidTransform =
      carrier === undefined ? MODEL_ORIGIN : frameOf(carrier);
    if (joint.kind === "pedal" && carrier?.kind === "crank") {
      const level: IAutoMovieRigidTransform = {
        position: joint.frame.translation,
        rotation: carrier.frame.rotation,
      };
      const bone: string = `${joint.id}/level`;
      bones.push({
        bone,
        parent,
        rest: transform(prepareRelative(base)(level)),
        joint: {
          type: "continuous",
          axis: { x: 0, y: 1, z: 0 },
          coupling: { type: "ratio", leader: carrier.id, ratio: -1 },
        },
      });
      parent = bone;
      base = level;
    }
    bones.push({
      bone: joint.id,
      parent,
      rest: transform(prepareRelative(base)(frameOf(joint))),
      joint: jointOf(joint),
    });
  }
  return { id, bones };
}

function jointOf(affordance: IAutoMovieAffordance): IAutoMovieJoint {
  const { minimum, maximum } = affordanceTravelRange(affordance);
  const coupling: { coupling?: IAutoMovieJointCoupling } =
    affordance.follows === undefined
      ? {}
      : { coupling: couple(affordance.follows) };
  const limit = {
    type: "range",
    min: minimum ?? -Infinity,
    max: maximum ?? Infinity,
  } as const;
  switch (affordance.kind) {
    case "slider":
      return {
        type: "prismatic",
        axis: { x: 1, y: 0, z: 0 },
        limit,
        ...coupling,
      };
    case "button":
    case "trigger":
    case "pedal":
      return {
        type: "prismatic",
        axis: { x: 0, y: -1, z: 0 },
        limit,
        ...coupling,
      };
    default: {
      const axis = { x: 0, y: 1, z: 0 };
      return minimum === null && maximum === null
        ? { type: "continuous", axis, ...coupling }
        : { type: "revolute", axis, limit, ...coupling };
    }
  }
}

function couple(
  follows: NonNullable<IAutoMovieAffordance["follows"]>,
): IAutoMovieJointCoupling {
  const reversible = { reversible: follows.reversible === true };
  return follows.type === "ratio"
    ? {
        type: "ratio",
        leader: follows.id,
        ratio: follows.ratio,
        ...reversible,
      }
    : {
        type: "table",
        leader: follows.id,
        points: follows.table.map((point) => ({ ...point })),
        ...reversible,
      };
}

function frameOf({ frame }: IAutoMovieAffordance): IAutoMovieRigidTransform {
  return { position: frame.translation, rotation: frame.rotation };
}

function transform(
  frame: IAutoMovieRigidTransform,
): IAutoMovieArticulatedRig.IBone["rest"] {
  return {
    translation: { ...frame.position },
    rotation: { ...frame.rotation },
    scale: { x: 1, y: 1, z: 1 },
  };
}
