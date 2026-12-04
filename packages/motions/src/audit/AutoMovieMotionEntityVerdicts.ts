import {
  AutoMovieEngineEntity,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieModelPart,
  IAutoMovieMotionEntityVerdicts,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieMotionPose,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditMotion } from "./internal/AutoMovieMotionHumanAuditMotion";

/**
 * The verdict report of an entity's motion: the physical bounds any animal,
 * vehicle or fixture plan meets whatever it means to do, read on the frames
 * the film draws of it.
 *
 * Use it as the whole-take check of a non-human motion, such as a legged gait
 * (`AutoMovieMotionLegged.move`), the way `AutoMovieMotionHumanVerdicts` checks
 * a performance. The report has the human report's shape, its findings named
 * by the entity's `subject`, with `act` left empty.
 *
 * The bounds, each the engine's film tolerance (`AutoMovieEngineFilmTolerance`):
 *
 * - `floor`: no drawn solid lies deeper than a rigid contact's press (`RIGID`,
 *   2 mm) under the ground beneath it.
 * - `slip` and `lift`: through each stance window given, a planted effector's
 *   contact neither slides nor leaves the ground by more than a planted foot's
 *   slip (`SLIP`, 5 mm) from where it touched down.
 * - `jump`: no link's origin steps by more than `JUMP` (5 mm): the
 *   displacement still there when the interval around it is `1 / (rate *
 *   2^HALVINGS)` long, 41 microseconds at 24 frames a second, in which a link
 *   at 100 m/s covers 4 mm. A frame interval is halved only for a link whose
 *   displacement departs by more than `JUMP` from the one the quadratic
 *   through the two displacements on each side predicts (the mean of its
 *   neighbours' near an end), as the human report's continuity reads its
 *   joints (`AutoMovieMotionHumanVerdicts`); each halving keeps the half the
 *   link moves farther over, so a step is followed to its instant while fast
 *   smooth motion shrinks with the interval.
 * - `pull`: the root never accelerates downward faster than gravity
 *   (`AutoMovieEngineGravity.STANDARD`), read by the second difference of its
 *   height over consecutive frames: feet and wheels push a body up but never
 *   pull it down, so only a free fall is that fast.
 *
 * `pull` reads metres per second squared and every other bound metres. The
 * worst reading of each bound at each place (a part, an effector, a link or
 * the root) is reported, at its film second. The report reads the plan's
 * frames at `rate` from `from` to `to`, and every stance's start and end; it
 * resolves one pose per frame read and one per halving.
 *
 * Skill and seed change nothing here; the report is a pure function of its
 * inputs.
 */
export namespace AutoMovieMotionEntityVerdicts {
  /**
   * How many times a frame interval whose displacement departs is halved: ten,
   * the human report's five quarterings.
   */
  export const HALVINGS: number = 10;

