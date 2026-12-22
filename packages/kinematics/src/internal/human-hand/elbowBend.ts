import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { levelLimbPole } from "../human-action/levelLimbPole";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";

type Elbow = Extract<IHumanAction.Part, { type: "traceAlong" }>["props"]["elbow"];

/**
 * Where a declared elbow bends to for a wrist at a point, null for an elbow that
 * the body beneath or the ease of the joints decides.
 */
export function elbowBend(
  context: IGoalContext,
  elbow: Elbow,
  side: AutoMovieHumanSide,
  instant: Reader.IInstant,
  actor: Reader.ISubject,
  wrist: Vector,
): Vector | null {
  if (!elbow || elbow.type === "strain") return null;
  if (elbow.type === "pole") {
    const pole = goalFrame(context, elbow.target, instant, actor);
    return pole.success ? pole.value.position : null;
  }
  const upper = actor.bones?.[Index[`${side}UpperArm`]];
  const lower = actor.bones?.[Index[`${side}LowerArm`]];
  const hand = actor.bones?.[Index[`${side}Hand`]];
  if (!upper || !lower || !hand) return null;
  const shoulder: Vector = Rigid.preparePoint(actor.root)(upper.worldPosition);
  return levelLimbPole(shoulder, wrist, V.distance(upper.worldPosition, lower.worldPosition),
    V.distance(lower.worldPosition, hand.worldPosition), elbow.type === "level" ? shoulder.y : wrist.y,
    Q.rotateVector(actor.root.rotation, { x: side === "left" ? 1 : -1, y: 0, z: 0 }));
}
