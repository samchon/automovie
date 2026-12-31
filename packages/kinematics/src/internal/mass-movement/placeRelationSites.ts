import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { frameFromDirections } from "../frame-moving/frameFromDirections";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IMovementSource } from "./IMovementSource";
import type { IMovingContact } from "./IMovingContact";
import type { IRelationSide } from "./IRelationSide";
import type { ISitePlace } from "./ISitePlace";
import { findBodyPieces } from "./findBodyPieces";
import { placeRelationSide } from "./placeRelationSide";
import { readLinkFrame } from "./readLinkFrame";
import { refuseMass } from "./refuseMass";

const LINKED: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** The half turn about `+X` with which the second of two surfaces is read. */
const FACING: IAutoMovieRigidTransform = {
  position: LINKED.position,
  rotation: { x: 1, y: 0, z: 0, w: 0 },
};

/**
 * Place both sides of a relation in the world at one second.
 *
 * The side that bears stands where its body has it. The other one follows from what the
 * relation holds, so its own body need not be placed. A direction that the relation does
 * not hold at a number is read from that body's movement. Two surfaces hold no place but
 * a slip of 0. Where they lie on each other is the place at which they came to rest. Where none
 * was chosen it is read from the movement, or from the begin of the body when they meet from its
 * begin on.
 *
 * @param sides Both frames in their links, in the order of the relation.
 * @param borne Which of them belongs to the bodies that are borne.
 * @param kept Directions measured at their declared moments, in relation order.
 * @param findings Diagnostics from placements whose partial values are used.
 * @returns The side that bears, then the other one.
 */