  /**
   * Read every bound on an entity's motion.
   *
   * @param props The plan, its model and solids, its stances, the ground and
   *   the frames to read.
   * @returns The report: clean when every bound holds, otherwise each bound's
   *   worst reading at each place.
   */
  export function read<Link extends string>(
    props: IAutoMovieMotionEntityVerdicts.IProps<Link>,
  ): IAutoMovieMotionHumanVerdicts.IReport {
    const { plan, model, subject } = props;
    const ground: (x: number, z: number) => number =
      props.ground ?? ((): number => 0);
    const prepared: IAutoMovieEntity.IPrepared<Link, string> =
      AutoMovieEngineEntity.prepare(plan.entity);
    const start: number = props.start ?? plan.start;
    const end: number = props.end ?? plan.end;
    const rate: number = props.rate ?? 24;
    const step: number = 1 / rate;

    // Keep each slot's worst finding in the order its first violation occurs.
    const worst: IAutoMovieMotionHumanVerdicts.IFinding[] = [];
    const kept: (number | undefined)[] = [];
    function record({ slot, check, where, value, limit, time }: IOver): void {
      const place: number | undefined = kept[slot];
      if (place !== undefined && !(value > worst[place]!.value)) return;
      const finding: IAutoMovieMotionHumanVerdicts.IFinding = {
        check,
        subject,
        act: "",
        instance: 0,
        value,
        limit,
        time,
        where,
      };
      if (place === undefined) {
        kept[slot] = worst.length;
        worst.push(finding);
      } else worst[place] = finding;
    }
    const posed: (t: number) => IAutoMovieEntity.IPosed<Link, string> = (
      t: number,
    ): IAutoMovieEntity.IPosed<Link, string> => prepared.pose(plan.pose(t));

    // Match each part with its first carrier, as the drawing reader does.
    const partById = new Map<string, IAutoMovieModelPart>();
    for (const part of model.parts)
      if (!partById.has(part.id)) partById.set(part.id, part);
    const carrierByPart = new Map<string, Link>();
    for (const body of prepared.entity.bodies)
      for (const id of body.parts)
        if (!carrierByPart.has(id)) carrierByPart.set(id, body.link);
    const rest = prepared.pose({ root: ORIGIN, links: {}, travels: {} }).links;
    const firstSolid = new Map<string, number>();
    const solids: readonly ISolid<Link>[] = props.shapes.map(
      (shape: IAutoMoviePhysicalShape, i: number): ISolid<Link> => {
        const carrier: Link | undefined = carrierByPart.get(shape.id);
        if (!firstSolid.has(shape.id)) firstSolid.set(shape.id, i);
        return {
          id: shape.id,
          slot: firstSolid.get(shape.id)!,
          carrier,
          lowest: prepareLowest(
            partById.get(shape.id),
            shape,
            carrier === undefined ? ORIGIN : rest[carrier],
          ),
        };
      },
    );

    // Floor, frame by frame, keeping each frame's links and root height.
    const times: number[] =
      end < start ? [] : AutoMovieMotionHumanAuditMotion.grid(start, end, rate);
    const widths: number[] = times.slice(1).map(
      (time: number, i: number): number => time - times[i]!,
    );
    const frames: IAutoMovieEntity.IPosed<Link, string>[] = [];
    const heights: number[] = [];
    for (const t of times) {
      const pose: IAutoMovieMotionPose<Link> = plan.pose(t);
      const frame: IAutoMovieEntity.IPosed<Link, string> = prepared.pose(pose);
      for (const { id, slot, carrier, lowest } of solids) {
        const point: IAutoMovieVector3 | null = lowest(
          carrier === undefined ? pose.root : frame.links[carrier],
        );
        if (point === null) continue;
        const value: number = ground(point.x, point.z) - point.y;
        if (value > AutoMovieEngineFilmTolerance.RIGID)
          record({
            slot,
            check: "floor",
            where: id,
            value,
            limit: AutoMovieEngineFilmTolerance.RIGID,
            time: t,
          });
      }
      frames.push(frame);
      heights.push(pose.root.position.y);
    }

    // Jump: a frame interval whose displacement departs from its neighbours'
    // is halved toward its larger half until the step left is read.
    const links: Link[] =
      frames.length === 0 ? [] : (Object.keys(frames[0]!.links) as Link[]);
    for (let l: number = 0; l < links.length; ++l) {
      const link: Link = links[l]!;
      const points: readonly IAutoMovieVector3[] = frames.map(
        (frame: IAutoMovieEntity.IPosed<Link, string>): IAutoMovieVector3 =>
          frame.links[link].position,
      );
      const moves: readonly IAutoMovieVector3[] = points
        .slice(1)
        .map(
          (point: IAutoMovieVector3, i: number): IAutoMovieVector3 =>
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(point, points[i]!),
              step / widths[i]!,
            ),
        );
      for (let i: number = 0; i + 1 < frames.length; ++i) {
        const here: IAutoMovieVector3 = moves[i]!;
        const before: IAutoMovieVector3 = i > 0 ? moves[i - 1]! : here;
        const after: IAutoMovieVector3 =
          i + 2 < frames.length ? moves[i + 1]! : here;
        const predicted: IAutoMovieVector3 =
          i >= 2 && i + 3 < frames.length
            ? AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.add(
                  AutoMovieEngineVector3.scale(
                    AutoMovieEngineVector3.add(before, after),
                    4,
                  ),
                  AutoMovieEngineVector3.scale(
                    AutoMovieEngineVector3.add(moves[i - 2]!, moves[i + 2]!),
                    -1,
                  ),
                ),
                1 / 6,
              )
            : AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.add(before, after),
                1 / 2,
              );
        if (
          !(
            (AutoMovieEngineVector3.distance(here, predicted) * widths[i]!) / step >
            AutoMovieEngineFilmTolerance.JUMP
          )
        )
          continue;
        let low: number = times[i]!;
        let high: number = times[i + 1]!;
        let first: IAutoMovieVector3 = points[i]!;
        let last: IAutoMovieVector3 = points[i + 1]!;
        for (let level: number = 0; level < HALVINGS; ++level) {
          const middle: number = (low + high) / 2;
          const between: IAutoMovieVector3 = posed(middle).links[link].position;
          if (
            AutoMovieEngineVector3.distance(first, between) >=
            AutoMovieEngineVector3.distance(between, last)
          ) {
            high = middle;
            last = between;
          } else {
            low = middle;
            first = between;
          }
        }
        const value: number = AutoMovieEngineVector3.distance(first, last);
        if (value > AutoMovieEngineFilmTolerance.JUMP)
          record({
            slot: solids.length + l,
            check: "jump",
            where: link,
            value,
            limit: AutoMovieEngineFilmTolerance.JUMP,
            time: low,
          });
      }
    }

    // Pull: the root's downward acceleration by the second difference of its
    // height over consecutive frames.
    const pull: number = solids.length + links.length;
    for (let i: number = 1; i + 1 < heights.length; ++i) {
      const before: number = widths[i - 1]!;
      const after: number = widths[i]!;
      const incoming: number = (heights[i]! - heights[i - 1]!) / before;
      const outgoing: number = (heights[i + 1]! - heights[i]!) / after;
      const value: number = (2 * (incoming - outgoing)) / (before + after);
      if (value > AutoMovieEngineGravity.STANDARD)
        record({
          slot: pull,
          check: "pull",
          where: "root",
          value,
          limit: AutoMovieEngineGravity.STANDARD,
          time: times[i]!,
        });
    }

    // Slip and lift, through each stance, at the slots of the first stance of
    // its effector.
    const stances: readonly IAutoMovieMotionEntityVerdicts.IStance[] =
      props.stances ?? [];
    for (const stance of stances) {
      const effector: string = stance.effector;
      const touchdown: number = Math.max(stance.start, start);
      const liftoff: number = Math.min(stance.end, end);
      if (!(liftoff > touchdown)) continue;
      const contact: (t: number) => IAutoMovieVector3 | undefined = (
        t: number,
      ): IAutoMovieVector3 | undefined =>
        posed(t).effectors[effector]?.position;
      const landed: IAutoMovieVector3 | undefined = contact(touchdown);
      if (landed === undefined) continue;
      const slot: number =
        pull +
        1 +
        2 *
          stances.findIndex(
            (other: IAutoMovieMotionEntityVerdicts.IStance): boolean =>
              other.effector === effector,
          );
      const reads: number[] = [touchdown, liftoff];
      for (let t: number = touchdown + step; t < liftoff; t += step)
        reads.push(t);
      for (const t of reads) {
        const point: IAutoMovieVector3 = t === touchdown ? landed : contact(t)!;
        const slip: number = Math.hypot(point.x - landed.x, point.z - landed.z);
        if (slip > AutoMovieEngineFilmTolerance.SLIP)
          record({
            slot,
            check: "slip",
            where: effector,
            value: slip,
            limit: AutoMovieEngineFilmTolerance.SLIP,
            time: t,
          });
        const lift: number = point.y - ground(point.x, point.z);
        if (lift > AutoMovieEngineFilmTolerance.SLIP)
          record({
            slot: slot + 1,
            check: "lift",
            where: effector,
            value: lift,
            limit: AutoMovieEngineFilmTolerance.SLIP,
            time: t,
          });
      }
    }

    const findings: IAutoMovieMotionHumanVerdicts.IFinding[] = worst.sort(
      (
        a: IAutoMovieMotionHumanVerdicts.IFinding,
        b: IAutoMovieMotionHumanVerdicts.IFinding,
      ): number =>
        a.time - b.time ||
        (a.check < b.check ? -1 : a.check > b.check ? 1 : 0),
    );
    return { clean: findings.length === 0, findings };
  }
}

