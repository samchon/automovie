import { AutoMovieGeometryMath, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";

import type { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { cutConvex } from "../mass-movement/cutConvex";
import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IContactSides } from "./IContactSides";
import type { INearestPlace } from "./INearestPlace";
import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import type { IReachSpot } from "./IReachSpot";
import type { ITakenPlace } from "./ITakenPlace";
import { borderShapes } from "./borderShapes";
import { excessOver } from "./excessOver";
import { leastMissing } from "./leastMissing";
import { nearestPlace } from "./nearestPlace";
import { reachShapes } from "./reachShapes";
import { readOutline } from "./readOutline";
import { takenShapes } from "./takenShapes";
import { turnOutline } from "./turnOutline";

const PRODUCER = "AutoMovieKinematicsContactPlacing.place";

/** Share of the longest missing reach by which the chain is taken longer than what it misses, so that rounding keeps the place. */
const TOLD = 1e-9;

const ORIGIN: IPlanePoint = { x: 0, z: 0 };

/**
 * Find the nearest place to a wanted one that the chain reaches at both ends of its contact
 * and that lies on the ground.
 *
 * The end stands inside the border with its whole outline where that is possible, else with
 * its origin and a warning. The farthest place from a joint that passes on a straight way
 * is at one of both ends of the contact, and the nearest one about its middle.
 *
 * What stands there already keeps its place, and the end goes beside it by the least way. Only where
 * no place beside it is left, both stand on each other, and that is told.
 *
 * Where no place serves all of it, the nearest one that asks for the least longer chain is given,
 * then one without the reach, then one without the stated limits, and what is missing is told. So
 * there always is a place.
 *
 * @param limits Lines by which the relation limits the place itself.
 * @param yaw Turn of the end about the normal of the ground, radians.
 * @param under The ground frame in the world.
 * @param height Height of the contact in that frame, metres.
 * @param taken Where others stand on the same ground.
 * @param tolerance Metres that count as none.
 */
export function choosePlace(
  staging: IAutoMovieResolvedStaging, statement: number, { tip, ground, end }: IContactSides, faces: boolean,
  wanted: IPlanePoint, yaw: number, under: IAutoMovieRigidTransform, height: number,
  spots: readonly IReachSpot[], reach: AutoMovieKinematicsReach.IReach,
  limits: readonly IPlaceShape[], aside: IPlanePoint, taken: readonly ITakenPlace[], tolerance: number, findings: StagedFinding[],
  outlineOf: readOutline.Reader = readOutline,
): INearestPlace {
  const name: string = staging.statements[statement]!.address.path.join("/");
  const tell = (
    finding: Parameters<typeof refuseWay>[1],
    severity: StagedFinding["severity"] = "error",
  ): void => {
    findings.push(
      ...refuseWay(PRODUCER, finding, ["statements", statement]).errors.map((
        one,
      ) => ({ ...one, severity })),
    );
  };
  const shapes: readonly (readonly IPlanePoint[])[] = (outlineOf(staging, tip, tolerance) ?? [[ORIGIN]]).map(
    (part) => turnOutline(part, faces, yaw),
  );
  const corners: readonly IPlanePoint[] = shapes.flat();
  const owner = ground.type === "fixed" && ground.body !== -1
    ? staging.bodies[ground.body]!
    : null;
  const by: IAutoMovieStagingOpponent = {
    type: "limit",
    body: owner?.id ?? "",
    part: (owner && ground.type === "fixed" && owner.rig.sites[ground.site]?.id) || "",
    field: "surface",
    limit: { value: 0, unit: "m" },
  };
  // The terrain domain is vertical in the world. Intersect its columns with the contact plane,
  // then use the same inward border and reflected pad as for ordinary patches and occupied places.
  const excluded: ITakenPlace[] = [];
  const parts = outlineOf(staging, ground, tolerance, ({ boundary, holes }) => {
    const origin = AutoMovieGeometryRigidTransform.preparePoint(under)({ x: 0, y: height, z: 0 });
    const rotate = AutoMovieGeometryRigidTransform.prepareDirection(under);
    const u = rotate({ x: 1, y: 0, z: 0 });
    const v = rotate({ x: 0, y: 0, z: 1 });
    const determinant = u.x * v.z - u.z * v.x;
    if (Math.abs(determinant) <= 16 * Number.EPSILON) {
      tell({
        kind: "undecided", value: determinant,
        expected: "A contact plane that projects onto the ground",
        reason: "The supporting frame stands on edge, so the terrain border cannot be placed in its plane.",
        fix: "Use a supporting frame with an upward normal.",
      }, "warning");
      return null;
    }
    const local = ({ x, z }: IPlanePoint): IPlanePoint => ({
      x: ((x - origin.x) * v.z - (z - origin.z) * v.x) / determinant,
      z: ((z - origin.z) * u.x - (x - origin.x) * u.z) / determinant,
    });
    for (const hole of holes)
      for (const outline of cutConvex(hole.map(local))) excluded.push({ outline, by });
    return cutConvex(boundary.map(local));
  });
  const holes = {
    whole: takenShapes(excluded, shapes),
    origin: takenShapes(excluded, [[ORIGIN]]),
  };
  // Nothing lies inside of a point or of an edge, so there the origin of the end counts.
  const borders: readonly IBorder[] = parts?.length
    ? parts.map((part) => ({
        whole: borderShapes(part, part.length > 2 ? corners : [ORIGIN], by),
        origin: borderShapes(part, [ORIGIN], by),
      }))
    : [{ whole: [], origin: [] }];
  const { id, rig } = staging.bodies[tip.body]!;
  const areas: readonly (readonly IPlaceShape[])[] = takenShapes(taken, shapes);
  const find = (
    side: keyof IBorder,
    more: readonly IPlaceShape[],
    beside: typeof areas = [],
    to: IPlanePoint = wanted,
  ): INearestPlace | null =>
    borders.reduce<INearestPlace | null>((best, border) => {
      const found: INearestPlace | null = nearestPlace(
        to,
        [...more, ...border[side]],
        aside,
        holes[side].length ? [...holes[side], ...beside] : beside,
      );
      return found && (!best || found.moved < best.moved) ? found : best;
    }, null);
  const reached = (grown: number): readonly IPlaceShape[] => [
    ...reachShapes(spots, reach, grown, id, rig.rig.ends![end]!.id),
    ...limits,
  ];

  const inside: INearestPlace | null = find("whole", reached(0), areas);
  if (inside) return inside;
  const beside: INearestPlace | null = areas.length
    ? find("origin", reached(0), areas)
    : null;
  const above: INearestPlace | null = beside === null && areas.length
    ? find("whole", reached(0))
    : null;
  const partly: INearestPlace | null = beside ??
    above ??
    find("origin", reached(0));
  if (beside === null && partly !== null && areas.length)
    tell({
      kind: "conflict",
      value: name,
      expected: "A ground with room beside what stands on it",
      reason: `The chain of ${name} reaches no place beside what other statements have set on its ground, so it stands where they do.`,
      fix: "Let one of them rest elsewhere or at another time, or let the carrier pass nearer to free ground.",
    });
  if (partly) {
    // A small hole can be covered without containing any corner. Its expanded border bounds
    // the distance by which the origin must move before that overlap disappears.
    const overlap = holes.whole.reduce((worst, area) =>
      Math.max(worst, -Math.max(...area.map((edge) => excessOver(edge, partly)))), 0);
    const over: number = corners.reduce(
      (most, corner) =>
        Math.max(
          most,
          borders.reduce(
            (least, { origin }) =>
              Math.min(
                least,
                origin.reduce(
                  (far, side) =>
                    Math.max(
                      far,
                      excessOver(side, {
                        x: partly.x + corner.x,
                        z: partly.z + corner.z,
                      }),
                    ),
                  0,
                ),
              ),
            Infinity,
          ),
        ),
      overlap,
    );
    if (over > tolerance)
      tell({
        kind: "missed",
        value: over,
        expected: "A place at which the whole outline of the end lies on the ground",
        reason: `The end of ${name} stands over the border of its ground by ${over} m, because no place farther inside was found.`,
        fix: "Let the carrier pass nearer, or hold the contact for a shorter time.",
      }, "warning");
    return partly;
  }

  // Where the greatest reach did not count. Grown so far that it holds this place, it does not count either.
  const allowed: readonly IPlaceShape[] = [
    ...reachShapes(spots.map((spot) => ({ ...spot, far: false })), reach, 0, id, ""),
    ...limits,
  ];
  const near: INearestPlace | null = find("origin", allowed);
  if (!near) {
    tell({
      kind: "conflict",
      value: name,
      expected: "A ground with a place outside the least reach of the chain and within the stated directions",
      reason: `No place within the border and the stated directions of ${name} is as far from the chain's first joint as it is long when it is bent the most. The nearest place on the ground is taken.`,
      fix: "Let the carrier pass farther away, or state a wider ground.",
    });
    return find("origin", limits) ??
      find("origin", []) ??
      { ...wanted, moved: 0, by: null };
  }
  const longest: number = spots.reduce(
    (most, { x, z, height }) => Math.max(most, AutoMovieGeometryMath.hypot(near.x - x, near.z - z, height)), 0,
  ) - reach.most;
  const missing: number = leastMissing({
    spots,
    most: reach.most,
    by,
    nearest: (to, within) => find("origin", [...allowed, ...within], [], to),
  });
  tell({
    kind: "missed",
    value: missing,
    expected: `A place that the chain, which spans at most ${reach.most} m, reaches at the begin and at the end`,
    reason: `The chain of ${name} is ${missing} m too short to hold one place for the whole contact. The place that it misses the least is taken.`,
    fix: "Shorten the contact, slow the carrier down, or bring it nearer to the ground.",
  });
  return find("origin", reached(missing + TOLD * longest)) ?? near;
}

/** The lines around one convex part of a ground. */
interface IBorder {
  /** Those inside of which the whole end lies. */
  readonly whole: readonly IPlaceShape[];

  /** Those inside of which its origin does. */
  readonly origin: readonly IPlaceShape[];
}
