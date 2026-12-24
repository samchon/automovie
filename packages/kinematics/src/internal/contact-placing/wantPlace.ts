import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRotationVectorOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { refuseWay } from "../path-laying/refuseWay";
import { findPieces } from "../pose-joining/findPieces";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IContactSides } from "./IContactSides";
import type { IContactSpan } from "./IContactSpan";
import type { IPlacedLinks } from "./IPlacedLinks";
import type { IWantedPlace } from "./IWantedPlace";
import { placeLinks } from "./placeLinks";
import { placeSide } from "./placeSide";
import { turnAbout } from "./turnAbout";

/**
 * Place an end under its carrier in the middle of its contact, or at a stated second, seen from the
 * ground that it stands on at the same second. `null` is an end or a ground without a place.
 *
 * The push before the middle and the pull after it are then equal and against each other,
 * so an even speed of the carrier stays even: with `x'' = k (x - p)` and `x(0) = p` the
 * movement is odd about the middle, and its speed is the same at both ends, whatever the
 * height, the mass and the number of contacts.
 *
 * A base that moves the chain and brings the end near its ground gives the place instead.
 *
 * @reference IHMC open robotics software 4d2cfccb (Apache-2.0), `ContinuousStepGenerator.calculateNextFootstepPose2D`: the next place of a foot is the frame of the body composed with the rest place of the foot. The method alone, no code. Departure: any carrier and any number of ends, and the middle of the contact in place of its begin.
 * @reference unicycle-footstep-planner dbfb496c (BSD-3-Clause), `src/UnicycleFoot.cpp`, `getFootPositionFromUnicycle`: the same along a curved way.
 *
 * @param at The stated second, or `null` for the middle.
 * @param near Metres from the ground within which a base decides.
 */
export function wantPlace(
  props: AutoMovieKinematicsContactPlacing.IProps, { tip, ground, chain, end }: IContactSides, { from, to }: IContactSpan, at: number | null, near: number, findings: StagedFinding[],
): IWantedPlace | null {
  const { staging, pieces } = props;
  const { id, rig } = staging.bodies[tip.body]!;
  const declared = rig.rig.ends![end]!;
  const compose = (
    parent: IAutoMovieRigidTransform,
    local: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform =>
    AutoMovieGeometryRigidTransform.prepareCompose(parent)(local);
  const relative = (
    parent: IAutoMovieRigidTransform,
    world: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform =>
    AutoMovieGeometryRigidTransform.prepareRelative(parent)(world);
  const middle: number = at ?? (from + to) / 2;
  // Where an end is compared at another second, the chain is still long enough in the middle of its contact.
  const seconds: readonly number[] = [
    from,
    middle,
    to,
    ...(at === null ? [] : [(from + to) / 2]),
  ];
  const bodies: IPlacedLinks[] = [];
  const grounds: IAutoMovieRigidTransform[] = [];
  for (const second of seconds) {
    const body: IPlacedLinks | null = takeStaged(
      placeLinks(props, tip.body, [chain.from, tip.link], second),
      findings,
    );
    const under: IAutoMovieRigidTransform | null = takeStaged(
      placeSide(props, ground, second),
      findings,
    );
    if (!body || !under) return null;
    bodies.push(body);
    grounds.push(under);
  }
  const carriers: readonly IAutoMovieRigidTransform[] = bodies.map(
    ({ links }, index) => relative(grounds[index]!, links[0]!),
  );
  const joint = rig.rig.joints![rig.links[chain.links[0]!]!.joint]!;
  const complete = (place: IAutoMovieRigidTransform): IWantedPlace => ({
    tip: place,
    carrier: carriers[1]!,
    values: bodies[1]!.values,
    spots: carriers.flatMap((carrier, index) => {
      if (index === 1 && at !== null) return [];
      const { x, y, z } = compose(carrier, joint.frame).position;
      return [{ x, z, height: y, far: index % 2 === 0 }];
    }),
  });

  const entry: IAutoMovieResolvedPieces | null = findPieces(
    pieces,
    tip.body,
    middle,
    "right",
  );
  if (
    entry &&
    chain.coordinates.some((coordinate) => entry.coordinates[coordinate] !== null)
  ) {
    const based: readonly IAutoMovieRigidTransform[] = bodies.map(
      ({ links }, index) =>
        relative(grounds[index]!, compose(links[1]!, tip.transform)),
    );
    if (based.some(({ position }) => Math.abs(position.y) < near))
      return complete(based[1]!);
  }

  // The rest place is that of the site, and the relation may name an offset from it.
  const site = rig.rig.sites![tip.site]!.on;
  const rest: IAutoMovieRigidTransform = site.type === "link"
    ? compose(declared.rest, relative(site.frame, tip.transform))
    : declared.rest;
  let carrier: IAutoMovieRigidTransform = bodies[1]!.links[0]!;
  if (declared.hangs) {
    const { x, y, z } = staging.staging.gravity;
    const weight: number = Math.sqrt(x * x + y * y + z * z);
    if (weight === 0) {
      findings.push(...refuseWay(PRODUCER, {
        kind: "missing",
        value: 0,
        expected: "A weight along which the rest place hangs",
        reason: `The rest place of "${declared.id}" of ${id} hangs along the weight, and the staging has none. It leans with its carrier.`,
        fix: "State the gravity, or a rest place that does not hang.",
      }, ["gravity"]).errors.map((one): StagedFinding => ({ ...one, severity: "warning" })));
      return complete(relative(grounds[1]!, compose(carrier, rest)));
    }
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      { x, y, z },
      -1 / weight,
    );
    const heading: number | null = turnAbout(carrier.rotation, up);
    if (heading === null)
      findings.push(...refuseWay(PRODUCER, {
        kind: "undecided",
        value: middle,
        expected: "A carrier that is not upside down",
        reason: `The carrier of "${declared.id}" of ${id} is upside down at ${middle} s, so it has no direction about the vertical. It is read as if it was not turned about it.`,
        fix: "Hold the direction at a value.",
      }, ["bodies", tip.body]).errors);
    const angle: number = heading ?? 0;
    const turn: Float64Array = new Float64Array(4);
    AutoMovieGeometryRotationVectorOperations.turnOfVector(
      angle * up.x,
      angle * up.y,
      angle * up.z,
      turn,
      0,
    );
    carrier =
      { position: carrier.position, rotation: { x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! } };
  }
  return complete(relative(grounds[1]!, compose(carrier, rest)));
}

const PRODUCER = "AutoMovieKinematicsContactPlacing.place";
