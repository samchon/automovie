import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieStagingOpponentLimit,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassLoad } from "./IMassLoad";
import { widestPair } from "./widestPair";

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
  if (
    !normal ||
    contacts.some((one) => !one.normal || one.friction === null || V.dot(one.normal, normal) < ALONG)
  )
    return [];
  const limit = (
    field: string,
    value: number,
    asked: number | null,
    unit: "N" | "N*m" | "1",
  ): readonly IAutoMovieStagingOpponentLimit[] =>
    [
      {
        type: "limit",
        body,
        part,
        field,
        limit: { value, unit },
        ...(asked !== null && { asked: { value: asked, unit } }),
      },
    ];

  const push: number = V.dot(force, normal);
  let pull = 0;
  let most = 0;
  let friction = 0;
  for (const one of contacts) {
    pull += one.pull ?? 0;
    most += one.most ?? Infinity;
    friction = Math.max(friction, one.friction!);
  }
  if (-push > pull) return limit("pull", pull, -push, "N");
  if (push > most) return limit("load", most, push, "N");
  const room = push + pull;
  const across: Vector = V.addScaled(force, normal, -push);
  const shear = V.length(across);
  if (friction < Infinity && room !== Infinity && shear > friction * room) {
    // The friction ratio can overflow at vanishing pressure.
    const ratio = room === 0 ? null : shear / room;
    return limit("friction", friction, ratio === Infinity ? null : ratio, "1");
  }

  const corners = contacts.flatMap((one) => one.corners);
  if (!corners.length) return [];
  const wide = widestPair(corners, V.distance);
  if (!wide) {
    const arm = V.subtract(corners[0]!, centre);
    const twist = Math.abs(
      V.dot(normal, V.subtract(moment, V.cross(arm, force))),
    );
    return twist > 0 ? limit("moment", 0, twist, "N*m") : [];
  }
  // The centre of pressure need not be inside the hull under tension.
  // Only a pure couple has a known bound there without a separate solve.
  if (pull > 0 || push === 0) {
    if (shear > 0 || room === Infinity) return [];
    const turn = Math.abs(V.dot(normal, moment));
    if (turn === 0 || friction === Infinity) return [];
    if (room === 0) return limit("friction", friction, null, "1");
    // The moment per unit of compression can overflow.
    const needed = turn * Math.sqrt(3) / (room * wide);
    return needed > friction
      ? limit("friction", friction, needed === Infinity ? null : needed, "1")
      : [];
  }
  const height: number = V.dot(V.subtract(centre, corners[0]!), normal);
  const away: Vector = V.addScaled(
    V.scale(V.cross(normal, moment), -1 / push),
    across,
    height / push,
  );
  const twist: number = Math.abs(
    V.dot(normal, V.add(moment, V.cross(away, across))),
  );
  // The moment per unit of compression can overflow.
  const asked: number = (twist * Math.sqrt(3)) / (push * wide);
  return asked > friction && asked !== Infinity
    ? limit("friction", friction, asked, "1")
    : [];
}

/** Cosine of the angle between two normals up to which contacts press along one direction. */
const ALONG: number = 1 - 1e-6;
