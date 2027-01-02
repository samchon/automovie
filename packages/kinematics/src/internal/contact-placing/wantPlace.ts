import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";
import { findPieces } from "../pose-joining/findPieces";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IContactSides } from "./IContactSides";
import type { IContactSource } from "./IContactSource";
import type { IContactSpan } from "./IContactSpan";
import type { IPlacedLinks } from "./IPlacedLinks";
import type { IWantedPlace } from "./IWantedPlace";
import { placeLinks } from "./placeLinks";
import { placeSide } from "./placeSide";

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
 * @reference [IHMC open robotics software](https://github.com/ihmcrobotics/ihmc-open-robotics-software): next contact placement composed from carrier frame and rest offset.
 * @reference [unicycle-footstep-planner](https://github.com/robotology/unicycle-footstep-planner): contact placement along a curved path.
 *
 * @param at The stated second, or `null` for the middle.
 * @param near Metres from the ground within which a base decides.
 */
export function wantPlace(
  props: IContactSource, { tip, ground, chain, end }: IContactSides, { from, to }: IContactSpan, at: number | null, near: number, findings: StagedFinding[],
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
    ground: grounds[1]!,
    tip: place,
    carrier: carriers[1]!,
    values: bodies[1]!.values,
    spots: carriers.flatMap((carrier, index) => {
      if (index === 1 && at !== null) return [];
      const { x, y, z } = compose(carrier, joint.frame).position;
      return [{ x, z, height: y, far: index % 2 === 0 }];
    }),
  });

  const entry: IAutoMovieResolvedPieces | null = props.lookup
    ? props.lookup().at(tip.body, middle, "right")
    : findPieces(pieces, tip.body, middle, "right");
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
  const carrier: IAutoMovieRigidTransform = bodies[1]!.links[0]!;
  if (declared.hangs) {
    findings.push(...refuseWay(PRODUCER, {
      kind: "uncalculated",
      value: declared.id,
      expected: "An explicitly authored rest place independent of gravity",
      reason: `Gravity-hanging rest place for "${declared.id}" of ${id} is excluded from Kinematics. It leans with its carrier.`,
      fix: "Author an explicit rest place without hanging along gravity.",
    }, ["bodies", tip.body]).errors.map((one): StagedFinding => ({ ...one, severity: "warning" })));
  }
  return complete(relative(grounds[1]!, compose(carrier, rest)));
}

const PRODUCER = "AutoMovieKinematicsContactPlacing.place";
