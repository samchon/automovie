import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IContactSides } from "./IContactSides";
import type { IContactSpan } from "./IContactSpan";
import type { INearestPlace } from "./INearestPlace";
import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import type { ISettledContact } from "./ISettledContact";
import type { IStandingContact } from "./IStandingContact";
import type { IStatedDirection } from "./IStatedDirection";
import type { IWantedPlace } from "./IWantedPlace";
import type { RelationStatement } from "./RelationStatement";
import { choosePlace } from "./choosePlace";
import { directionShapes } from "./directionShapes";
import { findContactSides } from "./findContactSides";
import { listTaken } from "./listTaken";
import { placeOnGround } from "./placeOnGround";
import { placeSide } from "./placeSide";
import { readDirections } from "./readDirections";
import { readTurns } from "./readTurns";
import { relateContact } from "./relateContact";
import { touchesGround } from "./touchesGround";
import { turnAbout } from "./turnAbout";
import { wantPlace } from "./wantPlace";

const PRODUCER = "AutoMovieKinematicsContactPlacing.place";

/** What a chain reaches of which nothing is known. No spot is tested by it. */
const ANY: AutoMovieKinematicsReach.IReach = {
  least: 0,
  most: Infinity,
  turn: Infinity,
};

/**
 * Choose the values of one relation for its whole time.
 *
 * Without a rest place, or without the place of a body that it needs, both frames keep the place
 * that the movement gives them in the middle, and the ground's own origin where it gives none.
 *
 * @param standing Where others stand while this relation holds. It gives way to them.
 */
