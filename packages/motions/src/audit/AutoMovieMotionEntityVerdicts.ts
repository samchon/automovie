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
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieMotionEntityVerdicts,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieMotionPose,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The verdict report of an entity's motion: the physical bounds any animal,
 * vehicle or fixture plan meets whatever it means to do, read on the frames
 * the film draws of it (`AutoMovieEngineEntity.draw`).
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
 * costs one draw per frame read, and one pose per halving.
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
    const step: number = 1 / (props.rate ?? 24);

    // Every reading over its bound in the order they are read, each at the slot
    // of its bound and place.
    const over: IOver[] = [];
    const posed: (t: number) => IAutoMovieEntity.IPosed<Link, string> = (
      t: number,
    ): IAutoMovieEntity.IPosed<Link, string> => prepared.pose(plan.pose(t));

    // Each solid's drawn part, resolved from its id once, and the first solid
    // of that id, whose slot its readings take.
    const solids: readonly ISolid[] = props.shapes.map(
      (shape: IAutoMoviePhysicalShape): ISolid => {
        const part: number = model.parts.findIndex(
          (p: IAutoMovieModelPart): boolean => p.id === shape.id,
        );
        return {
          id: shape.id,
          slot: props.shapes.findIndex(
            (other: IAutoMoviePhysicalShape): boolean => other.id === shape.id,
          ),
          part,
          lowest: prepareLowest(model.parts[part], shape),
        };
      },
    );

    // Floor, frame by frame, keeping each frame's links and root height.
    const times: number[] = [];
    for (let k: number = 0; start + k * step <= end; ++k)
      times.push(start + k * step);
    const frames: IAutoMovieEntity.IPosed<Link, string>[] = [];
    const heights: number[] = [];
    const draw: ReturnType<typeof AutoMovieEngineEntity.prepareDraw> =
      AutoMovieEngineEntity.prepareDraw(model, prepared);
    for (const t of times) {
      const pose: IAutoMovieMotionPose<Link> = plan.pose(t);
      const drawn: IAutoMovieModel = draw(pose);
      for (const { id, slot, part, lowest } of solids) {
        const point: IAutoMovieVector3 | null = lowest(
          drawn.parts[part],
          pose.root,
        );
        if (point === null) continue;
        const value: number = ground(point.x, point.z) - point.y;
        if (value > AutoMovieEngineFilmTolerance.RIGID)
          over.push({
            slot,
            check: "floor",
            where: id,
            value,
            limit: AutoMovieEngineFilmTolerance.RIGID,
            time: t,
          });
      }
      frames.push(prepared.pose(pose));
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
            AutoMovieEngineVector3.subtract(point, points[i]!),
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
            AutoMovieEngineVector3.distance(here, predicted) >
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
          over.push({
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
      const value: number =
        -(heights[i - 1]! - 2 * heights[i]! + heights[i + 1]!) / (step * step);
      if (value > AutoMovieEngineGravity.STANDARD)
        over.push({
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
        const point: IAutoMovieVector3 = contact(t)!;
        const slip: number = Math.hypot(point.x - landed.x, point.z - landed.z);
        if (slip > AutoMovieEngineFilmTolerance.SLIP)
          over.push({
            slot,
            check: "slip",
            where: effector,
            value: slip,
            limit: AutoMovieEngineFilmTolerance.SLIP,
            time: t,
          });
        const lift: number = point.y - ground(point.x, point.z);
        if (lift > AutoMovieEngineFilmTolerance.SLIP)
          over.push({
            slot: slot + 1,
            check: "lift",
            where: effector,
            value: lift,
            limit: AutoMovieEngineFilmTolerance.SLIP,
            time: t,
          });
      }
    }

    // The worst reading of each slot, in the order their first ones are read.
    const worst: IAutoMovieMotionHumanVerdicts.IFinding[] = [];
    const kept: (number | undefined)[] = [];
    for (const { slot, check, where, value, limit, time } of over) {
      const place: number | undefined = kept[slot];
      const finding: IAutoMovieMotionHumanVerdicts.IFinding = {
        check,
        subject,
        act: "",
        instance: 0,
        value,
        limit,
        time: time,
        where,
      };
      if (place === undefined) {
        kept[slot] = worst.length;
        worst.push(finding);
      } else if (value > worst[place]!.value) worst[place] = finding;
    }
    const findings: IAutoMovieMotionHumanVerdicts.IFinding[] = [
      ...worst,
    ].sort(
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
 * A solid's lowest point in the world as the drawn model places its part: the
 * solid carried by its part's motion from the part's rest frame to its drawn
 * one, the drawn model standing at the pose's root. Null for a solid whose
 * part is not drawn.
 */
function prepareLowest(
  rest: IAutoMovieModelPart | undefined,
  shape: IAutoMoviePhysicalShape,
): Lowest {
  if (rest?.transform === undefined || rest.transform === null)
    return (): null => null;
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    rest.transform.rotation,
  );
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shape.transform.position,
    rest.transform.translation,
  );
  return (
    drawn: IAutoMovieModelPart | undefined,
    root: IAutoMovieRigidTransform,
  ): IAutoMovieVector3 | null => {
    if (drawn?.transform === undefined || drawn.transform === null) return null;
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      drawn.transform.rotation,
      unturn,
    );
    const placed: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        drawn.transform.translation,
        AutoMovieEngineQuaternion.rotateVector(turn, offset),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        turn,
        shape.transform.rotation,
      ),
    };
    const bounds: ReturnType<
      ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>
    > = AutoMovieEnginePhysics.preparePhysicalShapeBounds({
      ...shape,
      transform: placed,
    })(root);
    return {
      x: (bounds.min.x + bounds.max.x) / 2,
      y: bounds.min.y,
      z: (bounds.min.z + bounds.max.z) / 2,
    };
  };
}

/*
 * A solid's lowest point in the world, read at its drawn part and the pose's
 * root.
 */
type Lowest = (
  drawn: IAutoMovieModelPart | undefined,
  root: IAutoMovieRigidTransform,
) => IAutoMovieVector3 | null;

/*
 * A solid as the floor reads it.
 */
interface ISolid {
  /*
   * Its id, the part's.
   */
  id: string;

  /*
   * The slot of its readings.
   */
  slot: number;

  /*
   * Its part's place in the model; -1 for none.
   */
  part: number;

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
