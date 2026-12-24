import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieEffector,
  IAutoMovieEntity,
  IAutoMovieVector3,
  IAutoMovieQuaternion as Rotation,
} from "@automovie/interface";

import { prepareLimbIK } from "../limb-ik/prepareLimbIK";
import { prepareClinicalLimb } from "./prepareClinicalLimb";

// As in prepareStrideLimb, the distal links retain their bind rotations.
// The original knee supplies a pole in the rest bend plane.
export function prepareStandingLeg(
  rest: IAutoMovieEntity.IPosed,
  foot: IAutoMovieEffector,
  entity: IAutoMovieEntity,
) {
  const { chain, id } = foot;
  const offset: number = chain.length === 5 ? 1 : 0;
  if (![2, 4, 5].includes(chain.length) || chain.at(-1) !== foot.link)
    return null;
  const upper: string = chain[offset]!;
  const lower: string = chain[offset + 1]!;
  const top: Frame = rest.links[upper]!;
  const knee: Frame = rest.links[lower]!;
  const sole: IAutoMovieVector3 = rest.effectors[id]!.position;
  const first = V.subtract(knee.position, top.position);
  const second = V.subtract(sole, knee.position);
  const solver = prepareLimbIK(first, second);
  const clinical = prepareClinicalLimb(entity, rest, foot);
  const pole = V.cross(V.add(first, second), V.cross(first, second));
  if (!solver.success || !(V.length(pole) > 0)) return null;
  function local(turn: Rotation, basis: Rotation): Rotation {
    return Q.multiply(Q.multiply(Q.inverse(basis), turn), basis);
  }
  return (
    body: Frame,
    offset: IAutoMovieVector3,
    links: Record<string, Rotation>,
  ): void => {
    const target = V.add(sole, offset);
    target.y = offset.y;
    const relative = Q.rotateVector(
      Q.inverse(body.rotation),
      V.subtract(target, body.position),
    );
    if (clinical) {
      const residual = clinical(relative, links);
      if (residual) throw new RangeError("Unreachable standing contact for " +
        foot.id + " within clinical ranges. Remaining distance " + V.length(residual) + " m.");
      return;
    }
    const point = V.subtract(relative, top.position);
    const fit = solver.solve({ point, pole, twistRadians: 0, weight: 1 });
    if (!fit.success || fit.limited || fit.reachError > 0)
      throw new RangeError("Unreachable standing contact for " + id + ". Requested " + V.length(point) +
        " m from the joint, allowed [" + solver.minimum + ", " + solver.maximum + "] m.");
    links[upper] = local(fit.upper, top.rotation);
    links[lower] = local(fit.lower, knee.rotation);
  };
}
