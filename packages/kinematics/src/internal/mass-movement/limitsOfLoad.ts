import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieStagingOpponentLimit, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassLoad } from "./IMassLoad";

/**
 * Name what contacts would have to give so that they bear a load that no place of the mass lets them bear.
 *
 * Contacts that press along one direction give no force against it but their pull, and across it at most
 * their friction times what presses. Where both would do, the load turns about that direction by more
 * than friction can hold, and the least coefficient that could is told: no corners as far apart as
 * the farthest two give more than that length over the root of 3 for each newton (Jung, 1901).
 *
 * @param load What is asked, with its moment about `centre`.
 * @returns The one limit that is passed, with what is asked of it. Empty where the contacts press along
 *   several directions, because no single number says there what is missing.
 */
export function limitsOfLoad(
  { force, moment }: IMassLoad,
  centre: Vector,
  contacts: readonly AutoMovieKinematicsMassSupport.IContact[],
  { body, part }: Pick<IAutoMovieStagingOpponentLimit, "body" | "part">,
): readonly IAutoMovieStagingOpponentLimit[] {
  const normal: Vector | null | undefined = contacts[0]?.normal;
  if (!normal || contacts.some((one) => !one.normal || one.friction === null || V.dot(one.normal, normal) < ALONG)) return [];
  const limit = (field: string, value: number, asked: number, unit: "N" | "1"): readonly IAutoMovieStagingOpponentLimit[] =>
    [{ type: "limit", body, part, field, limit: { value, unit }, asked: { value: asked, unit } }];

  const push: number = V.dot(force, normal);
  if (push <= 0) return limit("pull", contacts.reduce((sum, { pull }) => sum + (pull ?? 0), 0), -push, "N");
  const friction: number = Math.max(...contacts.map((one) => one.friction!));
  const across: Vector = V.addScaled(force, normal, -push);
  if (V.length(across) > friction * push) return limit("friction", friction, V.length(across) / push, "1");

  // About the place through which the whole force passes only a turn about the normal is left.
  const corners: readonly Vector[] = contacts.flatMap((one) => one.corners);
  const height: number = V.dot(V.subtract(centre, corners[0]!), normal);
  const away: Vector = V.addScaled(V.scale(V.cross(normal, moment), -1 / push), across, height / push);
  const twist: number = Math.abs(V.dot(normal, V.add(moment, V.cross(away, across))));
  const wide: number = Math.max(...corners.flatMap((a) => corners.map((b) => V.distance(a, b))));
  const asked: number = (twist * Math.sqrt(3)) / (push * wide);
  return asked > friction && asked < Infinity ? limit("friction", friction, asked, "1") : [];
}

/** Cosine of the angle between two normals up to which contacts press along one direction. */
const ALONG: number = 1 - 1e-6;
