import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionMeetingRole,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as prepareHandOffset } from "../../hand-placement/human-hand/prepareOffset";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanTargetGridHeight } from "../../target-grid/prepareHumanTargetGridHeight";

/**
 * Place the contact that two performers make from where they stand.
 *
 * A hand turns about its shoulder within the reach of its palm, and a site of
 * the body about the hips. The contact lies in the upright plane through both
 * pivots. Two hands take the same share of their reaches there, as handovers
 * meet near the middle (Basili et al. 2009,
 * https://doi.org/10.1007/978-3-642-10403-9_16). A site meets the hand where its
 * own turn brings it.
 *
 * The height is the mean of the hands' own heights. If an upper arm would rise
 * past 45 degrees there, the upper limit of the second upper arm band of the
 * Rapid Upper Limb Assessment (McAtamney and Corlett 1993,
 * https://doi.org/10.1016/0003-6870(93)90080-S), a height between the two that
 * keeps both arms within it serves instead.
 *
 * @param first One role where it stands.
 * @param second The other.
 * @param reserve How far the held contact still moves either way, metres.
 * @param path The address of the roles, for the findings.
 * @returns Each role's point, or the floor gap at which both would reach.
 */
export function placeMeetingContact(
  first: IMeetingContactRole,
  second: IMeetingContactRole,
  reserve: number,
  path: string,
): IAutoMovieResult<
  readonly [IAutoMovieVector3, IAutoMovieVector3],
  IAutoMovieMotionError,
  null
> {
  if (first.contact.type === "site" && second.contact.type === "site") {
    // Two sites meet on the upright plane halfway between them.
    const [a, b]: readonly IAutoMovieVector3[] = [first, second].map(
      readMeetingRest,
    );
    const x: number = (a!.x + b!.x) / 2;
    const z: number = (a!.z + b!.z) / 2;
    return {
      success: true,
      value: [
        { x, y: a!.y, z },
        { x, y: b!.y, z },
      ],
    };
  }
  // A site goes first, so that only the first pivot may be a hip.
  const [a, b]: readonly [IMeetingContactRole, IMeetingContactRole] =
    second.contact.type === "site" ? [second, first] : [first, second];
  const from: IPivot = readPivot(a, reserve);
  const to: IPivot = readPivot(b, reserve);
  const gap: IAutoMovieVector3 = {
    x: to.point.x - from.point.x,
    y: 0,
    z: to.point.z - from.point.z,
  };
  const length: number = AutoMovieCoreVector3.length(gap);

  /** The distance along the gap where both reaches are used alike. */
  function share(height: number): number {
    if (length < 1e-9) return 0;
    const rise: readonly [number, number] = [
      height - from.point.y,
      height - to.point.y,
    ];
    const ra2: number = from.radius ** 2;
    const rb2: number = to.radius ** 2;
    // rb² (t² L² + rise₀²) = ra² ((1 - t)² L² + rise₁²), solved for t.
    const qa: number = (rb2 - ra2) * length ** 2;
    const qb: number = 2 * ra2 * length ** 2;
    const qc: number =
      rb2 * rise[0] ** 2 - ra2 * (length ** 2 + rise[1] ** 2);
    let t: number;
    if (Math.abs(qa) <= 1e-12 * qb) t = -qc / qb;
    else {
      const root: number = Math.sqrt(Math.max(0, qb * qb - 4 * qa * qc));
      const plus: number = (-qb + root) / (2 * qa);
      t = plus >= 0 && plus <= 1 ? plus : (-qb - root) / (2 * qa);
    }
    return Math.min(1, Math.max(0, t)) * length;
  }
  function at(height: number, along: number): IAutoMovieVector3 {
    const t: number = length < 1e-9 ? 0 : along / length;
    return {
      x: from.point.x + gap.x * t,
      y: height,
      z: from.point.z + gap.z * t,
    };
  }

  const bands: readonly (number | null)[] = [readBand(a), readBand(b)];
  const high: number = bands[1]!;
  const height: number =
    bands[0] === null
      ? high
      : findHeight(bands[0]!, high, (y: number): readonly [number, number] => {
          const contact: IAutoMovieVector3 = at(y, share(y));
          return [
            measureElevation(a, from.point, contact),
            measureElevation(b, to.point, contact),
          ];
        });

  const rise: readonly [number, number] = [
    height - from.point.y,
    height - to.point.y,
  ];
  const edges: readonly [number, number] = [
    readEdge(from.radius, rise[0]),
    readEdge(to.radius, rise[1]),
  ];
  const sited: boolean = bands[0] === null;
  const along: number = sited ? edges[0] : share(height);
  function refuse(
    { role }: IMeetingContactRole,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return refuseHumanMotion({
      kind: "reach",
      performer: role.subject,
      axis: path,
      value: length,
      feasible: {
        kind: "range",
        minimum: sited ? edges[0] : 0,
        maximum:
          Math.abs(rise[0]) > from.radius || Math.abs(rise[1]) > to.radius
            ? 0
            : edges[0] + edges[1],
        unit: "m",
      },
      reason: `the contact lies out of the reach of ${role.subject} in the role "${role.name}" at a floor gap of ${length.toFixed(3)} m`,
      fix: "stand the performers within the floor gap given",
    });
  }
  if (
    sited
      ? Math.abs(rise[0]) > from.radius || edges[0] > length
      : Math.hypot(along, rise[0]) > from.radius + 1e-12
  )
    return refuse(a);
  if (Math.hypot(length - along, rise[1]) > to.radius + 1e-12)
    return refuse(b);
  const point: IAutoMovieVector3 = at(height, along);
  return { success: true, value: [point, point] };
}

