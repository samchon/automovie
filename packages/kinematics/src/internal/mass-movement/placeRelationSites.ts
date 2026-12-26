import {
  AutoMovieGeometryRigReadingOperations as Reading,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryRotationVectorOperations as Turns,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IMovementSource } from "./IMovementSource";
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
      );
      return placed.success
        ? { success: true, value: placed.value.at }
        : placed;
    }
    if (body < 0) return { success: true, value: at };
    const links: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = place(
      body,
    );
    return links.success
      ? {
          success: true,
          value: Rigid.prepareCompose(readLinkFrame(links.value.frames, link))(
            at,
          ),
        }
      : links;
  };
  const { statement, from, rests }: IAutoMovieResolvedStatement = staging.statements[relation]!;
  if (statement.type !== "relation")
    throw new Error(`Statement ${relation} of a phase is no relation.`);
  const sites: readonly (IAutoMovieRigSite | null)[] = sides.map(
    ({ body, site }) => (body < 0 || site < 0
      ? null
      : (staging.bodies[body]!.rig.rig.sites?.[site] ?? null)),
  );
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
  const values: number[] = Reading.DIRECTION_NAMES.map((name) => {
    const direction = hold[name];
    if (!direction) return 0;
    return direction.type === "held" && typeof direction.value === "number"
      ? direction.value
      : NaN;
  });
  if (surfaces) {
    for (const slip of [0, 1, 2, 4]) if (values[slip] === 0) values[slip] = NaN;
    rests?.forEach((rest, index) => { if (rest !== null) values[2 * index] = rest; });
  }
  if (values.some(Number.isNaN)) {
    const known: boolean = fixed ||
      (findBodyPieces(pieces, moving.body, interval)?.place ??
      null) !== null;
    const stated: boolean = Reading.DIRECTION_NAMES.every(
      (name) => (hold[name] ?? { type: "held" }).type === "held",
    );
    if (
      !known &&
      !stated &&
      Reading.DIRECTION_NAMES.some((name) => hold[name]?.type === "rested")
    ) {
      // What is not met by a place is told by the pass that places the contacts.
      const place: Float64Array | undefined = (source.resting?.() ?? AutoMovieKinematicsContactPlacing.place({ staging, schedule, pieces }).value).find(
        (one) => one.statement === relation,
      )?.values;
      if (place)
        values.forEach((value, index) => { if (Number.isNaN(value))
        values[index] = place[index]!; });
    }
    const begins: boolean = stated &&
      start !== null &&
      !(schedule.seconds[from]! >
      schedule.seconds[born]!);
    if (known || begins) {
      const [a, b] = sides.map((side) =>
        placeSide(known ? placing.now : placing.begun, side),
      );
      if (!a!.success) return a!;
      if (!b!.success) return b!;
      const { position, rotation }: IAutoMovieRigidTransform = Rigid.prepareRelative(a!.value)(
        Rigid.prepareCompose(b!.value)(half),
      );
      const read: Float64Array = Float64Array.of(
        position.x,
        position.y,
        position.z,
        0,
        0,
        0,
      );
      Turns.vectorOfTurn(
        rotation.x,
        rotation.y,
        rotation.z,
        rotation.w,
        read,
        3,
      );
      values.forEach((value, index) => {
        if (Number.isNaN(value))
          values[index] = index < 3 ? read[index]! : read[index]! * Rotation.RAD2DEG;
      });
    }
    const unknown: number = values.findIndex(
      (value, index) => Number.isNaN(value) && !(surfaces && index === 1),
    );
    if (unknown >= 0)
      return refuseMass(producer, "missing", relation, `A movement of ${id}`, `Relation ${relation} does not state where ${id} is along \`${Reading.DIRECTION_NAMES[unknown]!}\`, and no movement of ${id} is known at that second.`, `Give the movement of ${id}, or hold \`${Reading.DIRECTION_NAMES[unknown]!}\` at a number.`);
  }

  const turn: Float64Array = new Float64Array(4);
  Turns.turnOfVector(
    values[3]! / Rotation.RAD2DEG,
    values[4]! / Rotation.RAD2DEG,
    values[5]! / Rotation.RAD2DEG,
    turn,
    0,
  );
  const between: IAutoMovieRigidTransform = {
    position: {
      x: values[0]!,
      y: Number.isNaN(values[1]) ? 0 : values[1]!,
      z: values[2]!,
    },
    rotation: { x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! },
  };
  const frame: IAutoMovieRigidTransform = borne === 1
    ? Rigid.prepareCompose(Rigid.prepareCompose(bearing.value)(between))(
        Rigid.inverse(half),
      )
    : Rigid.prepareCompose(Rigid.prepareCompose(bearing.value)(half))(
        Rigid.inverse(between),
      );
  const give = (index: number, world: IAutoMovieRigidTransform): ISitePlace => {
    const { body, link, at, place }: IRelationSide = sides[index]!;
    const site: IAutoMovieRigSite | null = sites[index]!;
    const own: IAutoMovieRigidTransform = at === place
      ? world
      : Rigid.prepareCompose(world)(Rigid.prepareRelative(at)(place));
    if (site?.surface.type !== "solid") return { at: own, site, solid: null };
    const { solid: named } = site.surface;
    const { rig } = staging.bodies[body]!;
    const solid: IAutoMovieRigSolid | undefined = rig.rig.links.find((one) => one.id === rig.links[link]!.id)!.solids.find(
      (one) => one.id === named,
    );
    // A ground is stated in the world, and every other solid in its link.
    return {
      at: own,
      site,
      solid: solid
        ? { shape: solid, at: Rigid.prepareCompose(world)(Rigid.inverse(at)) }
        : null,
    };
  };
  return {
    success: true,
    value: [give(1 - borne, bearing.value), give(borne, frame)],
  };
}
