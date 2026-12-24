import { AutoMovieGeometryRigidTransform, AutoMovieGeometryRotationVectorOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieRigidTransform, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { refuseWay } from "../path-laying/refuseWay";
import { findPieces } from "../pose-joining/findPieces";
import type { IContactSides } from "./IContactSides";
import type { IContactSpan } from "./IContactSpan";
import type { IPlacedLinks } from "./IPlacedLinks";
import type { IWantedPlace } from "./IWantedPlace";
import { placeLinks } from "./placeLinks";
import { turnAbout } from "./turnAbout";

const PRODUCER = "AutoMovieKinematicsContactPlacing.place";

/**
 * Place an end under its carrier in the middle of its contact, seen from the ground that it
 * stands on at the same second.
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
 * @param near Metres from the ground within which a base decides.
 */
export function wantPlace(
  props: AutoMovieKinematicsContactPlacing.IProps, { tip, ground, chain, end }: IContactSides, { from, to }: IContactSpan, near: number,
): IAutoMovieStagingResult<IWantedPlace> {
  const { staging, pieces } = props;
  const { id, rig } = staging.bodies[tip.body]!;
  const declared = rig.rig.ends![end]!;
  const compose = (parent: IAutoMovieRigidTransform, local: IAutoMovieRigidTransform): IAutoMovieRigidTransform =>
    AutoMovieGeometryRigidTransform.prepareCompose(parent)(local);
  const relative = (parent: IAutoMovieRigidTransform, world: IAutoMovieRigidTransform): IAutoMovieRigidTransform =>
    AutoMovieGeometryRigidTransform.prepareRelative(parent)(world);
  const middle: number = (from + to) / 2;
  const seconds: readonly number[] = [from, middle, to];
  const bodies: IPlacedLinks[] = [];
  const grounds: IAutoMovieRigidTransform[] = [];
  for (const second of seconds) {
    const body = placeLinks(props, tip.body, [chain.from, tip.link], second);
    if (!body.success) return body;
    const under = placeLinks(props, ground.body, [ground.link], second);
    if (!under.success) return under;
    bodies.push(body.value);
    grounds.push(compose(under.value.links[0]!, ground.transform));
  }
  const carriers: readonly IAutoMovieRigidTransform[] = bodies.map(({ links }, index) => relative(grounds[index]!, links[0]!));
  const joint = rig.rig.joints![rig.links[chain.links[0]!]!.joint]!;
  const complete = (place: IAutoMovieRigidTransform): IAutoMovieStagingResult<IWantedPlace> => ({
    success: true,
    value: {
      tip: place, carrier: carriers[1]!, values: bodies[1]!.values,
      spots: carriers.map((carrier, index) => {
        const { x, y, z } = compose(carrier, joint.frame).position;
        return { x, z, height: y, far: index !== 1 };
      }),
    },
  });

  const entry: IAutoMovieResolvedPieces | null = findPieces(pieces, tip.body, middle, "right");
  if (entry && chain.coordinates.some((coordinate) => entry.coordinates[coordinate] !== null)) {
    const based: readonly IAutoMovieRigidTransform[] = bodies.map(({ links }, index) => relative(grounds[index]!, compose(links[1]!, tip.transform)));
    if (based.some(({ position }) => Math.abs(position.y) < near)) return complete(based[1]!);
  }

  // The rest place is that of the site, and the relation may name an offset from it.
  const site = rig.rig.sites![tip.site]!.on;
  const rest: IAutoMovieRigidTransform = site.type === "link" ? compose(declared.rest, relative(site.frame, tip.transform)) : declared.rest;
  let carrier: IAutoMovieRigidTransform = bodies[1]!.links[0]!;
  if (declared.hangs) {
    const { x, y, z } = staging.staging.gravity;
    const weight: number = Math.sqrt(x * x + y * y + z * z);
    if (weight === 0)
      return refuseWay(PRODUCER, {
        kind: "missing",
        value: 0,
        expected: "A weight along which the rest place hangs",
        reason: `The rest place of "${declared.id}" of ${id} hangs along the weight, and the staging has none.`,
        fix: "State the gravity, or a rest place that does not hang.",
      }, ["gravity"]);
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.scale({ x, y, z }, -1 / weight);
    const angle: number | null = turnAbout(carrier.rotation, up);
    if (angle === null)
      return refuseWay(PRODUCER, {
        kind: "undecided",
        value: middle,
        expected: "A carrier that is not upside down",
        reason: `The carrier of "${declared.id}" of ${id} is upside down at ${middle} s, so it has no direction about the vertical.`,
        fix: "Hold the direction at a value.",
      }, ["bodies", tip.body]);
    const turn: Float64Array = new Float64Array(4);
    AutoMovieGeometryRotationVectorOperations.turnOfVector(angle * up.x, angle * up.y, angle * up.z, turn, 0);
    carrier = { position: carrier.position, rotation: { x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! } };
  }
  return complete(relative(grounds[1]!, compose(carrier, rest)));
}
