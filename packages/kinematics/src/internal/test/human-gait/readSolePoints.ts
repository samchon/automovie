import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IStanceFoot } from "../../human-gait/IStanceFoot";
import type { IStanceReference } from "../../human-gait/IStanceReference";
import type { IStanceSole } from "../../human-gait/IStanceSole";

/** Read the world places of a sole's heel, ball and toe, the toe on toes that bend at the ball. */
export function readSolePoints(
  reference: IStanceReference, foot: IStanceFoot, side: AutoMovieHumanSide, second: number,
): Record<"heel" | "ball" | "toe", IAutoMovieVector3> {
  const { ankle, toes }: IStanceSole = reference.foot(side, second);
  const sole: IAutoMovieRigidTransform = Rigid.prepareCompose(ankle)(
    Rigid.prepareRelative(foot.ankle)({ position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }));
  const world: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.preparePoint(sole);
  const bent: IAutoMovieVector3 = Q.rotateVector(Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-toes), V.subtract(foot.toe, foot.ball));
  return { heel: world(foot.heel), ball: world(foot.ball), toe: world(V.add(foot.ball, bent)) };
}