export function placeContact(
  props: AutoMovieKinematicsContactPlacing.IProps,
  span: IContactSpan,
  standing: readonly IStandingContact[],
  findings: StagedFinding[],
  reachCache?: Map<string, AutoMovieKinematicsReach.IReach | null>,
): ISettledContact {
  const { staging, schedule } = props;
  const resolved = staging.statements[span.statement]!;
  const { address, frames } = resolved;
  const relation = resolved.statement as RelationStatement;
  const name: string = address.path.join("/");
  const faces: boolean = relation.meet === "surfaces";
  const directions: readonly IStatedDirection[] = readDirections(
    resolved,
    schedule.seconds,
    span,
  );
  const rested: readonly boolean[] = directions.map(
    ({ type }) => type === "rested",
  );
  const middle: number = (span.from + span.to) / 2;
  const tell = (
    finding: Parameters<typeof refuseWay>[1],
    severity: StagedFinding["severity"] = "error",
  ): void => {
    findings.push(
      ...refuseWay(PRODUCER, finding, ["statements", span.statement]).errors.map((
        one,
      ) => ({ ...one, severity })),
    );
  };
  const answer = (
    values: readonly number[],
    place: Pick<INearestPlace, "moved" | "by">,
    heading: number = Number.NaN,
  ): ISettledContact => ({
    place: {
      statement: span.statement,
      values: Float64Array.from(values, (value, index) => (rested[index]
        ? value
        : Number.NaN)),
      at: middle,
      moved: place.moved,
      by: place.by,
    },
    heading,
  });
  const read = (
    { position, rotation }: IAutoMovieRigidTransform,
  ): readonly number[] => {
    const turns: readonly number[] | null = readTurns(
      rotation,
      rested.slice(3),
    );
    if (!turns)
      tell({
        kind: "undecided",
        value: middle,
        expected: "An end that is not turned upside down against its ground",
        reason: `The end of ${name} is half a turn away from its ground at ${middle} s, so its turn about the stated axis has no single value. The shortest turn between both is read.`,
        fix: "Hold the turn at a value.",
      });
    return [
      position.x,
      position.y,
      position.z,
      ...(turns ?? readTurns(rotation, [false, false, false]) ?? [0, 0, 0]),
    ];
  };
  const present = (): ISettledContact => {
    const [a, b] = [0, 1].map((side) =>
      takeStaged(placeSide(props, frames[side]!, middle), findings),
    );
    const nothing = { moved: 0, by: null };
    if (!a || !b) return answer([0, 0, 0, 0, 0, 0], nothing);
    return answer(
      read(
        relateContact(
          AutoMovieGeometryRigidTransform.prepareRelative(a)(b),
          faces,
          false,
        ),
      ),
      nothing,
    );
  };

  const found = findContactSides(staging, span.statement);
  if (!found.success) {
    findings.push(
      ...found.errors.map((one): StagedFinding => ({ ...one, severity: "warning" })),
    );
    return present();
  }
  const sides: IContactSides = found.value;
  const { first, tip, chain, follows } = sides;
  const { rig } = staging.bodies[tip.body]!;
  const tolerance = { ...staging.staging.tolerance, ...relation.tolerance };

  const near: number = Math.max(
    relation.begin?.clear ?? 0,
    relation.end?.clear ?? 0,
    tolerance.distance,
  );
  const known: Map<number | null, IWantedPlace | null> = new Map();
  /** Where the end would stand as far as one direction decides it. */
  const want = (index: number): IWantedPlace | null => {
    const { moment } = directions[index]!;
    const stated: number = moment === -1
      ? middle
      : (schedule.seconds[moment] ?? Number.NaN);
    if (!Number.isFinite(stated))
      tell({
        kind: "missing",
        value: name,
        expected: "A moment that comes, at which the rest place is compared",
        reason: `A direction of ${name} rests as at a moment that never comes. It is compared in the middle of its interval.`,
        fix: "Name a moment that comes within the staging, or leave it out.",
      }, "warning");
    const at: number | null = moment === -1 || !Number.isFinite(stated)
      ? null
      : stated;
    if (!known.has(at))
      known.set(at, wantPlace(props, sides, span, at, near, findings));
    return known.get(at)!;
  };
  const wanted: IWantedPlace | null = want(rested.indexOf(true));
  if (!wanted) return present();
  const turned: number = rested.indexOf(true, 3);
  const pose: IAutoMovieRigidTransform = {
    position: {
      x: (rested[0] ? want(0) : null)?.tip.position.x ?? wanted.tip.position.x,
      y: wanted.tip.position.y,
      z: (rested[2] ? want(2) : null)?.tip.position.z ?? wanted.tip.position.z,
    },
    rotation: (turned === -1 ? null : want(turned))?.tip.rotation ?? wanted.tip.rotation,
  };
  if (!rested[0] && !rested[2])
    return answer(read(relateContact(pose, faces, first)), { moved: 0, by: null });

  // An end that is seen from itself shows its ground in its own axes, so its lean has to be known.
  const level: boolean = [3, 5].every(
    (index) => directions[index]!.type === "held" && directions[index]!.least === 0,
  );
  if (first && !level)
    tell({
      kind: "missing",
      value: name,
      expected: "An end whose lean over its ground is stated, or a ground that is named first",
      reason: `${name} counts the place of its ground in the axes of an end that may lean. The place is read as if the end stood level.`,
      fix: "Name the ground as the first frame, or hold `turnX` and `turnZ` at 0.",
    }, "warning");
  const sign: number = first && !faces ? -1 : 1;
  const heading: number | null = directions[4]!.type === "held"
    ? AutoMovieGeometryMath.radians(sign * directions[4]!.least!)
    : turnAbout(relateContact(pose, faces, false).rotation, {
        x: 0,
        y: 1,
        z: 0,
      });
  if (heading === null)
    tell({
      kind: "undecided",
      value: middle,
      expected: "An end that is not turned upside down against its ground",
      reason: `The end of ${name} is half a turn away from its ground at ${middle} s, so it has no direction on it. It is read as if it was not turned.`,
      fix: "Hold the turn at a value.",
    });
  const yaw: number = heading ?? 0;
  const along = (x: number, z: number): IPlanePoint => placeOnGround(
    first,
    faces,
    yaw,
    { x, z },
  );
  const limits: readonly IPlaceShape[] = [
    ...directionShapes(directions[0]!, along(1, 0), address),
    ...directionShapes(directions[2]!, along(0, 1), address),
  ];
  const height: number = directions[1]!.type === "held"
    ? sign * directions[1]!.least!
    : pose.position.y;
  let reach: AutoMovieKinematicsReach.IReach | null = null;
  if (!follows) {
    const fromTransform = rig.rig.joints![rig.links[chain.links[0]!]!.joint]!.frame;
    const freeSet: ReadonlySet<number> = new Set(chain.coordinates);
    const heldValues: number[] = [];
    for (let i: number = 0; i < wanted.values.length; ++i)
      if (!freeSet.has(i)) heldValues.push(wanted.values[i]!);
    const key: string = reachCache
      ? JSON.stringify([
          tip.body,
          chain.from,
          tip.link,
          fromTransform,
          tip.transform,
          chain.coordinates,
          heldValues,
        ])
      : "";
    if (reachCache && reachCache.has(key)) {
      reach = reachCache.get(key)!;
    } else {
      reach = takeStaged(
        AutoMovieKinematicsReach.bound({
          rig,
          from: {
            link: chain.from,
            transform: fromTransform,
          },
          to: { link: tip.link, transform: tip.transform },
          free: chain.coordinates,
          values: wanted.values,
        }),
        findings,
      );
      if (reachCache) reachCache.set(key, reach);
    }
  }
  const { x, z } = wanted.carrier.position;
  const away: number = Math.sqrt(x * x + z * z);
  const aside: IPlanePoint = away === 0
    ? { x: 1, z: 0 }
    : { x: x / away, z: z / away };
  const place: INearestPlace = choosePlace(
    staging, span.statement, sides, faces, { x: pose.position.x, z: pose.position.z }, yaw,
    // A ground that is an end itself comes to meet this one, so this chain alone need not reach it.
    reach ? wanted.spots.map((spot) => ({ ...spot, height: spot.height - height })) : [], reach ?? ANY, limits, aside,
    touchesGround(directions[1]!, tolerance.distance) ? listTaken(staging, sides, standing, tolerance) : [], tolerance.distance, findings,
  );
  const half: readonly [number, number] = [
    AutoMovieGeometryMath.sin(yaw / 2),
    AutoMovieGeometryMath.cos(yaw / 2),
  ];
  const flat: IAutoMovieQuaternion = { x: 0, y: half[0], z: 0, w: half[1] };
  const resting: IAutoMovieRigidTransform = {
    position: { x: place.x, y: height, z: place.z },
    rotation: first
      ? faces
        ? AutoMovieGeometryQuaternion.multiply(flat, { x: 1, y: 0, z: 0, w: 0 })
        : flat
      : pose.rotation,
  };
  return answer(
    read(relateContact(resting, faces, first)),
    place,
    sign * AutoMovieGeometryMath.degrees(yaw),
  );
}
