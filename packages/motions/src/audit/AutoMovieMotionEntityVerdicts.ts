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
  IAutoMovieMotionEntityPlan,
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

  /** What a report reads. */
  export interface IProps<Link extends string> {
    /** The name the findings carry for the entity. */
    subject: string;

    /** The entity's motion. */
    plan: IAutoMovieMotionEntityPlan<Link>;

    /** The model the entity draws, at rest (`AutoMovieEngineEntity.draw`). */
    model: IAutoMovieModel;

    /**
     * The model's solids at rest, in its own frame, each named by the part it
     * belongs to (`AutoMovieArchetype.shapes`); a part with none is not read
     * against the ground.
     */
    shapes: readonly IAutoMoviePhysicalShape[];

    /**
     * The windows an effector is planted over, film seconds, such as a legged
     * plan's stances (`IAutoMovieMotionLegged.IPlan.stances`); none when
     * absent.
     */
    stances?: readonly IStance[];

    /** The ground's height under a point, metres; level at 0 when absent. */
    ground?: (x: number, z: number) => number;

    /** Frames read a second; 24 when absent. */
    rate?: number;

    /** The first film second read; the plan's start when absent. */
    from?: number;

    /** The last film second read; the plan's end when absent. */
    to?: number;
  }

  /** A window an effector is planted over. */
  export interface IStance {
    /** The effector's id. */
    effector: string;

    /** The touchdown, film seconds. */
    start: number;

    /** The lift-off, film seconds; `Infinity` for one that stays down. */
    end: number;
  }

  /**
   * Read every bound on an entity's motion.
   *
   * @param props The plan, its model and solids, its stances, the ground and
   *   the frames to read.
   * @returns The report: clean when every bound holds, otherwise each bound's
   *   worst reading at each place.
   */
  export function read<Link extends string>(
    props: IProps<Link>,
  ): IAutoMovieMotionHumanVerdicts.IReport {
    const { plan, model, subject } = props;
    const ground: (x: number, z: number) => number =
      props.ground ?? ((): number => 0);
    const prepared: IAutoMovieEntity.IPrepared<Link, string> =
      AutoMovieEngineEntity.prepare(plan.entity);
    const from: number = props.from ?? plan.from;
    const to: number = props.to ?? plan.to;
    const step: number = 1 / (props.rate ?? 24);
    const worst: Map<string, IAutoMovieMotionHumanVerdicts.IFinding> =
      new Map();
    function note(
      check: string,
      where: string,
      value: number,
      limit: number,
      seconds: number,
    ): void {
      if (!(value > limit)) return;
      const key: string = `${check}|${where}`;
      const known: IAutoMovieMotionHumanVerdicts.IFinding | undefined =
        worst.get(key);
      if (known === undefined || value > known.value)
        worst.set(key, {
          check,
          subject,
          act: "",
          instance: 0,
          value,
          limit,
          seconds,
          where,
        });
    }
    const rests: Map<string, IAutoMovieModelPart> = new Map(
      model.parts.map((part: IAutoMovieModelPart): [string, IAutoMovieModelPart] => [
        part.id,
        part,
      ]),
    );
    function posed(seconds: number): IAutoMovieEntity.IPosed<Link, string> {
      return prepared.pose(plan.pose(seconds));
    }

    // Floor, frame by frame, keeping each frame's links and root height.
    const times: number[] = [];
    for (let k: number = 0; from + k * step <= to; ++k)
      times.push(from + k * step);
    const frames: IAutoMovieEntity.IPosed<Link, string>[] = [];
    const heights: number[] = [];
    for (const seconds of times) {
      const pose: IAutoMovieMotionPose<Link> = plan.pose(seconds);
      const drawn: IAutoMovieModel = AutoMovieEngineEntity.draw(
        model,
        prepared,
        pose,
      );
      for (const shape of props.shapes) {
        const point: IAutoMovieVector3 | null = lowest(
          rests.get(shape.id),
          drawn.parts.find(
            (part: IAutoMovieModelPart): boolean => part.id === shape.id,
          ),
          shape,
          pose.root,
        );
        if (point !== null)
          note(
            "floor",
            shape.id,
            ground(point.x, point.z) - point.y,
            AutoMovieEngineFilmTolerance.RIGID,
            seconds,
          );
      }
      frames.push(prepared.pose(pose));
      heights.push(pose.root.position.y);
    }

    // Jump: a frame interval whose displacement departs from its neighbours'
    // is halved toward its larger half until the step left is read.
    const links: Link[] =
      frames.length === 0 ? [] : (Object.keys(frames[0]!.links) as Link[]);
    for (const link of links) {
      const point = (i: number): IAutoMovieVector3 =>
        frames[i]!.links[link].position;
      const moved = (i: number): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(point(i + 1), point(i));
      for (let i: number = 0; i + 1 < frames.length; ++i) {
        const here: IAutoMovieVector3 = moved(i);
        const before: IAutoMovieVector3 = i > 0 ? moved(i - 1) : here;
        const after: IAutoMovieVector3 =
          i + 2 < frames.length ? moved(i + 1) : here;
        const predicted: IAutoMovieVector3 =
          i >= 2 && i + 3 < frames.length
            ? AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.add(
                  AutoMovieEngineVector3.scale(
                    AutoMovieEngineVector3.add(before, after),
                    4,
                  ),
                  AutoMovieEngineVector3.scale(
                    AutoMovieEngineVector3.add(moved(i - 2), moved(i + 2)),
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
        let first: IAutoMovieVector3 = point(i);
        let last: IAutoMovieVector3 = point(i + 1);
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
        note(
          "jump",
          link,
          AutoMovieEngineVector3.distance(first, last),
          AutoMovieEngineFilmTolerance.JUMP,
          low,
        );
      }
    }

    // Pull: the root's downward acceleration by the second difference of its
    // height over consecutive frames.
    for (let i: number = 1; i + 1 < heights.length; ++i)
      note(
        "pull",
        "root",
        -(heights[i - 1]! - 2 * heights[i]! + heights[i + 1]!) / (step * step),
        AutoMovieEngineGravity.STANDARD,
        times[i]!,
      );

    // Slip and lift, through each stance.
    for (const stance of props.stances ?? []) {
      const start: number = Math.max(stance.start, from);
      const end: number = Math.min(stance.end, to);
      if (!(end > start)) continue;
      const contact = (seconds: number): IAutoMovieVector3 | undefined =>
        posed(seconds).effectors[stance.effector]?.position;
      const landed: IAutoMovieVector3 | undefined = contact(start);
      if (landed === undefined) continue;
      const reads: number[] = [start, end];
      for (let t: number = start + step; t < end; t += step) reads.push(t);
      for (const seconds of reads) {
        const point: IAutoMovieVector3 = contact(seconds)!;
        note(
          "slip",
          stance.effector,
          Math.hypot(point.x - landed.x, point.z - landed.z),
          AutoMovieEngineFilmTolerance.SLIP,
          seconds,
        );
        note(
          "lift",
          stance.effector,
          point.y - ground(point.x, point.z),
          AutoMovieEngineFilmTolerance.SLIP,
          seconds,
        );
      }
    }
    const findings: IAutoMovieMotionHumanVerdicts.IFinding[] = [
      ...worst.values(),
    ].sort(
      (
        a: IAutoMovieMotionHumanVerdicts.IFinding,
        b: IAutoMovieMotionHumanVerdicts.IFinding,
      ): number =>
        a.seconds - b.seconds ||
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
function lowest(
  rest: IAutoMovieModelPart | undefined,
  drawn: IAutoMovieModelPart | undefined,
  shape: IAutoMoviePhysicalShape,
  root: IAutoMovieRigidTransform,
): IAutoMovieVector3 | null {
  if (
    rest?.transform === undefined ||
    rest.transform === null ||
    drawn?.transform === undefined ||
    drawn.transform === null
  )
    return null;
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    drawn.transform.rotation,
    AutoMovieEngineQuaternion.inverse(rest.transform.rotation),
  );
  const placed: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(
      drawn.transform.translation,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(
          shape.transform.position,
          rest.transform.translation,
        ),
      ),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(turn, shape.transform.rotation),
  };
  const bounds: ReturnType<typeof AutoMovieEnginePhysics.physicalShapeBounds> =
    AutoMovieEnginePhysics.physicalShapeBounds(root, {
    ...shape,
    transform: placed,
  });
  return {
    x: (bounds.min.x + bounds.max.x) / 2,
    y: bounds.min.y,
    z: (bounds.min.z + bounds.max.z) / 2,
  };
}