/**
 * Where a role's contact is before it moves: its hand, or its site.
 *
 * @param met The role where it stands.
 * @returns World metres.
 */
export function readMeetingRest(met: IMeetingContactRole): IAutoMovieVector3 {
  const { role, side, contact }: IMeetingContactRole = met;
  if (contact.type === "hand")
    return role.bones[AutoMovieCoreBoneIndex[`${side}Hand`]]!.worldPosition;
  const region: IAutoMovieHumanoidSurfaces.IFrame =
    role.body.surfaces.regions[contact.region];
  return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    region,
  )(role.bones[AutoMovieCoreBoneIndex[region.bone]]!);
}

/** A role of a contact where it stands, with the hand it uses. */
export interface IMeetingContactRole {
  readonly role: IAutoMovieMotionMeetingRole;
  readonly side: AutoMovieHumanSide;
  readonly contact: IAutoMovieMotionHumanMeeting.IKindContact;
}

/** What a contact turns about and how far it reaches from there. */
interface IPivot {
  readonly point: IAutoMovieVector3;
  readonly radius: number;
}

function readPivot(met: IMeetingContactRole, reserve: number): IPivot {
  const { role, side, contact }: IMeetingContactRole = met;
  if (contact.type === "site") {
    const hips: IAutoMovieVector3 =
      role.bones[AutoMovieCoreBoneIndex.hips]!.worldPosition;
    return {
      point: hips,
      radius: AutoMovieCoreVector3.distance(hips, readMeetingRest(met)),
    };
  }
  const { upperArm, forearm, hand }: typeof role.body.measure =
    role.body.measure;
  return {
    point: role.bones[AutoMovieCoreBoneIndex[`${side}UpperArm`]]!.worldPosition,
    radius: upperArm + forearm + hand / 2 - reserve,
  };
}

/** A hand's own height, world metres; none for a site. */
function readBand({ role, contact }: IMeetingContactRole): number | null {
  return contact.type === "site"
    ? null
    : role.posture.root.y +
        prepareHumanTargetGridHeight(role.body)(contact.height) *
          role.body.measure.stature;
}

/** The floor distance at which a reach ends `rise` above its pivot. */
function readEdge(radius: number, rise: number): number {
  return Math.sqrt(Math.max(0, radius * radius - rise * rise));
}

/**
 * The height between two bands that suits both arms: their mean, the one that
 * raises both arms alike, or the comfortable one nearest the mean.
 */
function findHeight(
  one: number,
  other: number,
  lift: (height: number) => readonly [number, number],
): number {
  const mean: number = (one + other) / 2;
  function excess(height: number): number {
    return Math.max(...lift(height)) - COMFORT;
  }
  if (one === other || excess(mean) <= 0) return mean;
  const low: number = Math.min(one, other);
  const high: number = Math.max(one, other);
  function difference(height: number): number {
    const [a, b]: readonly [number, number] = lift(height);
    return a - b;
  }
  const ends: { low: number; high: number } = {
    low: difference(low),
    high: difference(high),
  };
  if (ends.low * ends.high < 0) {
    const even: number = AutoMovieCoreMath.bracketedCrossing({
      f: difference,
      past: (value: number): boolean => value > 0 === ends.high > 0,
      low,
      high,
      known: ends,
      tolerance: AutoMovieCoreFilmTolerance.RIGID,
    }).low;
    if (excess(even) <= 0) return even;
  }
  if (excess(low) <= 0)
    return AutoMovieCoreMath.bracketedCrossing({
      f: excess,
      past: (value: number): boolean => value > 0,
      low,
      high: mean,
      tolerance: AutoMovieCoreFilmTolerance.RIGID,
    }).low;
  if (excess(high) <= 0)
    return AutoMovieCoreMath.bracketedCrossing({
      f: excess,
      past: (value: number): boolean => value <= 0,
      low: mean,
      high,
      tolerance: AutoMovieCoreFilmTolerance.RIGID,
    }).high;
  return mean;
}

/**
 * An upper arm's elevation from hanging, degrees, with its hand at a contact
 * and its elbow below the line to it: the line's angle less the shoulder's
 * angle in the arm's triangle.
 */
function measureElevation(
  { role, side, contact }: IMeetingContactRole,
  shoulder: IAutoMovieVector3,
  at: IAutoMovieVector3,
): number {
  if (contact.type === "site") return 0;
  const upper: number = role.body.measure.upperArm;
  // The hand's rest frame lays the fingers along the forearm, so the elbow is
  // one forearm behind its origin.
  const surface: IAutoMovieVector3 = prepareHandOffset(
    role.body,
    side,
    contact.surface,
  )().point;
  const lower: number = AutoMovieCoreVector3.length({
    ...surface,
    x: surface.x + (side === "left" ? 1 : -1) * role.body.measure.forearm,
  });
  const line: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(at, shoulder);
  const length: number = AutoMovieCoreVector3.length(line);
  const hanging: number = Math.acos(clampCosine(-line.y / length));
  const bend: number =
    length >= upper + lower
      ? 0
      : Math.acos(
          clampCosine(
            (upper ** 2 + length ** 2 - lower ** 2) / (2 * upper * length),
          ),
        );
  return (Math.abs(hanging - bend) * 180) / Math.PI;
}

function clampCosine(value: number): number {
  return Math.min(1, Math.max(-1, value));
}

/** The upper limit of the second upper arm band, degrees. */
const COMFORT: number = 45;