/*
 * A solid's lowest point in the world, following the same carrier as its
 * drawn part. The resting shape is already expressed in the model frame.
 */
function prepareLowest(
  part: IAutoMovieModelPart | undefined,
  shape: IAutoMoviePhysicalShape,
  rest: IAutoMovieRigidTransform,
): Lowest {
  const transform: IAutoMovieModelPart["transform"] | undefined = part?.transform;
  if (transform === null || transform === undefined) return (): null => null;
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    rest.rotation,
  );
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shape.transform.position,
    rest.position,
  );
  const rotation: IAutoMovieQuaternion = { ...shape.transform.rotation };
  const boundsAt = AutoMovieEnginePhysics.preparePhysicalShapeBoundsFromFrame(
    shape,
  );
  return (world: IAutoMovieRigidTransform): IAutoMovieVector3 => {
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      world.rotation,
      unturn,
    );
    const bounds: ReturnType<typeof boundsAt> = boundsAt(
      AutoMovieEngineVector3.add(
        world.position,
        AutoMovieEngineQuaternion.rotateVector(turn, offset),
      ),
      AutoMovieEngineQuaternion.multiply(turn, rotation),
    );
    return {
      x: (bounds.min.x + bounds.max.x) / 2,
      y: bounds.min.y,
      z: (bounds.min.z + bounds.max.z) / 2,
    };
  };
}

/*
 * A solid's lowest point at its carrier's world frame.
 */
type Lowest = (world: IAutoMovieRigidTransform) => IAutoMovieVector3 | null;

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/*
 * A solid as the floor reads it.
 */
interface ISolid<Link extends string> {
  /*
   * Its id, the part's.
   */
  id: string;

  /*
   * The slot of its readings.
   */
  slot: number;

  /*
   * Its part's link, when the rig carries that part.
   */
  carrier: Link | undefined;

  /*
   * Its lowest point.
   */
  lowest: Lowest;
}

/*
 * A reading over its bound.
 */
interface IOver {
  /*
   * The slot of its bound and place.
   */
  slot: number;

  /*
   * The bound.
   */
  check: string;

  /*
   * The place.
   */
  where: string;

  /*
   * The reading.
   */
  value: number;

  /*
   * The bound's limit.
   */
  limit: number;

  /*
   * Its film second.
   */
  time: number;
}
