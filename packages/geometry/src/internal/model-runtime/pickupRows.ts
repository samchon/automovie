import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceCoupling,
  IAutoMovieModelCouplingPickup,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import type { IJointTraits } from "../affordance-admission/IJointTraits";
import { jointTraits } from "../affordance-admission/jointTraits";
import { rotateVector } from "../rotation/quaternion";
import { dot, subtract } from "../vectors/vector3";
import { jointMoves } from "./jointMoves";
import type { placeModel } from "./placeModel";

/** Rest until the leader arrives, then its own travel. Null while neither end of the pair is limited. */
export function pickupRows(
  spec: IAutoMovieModelCouplingPickup, leader: IAutoMovieAffordance, follower: IAutoMovieAffordance,
  layout: ReturnType<typeof placeModel>, owners: ReadonlyMap<string, string>,
  joints: ReadonlyMap<string, IAutoMovieModelProducts.IJoint>,
): IAutoMovieAffordanceCoupling.IPoint[] | null {
  const carrier = (id: string): string | null | undefined => joints.get(
    id,
  )?.parent;
  const leading: IJointTraits | undefined = jointTraits(leader.kind);
  const lifted: IJointTraits | undefined = jointTraits(follower.kind);
  if (!leading || !lifted || leading.turns || lifted.turns)
    throw new RangeError(`Both joints must slide where ${spec.id} picks up ${follower.id}`);
  if (!jointMoves(leader.id, spec.point.part, owners, carrier) ||
    !jointMoves(follower.id, spec.against.part, owners, carrier) ||
    jointMoves(leader.id, spec.against.part, owners, carrier))
    throw new RangeError(`Each point must ride its own joint where ${spec.id} picks up ${follower.id}`);
  const direction = rotateVector(leader.frame.rotation, leading.way);
  // A unit product loses at most a few roundings. A sine of the slant below 1e-7 moves no part visibly.
  if (1 - dot(direction, rotateVector(follower.frame.rotation, lifted.way)) > 1e-14)
    throw new RangeError(`${spec.id} and ${follower.id} must slide in one direction`);
  const point = layout.anchor(spec.point).translation;
  const against = layout.anchor(spec.against).translation;
  const gap = spec.gap ?? 0;
  const reach = dot(direction, subtract(against, point));
  // Each coordinate can lose one rounding in its transform and in the projection.
  const scale = Math.max(
    ...[point, against].flatMap(({ x, y, z }) => [Math.abs(x), Math.abs(y), Math.abs(z)]),
    gap,
  );
  const rounding = 8 * Number.EPSILON * scale;
  const start = Math.abs(reach - gap) <= rounding ? 0 : reach - gap;
  if (gap < 0 || start < 0)
    throw new RangeError(`${spec.id} rests past the place where it picks up ${follower.id}`);
  const end = leader.travel ??
    (follower.travel === undefined ? undefined : start + follower.travel);
  if (end === undefined) return null;
  // The follower's own stop stays exact where only the sum above was rounded.
  const way = Math.max(0, end - start);
  const full = follower.travel !== undefined && Math.abs(way - follower.travel) <= rounding
    ? follower.travel
    : way;
  const rows: IAutoMovieAffordanceCoupling.IPoint[] = [];
  if (leader.reverse) rows.push({ leader: -leader.reverse, follower: 0 });
  rows.push({ leader: 0, follower: 0 });
  if (start > 0 && start < end) rows.push({ leader: start, follower: 0 });
  if (end > 0) rows.push({ leader: end, follower: full });
  return rows;
}