export function placeRelationSites(
  producer: string,
  source: IMovementSource,
  interval: IAutoMovieMotionInterval,
  placing: IBodyPlacing,
  second: number,
  relation: number,
  sides: readonly [IRelationSide, IRelationSide],
  borne: 0 | 1,
  sites: readonly [IAutoMovieRigSite | null, IAutoMovieRigSite | null],
  solids: readonly (IAutoMovieRigSolid | undefined)[],
  retain?: (placement: IMovingContact.IPlacement) => void,
  kept?: ReadonlyMap<number, number>,
  findings: StagedFinding[] = [],
): IAutoMovieStagingResult<readonly [ISitePlace, ISitePlace]> {
  const { staging, schedule, pieces } = source;
  const placeSide = (
    place: IBodyPlacing["now"],
    { frame, body, link, at, slides }: IRelationSide,
  ): IAutoMovieStagingResult<IAutoMovieRigidTransform> => {
    if (slides) {
      const placed: IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> = placeRelationSide(
        producer,
        source,
        frame,
        place,
        second,
        placing.side,
      );
      if (placed.success && placed.warnings) findings.push(...placed.warnings);
      return placed.success
        ? { success: true, value: placed.value.at }
        : placed;
    }
    if (body < 0) return { success: true, value: at };
    const links: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = place(
      body,
    );
    if (links.success && links.warnings) findings.push(...links.warnings);
    return links.success
      ? {
          success: true,
          value: AutoMovieGeometryRigidTransform.prepareCompose(readLinkFrame(links.value.frames, link))(
            at,
          ),
        }
      : links;
  };
  const { statement, from, rests }: IAutoMovieResolvedStatement = staging.statements[relation]!;
  if (statement.type !== "relation")
    throw new Error(`Statement ${relation} of a phase is no relation.`);
  const hold = statement.hold ?? sites[0]?.holds ?? sites[1]?.holds ?? {};
  const surfaces: boolean = statement.meet === "surfaces";
  const half: IAutoMovieRigidTransform = surfaces ? FACING : LINKED;
  const moving: IRelationSide = sides[borne];
  const { id, start, from: born, fixed } = staging.bodies[moving.body]!;

  const bearing: IAutoMovieStagingResult<IAutoMovieRigidTransform> = placeSide(
    placing.now,
    sides[1 - borne]!,
  );
  if (!bearing.success) return bearing;

  // A number that is held is taken. Every other one stays unknown until it is read.
  const values: (number | null)[] = AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.map((name, axis) => {
    const direction = hold[name];
    if (!direction) return 0;
    if (direction.type === "kept") return kept?.get(axis) ?? null;
    return direction.type === "held" && (direction.value === undefined || typeof direction.value === "number")
      ? direction.value ?? 0
      : null;
  });
  if (surfaces) {
    // A zero slip is relative to the first touch. A zero yaw is an angle in the bearing frame.
    for (const slip of [0, 1, 2])
      if (values[slip] === 0) values[slip] = kept?.get(slip) ?? null;
    rests?.forEach((rest, index) => {
      if (rest !== null) values[2 * index] = rest;
    });
  }
  if (values.includes(null)) {
    const known: boolean = fixed || Boolean((placing.piece
      ? placing.piece(moving.body)
      : findBodyPieces(pieces, moving.body, interval))?.place);
    const stated: boolean = AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.every(
      (name) => (hold[name] ?? { type: "held" }).type === "held",
    );
    if (
      !known &&
      !stated &&
      AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.some((name, index) =>
        values[index] === null && hold[name]?.type === "rested",
      )
    ) {
      const place: Float64Array | undefined = source.resting?.(relation, findings);
      if (place)
        values.forEach((value, index) => {
          // The placer leaves unchosen directions unset. Only a rested
          // component can replace an unknown from the body's movement.
          if (value === null && hold[AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES[index]!]?.type === "rested")
            values[index] = place[index]!;
        });
    }
    const begins: boolean = stated &&
      start !== null &&
      !(schedule.seconds[from]! >
      schedule.seconds[born]!);
    if (known || begins) {
      const other = placeSide(known ? placing.now : placing.begun, moving);
      if (!other.success) return other;
      const under = known ? bearing : placeSide(placing.begun, sides[1 - borne]!);
      if (!under.success) return under;
      const a: IAutoMovieRigidTransform = borne === 1 ? under.value : other.value;
      const b: IAutoMovieRigidTransform = borne === 1 ? other.value : under.value;
      if (retain && known)
        retain({
          bearing: bearing.value,
          borne: other.value,
          offset: moving.at === moving.place ? LINKED : AutoMovieGeometryRigidTransform.prepareRelative(moving.at)(moving.place),
          facing: half,
          reversed: borne === 0,
          held: values.slice(),
        });
      const read: Float64Array = directionsBetween(a, AutoMovieGeometryRigidTransform.prepareCompose(b)(half));
      values.forEach((value, index) => {
        if (value === null) values[index] = read[index]!;
      });
    }
    const unknown: number = values.findIndex(
      (value, index) => value === null && !(surfaces && index === 1),
    );
    if (unknown >= 0)
      return refuseMass(producer, "missing", relation, `A movement of ${id}`, `Relation ${relation} does not state where ${id} is along \`${AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES[unknown]!}\`, and no movement of ${id} is known at that second.`, `Give the movement of ${id}, or hold \`${AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES[unknown]!}\` at a number.`);
  }

  const between: IAutoMovieRigidTransform = frameFromDirections(
    values.map((value) => value ?? 0),
  );
  const frame: IAutoMovieRigidTransform = borne === 1
    ? AutoMovieGeometryRigidTransform.prepareCompose(AutoMovieGeometryRigidTransform.prepareCompose(bearing.value)(between))(
        AutoMovieGeometryRigidTransform.inverse(half),
      )
    : AutoMovieGeometryRigidTransform.prepareCompose(AutoMovieGeometryRigidTransform.prepareCompose(bearing.value)(half))(
        AutoMovieGeometryRigidTransform.inverse(between),
      );
  const give = (index: number, world: IAutoMovieRigidTransform): ISitePlace => {
    const { at, place }: IRelationSide = sides[index]!;
    const site: IAutoMovieRigSite | null = sites[index]!;
    const own: IAutoMovieRigidTransform = at === place
      ? world
      : AutoMovieGeometryRigidTransform.prepareCompose(world)(AutoMovieGeometryRigidTransform.prepareRelative(at)(place));
    const solid = solids[index];
    // A ground is stated in the world, and every other solid in its link.
    return {
      at: own,
      site,
      solid: solid
        ? { shape: solid, at: AutoMovieGeometryRigidTransform.prepareCompose(world)(AutoMovieGeometryRigidTransform.inverse(at)) }
        : null,
    };
  };
  return {
    success: true,
    value: [give(1 - borne, bearing.value), give(borne, frame)],
  };
}
