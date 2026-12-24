import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryRotationVectorOperations as Turns,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieRigSite,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IHeldFrame } from "./IHeldFrame";
import type { ISitePlace } from "./ISitePlace";
import { findBodyPieces } from "./findBodyPieces";
import { readLinkFrame } from "./readLinkFrame";
import { refuseMass } from "./refuseMass";

const DIRECTIONS = ["x", "y", "z", "turnX", "turnY", "turnZ"] as const;

const LINKED: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** The half turn about `+X` with which the second of two surfaces is read. */
const FACING: IAutoMovieRigidTransform = { position: LINKED.position, rotation: { x: 1, y: 0, z: 0, w: 0 } };

/**
 * Place both sides of a relation in the world at one second.
 *
 * The side that bears stands where its body has it. The other one follows from what the
 * relation holds, so its own body need not be placed. A direction that the relation does
 * not hold at a number is read from that body's movement. Two surfaces hold no place but
 * a slip of 0. Where they lie on each other is then read from the movement, or from the
 * begin of the body when they meet from its begin on.
 *
 * @param sides Both frames in their links, in the order of the relation.
 * @param borne Which of them belongs to the bodies that are borne.
 * @returns The side that bears, then the other one.
 */
export function placeRelationSites(
  producer: string,
  { staging, schedule, pieces }: {
    readonly staging: IAutoMovieResolvedStaging;
    readonly schedule: IAutoMovieResolvedSchedule;
    readonly pieces: readonly IAutoMovieResolvedPieces[];
  },
  interval: IAutoMovieMotionInterval,
  placing: IBodyPlacing,
  relation: number,
  sides: readonly [IHeldFrame, IHeldFrame],
  borne: 0 | 1,
): IAutoMovieStagingResult<readonly [ISitePlace, ISitePlace]> {
  const { statement, from }: IAutoMovieResolvedStatement = staging.statements[relation]!;
  if (statement.type !== "relation") throw new Error(`Statement ${relation} of a phase is no relation.`);
  const sites: readonly (IAutoMovieRigSite | null)[] = sides.map(({ body, site }) => (body < 0 || site < 0 ? null : staging.bodies[body]!.rig.rig.sites?.[site] ?? null));
  const hold = statement.hold ?? sites[0]?.holds ?? sites[1]?.holds ?? {};
  const surfaces: boolean = statement.meet === "surfaces";
  const half: IAutoMovieRigidTransform = surfaces ? FACING : LINKED;
  const moving: IHeldFrame = sides[borne];
  const { id, start, from: born, fixed } = staging.bodies[moving.body]!;

  const bearing: IAutoMovieStagingResult<IAutoMovieRigidTransform> = placeSide(placing.now, sides[1 - borne]!);
  if (!bearing.success) return bearing;

  // A number that is held is taken. Every other one stays unknown until it is read.
  const values: number[] = DIRECTIONS.map((name) => {
    const direction = hold[name];
    if (!direction) return 0;
    return direction.type === "held" && typeof direction.value === "number" ? direction.value : NaN;
  });
  if (surfaces) for (const slip of [0, 1, 2, 4]) if (values[slip] === 0) values[slip] = NaN;
  if (values.some((value) => value !== value)) {
    const known: boolean = fixed || (findBodyPieces(pieces, moving.body, interval)?.place ?? null) !== null;
    const stated: boolean = DIRECTIONS.every((name) => (hold[name] ?? { type: "held" }).type === "held");
    if (!known && !stated && DIRECTIONS.some((name) => hold[name]?.type === "rested")) {
      const chosen: IAutoMovieStagingResult<readonly AutoMovieKinematicsContactPlacing.IPlace[]> = AutoMovieKinematicsContactPlacing.place({ staging, schedule, pieces });
      if (!chosen.success) return chosen;
      const place: Float64Array | undefined = chosen.value.find((one) => one.statement === relation)?.values;
      if (place) values.forEach((value, index) => { if (value !== value) values[index] = place[index]!; });
    }
    const begins: boolean = stated && start !== null && !(schedule.seconds[from]! > schedule.seconds[born]!);
    if (known || begins) {
      const [a, b] = sides.map((side) => placeSide(known ? placing.now : placing.begun, side));
      if (!a!.success) return a!;
      if (!b!.success) return b!;
      const { position, rotation }: IAutoMovieRigidTransform = Rigid.prepareRelative(a!.value)(Rigid.prepareCompose(b!.value)(half));
      const read: Float64Array = Float64Array.of(position.x, position.y, position.z, 0, 0, 0);
      Turns.vectorOfTurn(rotation.x, rotation.y, rotation.z, rotation.w, read, 3);
      values.forEach((value, index) => { if (value !== value) values[index] = index < 3 ? read[index]! : read[index]! * Rotation.RAD2DEG; });
    }
    const unknown: number = values.findIndex((value, index) => value !== value && !(surfaces && index === 1));
    if (unknown >= 0)
      return refuseMass(producer, "missing", relation, `A movement of ${id}`, `Relation ${relation} does not state where ${id} is along \`${DIRECTIONS[unknown]!}\`, and no movement of ${id} is known at that second.`, `Give the movement of ${id}, or hold \`${DIRECTIONS[unknown]!}\` at a number.`);
  }

  const turn: Float64Array = new Float64Array(4);
  Turns.turnOfVector(values[3]! / Rotation.RAD2DEG, values[4]! / Rotation.RAD2DEG, values[5]! / Rotation.RAD2DEG, turn, 0);
  const between: IAutoMovieRigidTransform = {
    position: { x: values[0]!, y: values[1] === values[1] ? values[1]! : 0, z: values[2]! },
    rotation: { x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! },
  };
  const frame: IAutoMovieRigidTransform = borne === 1
    ? Rigid.prepareCompose(Rigid.prepareCompose(bearing.value)(between))(Rigid.inverse(half))
    : Rigid.prepareCompose(Rigid.prepareCompose(bearing.value)(half))(Rigid.inverse(between));
  const toSite = ({ at, place }: IHeldFrame, world: IAutoMovieRigidTransform): IAutoMovieRigidTransform =>
    (at === place ? world : Rigid.prepareCompose(world)(Rigid.prepareRelative(at)(place)));
  return { success: true, value: [
    { at: toSite(sides[1 - borne]!, bearing.value), site: sites[1 - borne]! },
    { at: toSite(moving, frame), site: sites[borne]! },
  ] };
}

/** Place the frame of one side in the world. */
function placeSide(
  place: (body: number) => IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep>,
  { body, link, at }: IHeldFrame,
): IAutoMovieStagingResult<IAutoMovieRigidTransform> {
  if (body < 0) return { success: true, value: at };
  const links: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = place(body);
  return links.success ? { success: true, value: Rigid.prepareCompose(readLinkFrame(links.value.frames, link))(at) } : links;
}
