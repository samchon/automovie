import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedStaging, IAutoMovieStagingOpponent, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { refuseWay } from "../path-laying/refuseWay";
import type { IContactSides } from "./IContactSides";
import type { INearestPlace } from "./INearestPlace";
import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import type { IReachSpot } from "./IReachSpot";
import { borderShapes } from "./borderShapes";
import { excessOver } from "./excessOver";
import { nearestPlace } from "./nearestPlace";
import { reachShapes } from "./reachShapes";
import { readOutline } from "./readOutline";

const PRODUCER = "AutoMovieKinematicsContactPlacing.place";

/** Share of the longest missing reach to which the missing one is told. */
const TOLD = 1e-9;

/**
 * Find the nearest place to a wanted one that the chain reaches at both ends of its contact
 * and that lies on the ground.
 *
 * The end stands inside the border with its whole outline where that is possible, else with
 * its origin and a warning. The farthest place from a joint that passes on a straight way
 * is at one of both ends of the contact, and the nearest one about its middle.
 *
 * @param limits Lines by which the relation limits the place itself.
 * @param yaw Turn of the end about the normal of the ground, radians.
 */
export function choosePlace(
  staging: IAutoMovieResolvedStaging, statement: number, { tip, ground, end }: IContactSides, faces: boolean,
  wanted: IPlanePoint, yaw: number, spots: readonly IReachSpot[], reach: AutoMovieKinematicsReach.IReach,
  limits: readonly IPlaceShape[], aside: IPlanePoint,
): IAutoMovieStagingResult<INearestPlace> {
  const name: string = staging.statements[statement]!.address.path.join("/");
  const segments: readonly (string | number)[] = ["statements", statement];
  const outline = readOutline(staging, ground, statement);
  if (!outline.success) return outline;
  const own = readOutline(staging, tip, statement);
  if (!own.success) return own;
  if (outline.value?.length === 1)
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: name,
      expected: "A surface on which there is a place to choose",
      reason: `The ground of ${name} is a single point, so nothing on it can rest elsewhere.`,
      fix: "Hold both level directions, or name a patch.",
    }, segments);

  const [sine, cosine] = [AutoMovieGeometryMath.sin(yaw), AutoMovieGeometryMath.cos(yaw)];
  const corners: readonly IPlanePoint[] = (own.value ?? [{ x: 0, y: 0, z: 0 }]).map(({ x, z }) => {
    const across: number = faces ? -z : z;
    return { x: cosine * x + sine * across, z: cosine * across - sine * x };
  });
  const owner = ground.body === -1 ? null : staging.bodies[ground.body]!;
  const border = (of: readonly IPlanePoint[]): readonly IPlaceShape[] | null => {
    if (!outline.value) return [];
    const by: IAutoMovieStagingOpponent = {
      type: "limit", body: owner!.id, part: owner!.rig.sites[ground.site]!.id, field: "surface", limit: { value: 0, unit: "m" },
    };
    return borderShapes(outline.value, of, by);
  };
  const [whole, origin] = [border(corners), border([{ x: 0, z: 0 }])];
  if (!whole || !origin)
    return refuseWay(PRODUCER, {
      kind: "unsupported",
      value: name,
      expected: "A ground whose outline is convex",
      reason: `The outline of the ground of ${name} has a corner that points inward, and no place beside one is chosen yet.`,
      fix: "State the ground as several convex sites and name one.",
    }, segments);
  const { id, rig } = staging.bodies[tip.body]!;
  const find = (sides: readonly IPlaceShape[], grown: number): INearestPlace | null =>
    nearestPlace(wanted, [...reachShapes(spots, reach, grown, id, rig.rig.ends![end]!.id), ...sides, ...limits], aside);

  const inside: INearestPlace | null = find(whole, 0);
  if (inside) return { success: true, value: inside };
  const partly: INearestPlace | null = find(origin, 0);
  if (partly) {
    const over: number = whole.reduce((most, side) => Math.max(most, excessOver(side, partly)), 0);
    const told = refuseWay(PRODUCER, {
      kind: "missed",
      value: over,
      expected: "A place at which the whole outline of the end lies on the ground",
      reason: `The end of ${name} stands over the border of its ground by ${over} m, because it reaches no place farther inside.`,
      fix: "Let the carrier pass nearer, or hold the contact for a shorter time.",
    }, segments);
    return { success: true, value: partly, warnings: told.errors.map((error) => ({ ...error, severity: "warning" })) };
  }

  // Where the greatest reach did not count. Grown so far that it holds this place, it does not count either.
  const near: INearestPlace | null = nearestPlace(
    wanted, [...reachShapes(spots.map((spot) => ({ ...spot, far: false })), reach, 0, id, ""), ...origin, ...limits], aside,
  );
  if (!near)
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: name,
      expected: "A ground with a place outside the least reach of the chain",
      reason: `No place within the border and the stated directions of ${name} is as far from the chain's first joint as it is long when it is bent the most.`,
      fix: "Let the carrier pass farther away, or state a wider ground.",
    }, segments);
  const longest: number = spots.reduce(
    (most, { x, z, height }) => Math.max(most, Math.sqrt((near.x - x) ** 2 + (near.z - z) ** 2 + height ** 2)), 0,
  ) - reach.most;
  const missing: number = AutoMovieGeometryMath.bracketedBisection((grown) => find(origin, grown) === null, 0, longest, TOLD * longest);
  return refuseWay(PRODUCER, {
    kind: "missed",
    value: missing,
    expected: `A place that the chain reaches at the begin and at the end, at most ${reach.most} m from its first joint`,
    reason: `The chain of ${name} is ${missing} m too short to hold one place for the whole contact.`,
    fix: "Shorten the contact, slow the carrier down, or bring it nearer to the ground.",
  }, segments);
}
