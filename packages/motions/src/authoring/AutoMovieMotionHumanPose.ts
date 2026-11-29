import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../body/internal/readHumanBone";
import { AutoMovieMotionHumanJoints } from "../compose/internal/AutoMovieMotionHumanJoints";
import { motionHumanChannel } from "../compose/internal/motionHumanChannel";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanMinimumJerkSpline } from "../posture/internal/HumanMinimumJerkSpline";
import { HumanQuinticSegment } from "../posture/internal/HumanQuinticSegment";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { minimizeHumanBrent } from "../posture/internal/minimizeHumanBrent";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Poses the whole body: key postures on the act's clock, angles added over
 * the posture before them, and the root's keyed rigid placement off the feet.
 *
 * These commands move the body; a base (`AutoMovieMotionHumanBase`) holds what
 * carries it. Keyed values move on the minimum-jerk path through the keys at
 * their instants (Flash and Hogan 1985): continuous in position, rate and
 * acceleration at every interior key and at rest only at the first and the
 * last, so a body moving through several keys does not stop at each. A law
 * that wants a stop at a key gives two keys of the same posture.
 *
 * Use it when no mechanism owner states the movement: a stage pose, a startle,
 * a body tipping off its feet. Prefer the owner that names the mechanism, since
 * it keeps contacts and ranges for you: a planted lean is
 * `AutoMovieMotionHumanTrunk.lean`'s, a head roll
 * `AutoMovieMotionHumanLook.tilt`'s, a moving hand or foot
 * `AutoMovieMotionHumanReach`'s or `AutoMovieMotionHumanFoot`'s, and a
 * ballistic arc `AutoMovieMotionHumanFlight.ballistic`'s. Skill and seed
 * change nothing here: a key is exactly what the law states.
 */
export namespace AutoMovieMotionHumanPose {
  /**
   * Holds whole-body key postures at instants of the act and moves between
   * them.
   *
   * The root's position, the heading and tips (yaw, pitch, roll) and every
   * joint any key names move on the minimum-jerk path through the keys at
   * their instants, at rest only at the first and the last key; a joint a key
   * leaves out is read as zero there, and a heading or tip moves the short way
   * round. The path never leaves a joint's range: each joint axis's extrema
   * on every segment are found at preparation (bracketed on a grid and refined
   * by Brent's method), and a path that passes the range is refused, never
   * clamped. A limb goal stands still: each limb either holds the same goal in
   * every key or none, since a moving goal is `AutoMovieMotionHumanReach`'s or
   * `AutoMovieMotionHumanFoot`'s.
   *
   * Use it for a held stage pose, a sequence of shapes the law states outright,
   * or a whole-body movement through named attitudes; for angles over whatever
   * the body already does use `add`, and to move the body off its feet with
   * the joints untouched use `root`. Root positions are metres and angles
   * degrees, in the world, as a posture holds them.
   *
   * The part is a primitive on `channels` (every channel when absent) from
   * the first key's instant to the last's; the channels it claims are the
   * keys' alone over that window. It reports no defaults and emits no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the keys, the channels and the support.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `keys` for fewer
   *   than two keys (fix: give at least two keys at rising instants); on
   *   `keys[i].at` for an instant not after the one before (fix: order the
   *   keys by their instants); on `keys[i].posture.limbs` (or `.rotation`,
   *   `.digits`) for a limb goal, whole-body rotation or digit goal that
   *   differs from the first key's (fix: hold the same goals in every key and
   *   move a limb with `AutoMovieMotionHumanReach` or
   *   `AutoMovieMotionHumanFoot`); on `keys[i].posture` for the key nearest a
   *   second where a joint axis's path passes its range, with the overshoot in
   *   degrees and the range as feasible (fix: keep the keys' angles farther
   *   from the range's end, space the keys farther apart, or stop at the key
   *   with a second key of the same posture).
   * @throws {Error} Always when `support` is given: resting a key posture on
   *   a support is declared but not implemented, and no law may pass it.
   */
  export function keys<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IKeys<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    if (props.support !== undefined)
      return pendingAuthoringMember(
        "AutoMovieMotionHumanPose.keys with a support",
        "M1",
        [context, props],
      );
    const times: readonly number[] = timed(props.phases, props.keys);
    const first: IAutoMovieMotionHumanPosture = props.keys[0]!.posture;
    props.keys.forEach(
      (key: IAutoMovieMotionHumanPose.IKey<Instant>, i: number): void => {
        for (const field of ["limbs", "rotation", "digits"] as const)
          if (
            JSON.stringify(key.posture[field] ?? null) !==
            JSON.stringify(first[field] ?? null)
          )
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: `keys[${i}].posture.${field}`,
              value: key.posture[field],
              reason: `the key's ${field} differ from the first key's; a key posture moves its root, heading, tips and joints only`,
              fix: "hold the same limb goals in every key, and move a limb with Reach or Foot",
            });
      },
    );
    // Every key as one coordinate vector: the root's position, the heading
    // and tips, then each joint any key names (zero where a key leaves it
    // out), in the keys' own order, so the spline is a closed form of them.
    const bones: AutoMovieHumanoidBone[] = [];
    for (const key of props.keys)
      for (const bone of Object.keys(key.posture.joints) as AutoMovieHumanoidBone[])
        if (!bones.includes(bone)) bones.push(bone);
    const coordinates: number[][] = unwrapped(
      props.keys.map(
        (key: IAutoMovieMotionHumanPose.IKey<Instant>): number[] => [
          key.posture.root.x,
          key.posture.root.y,
          key.posture.root.z,
          key.posture.yaw,
          key.posture.pitch,
          key.posture.roll,
          ...bones.flatMap((bone: AutoMovieHumanoidBone): number[] => [
            ...(key.posture.joints[bone] ?? ZERO),
          ]),
        ],
      ),
      [3, 4, 5],
    );
    admitRanges(context.body, times, coordinates, bones, props.keys);
    const spline: (seconds: number) => number[] = prepareViaPoints(
      times,
      coordinates,
    );
    return part({
      primitives: [
        {
          channels: props.channels ?? motionHumanChannel.ORDER,
          from: times[0]!,
          to: times[times.length - 1]!,
          write: (
            _posture: IAutoMovieMotionHumanPosture,
            seconds: number,
          ): IAutoMovieMotionHumanPosture => {
            const x: number[] = spline(seconds);
            const joints: IAutoMovieMotionHumanPosture["joints"] = {};
            bones.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
              joints[bone] = [x[6 + 3 * i]!, x[7 + 3 * i]!, x[8 + 3 * i]!];
            });
            return {
              ...first,
              root: { x: x[0]!, y: x[1]!, z: x[2]! },
              yaw: x[3]!,
              pitch: x[4]!,
              roll: x[5]!,
              joints,
            };
          },
        },
      ],
    });
  }

  /**
   * Adds clinical angles over the posture before them through a window: a
   * startle's neck flexion, a fist's curl, a stage's angles over a fall.
   *
   * Each bone's `[flexion, abduction, twist]` is added to what the posture
   * before it holds, a bone it holds none for read as zero. The part is one
   * `layer`-stage modifier on the channels of the angles' bones, named
   * `pose.add` with its window's instants and its bones; its influence weighs
   * the angles, so they leave and return to the posture before it. It claims
   * no channel, reports no defaults and emits no events.
   *
   * Use it to flavour an action another owner drives: a flinch over a walk, a
   * curled hand over a reach. For a whole pose stated outright use `keys`; for
   * a head roll use `AutoMovieMotionHumanLook.tilt`. Angles are degrees in
   * each bone's clinical axes; the sum is not checked against the range, so
   * keep the added angles within what the posture beneath leaves. Skill and
   * seed change nothing here.
   *
   * @param _context The occurrence's context, which the angles do not read.
   * @param props The phases, the window and the angles.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as the phases'
   *   influence refuses its window: on `to` when it does not follow `from`, on
   *   `rise` or `fall` when the ramps exceed the window, on `peak` outside 0
   *   to 1 (fix: close the window after it opens, with ramps that fit and a
   *   peak from 0 to 1).
   */
  export function add<Instant extends string>(
    _context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IAdd<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const bones: AutoMovieHumanoidBone[] = Object.keys(
      props.angles,
    ) as AutoMovieHumanoidBone[];
    const modifier: IAutoMovieMotionHumanModifier = {
      name: `pose.add ${props.from}-${props.to} ${bones.join(",")}`,
      stage: "layer",
      channels: AutoMovieMotionHumanJoints.channels(props.angles),
      influence: props.phases.influence(props),
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...write.posture.joints,
        };
        for (const bone of bones) {
          const was: readonly [number, number, number] = joints[bone] ?? ZERO;
          const more: readonly [number, number, number] = props.angles[bone]!;
          joints[bone] = [was[0] + more[0], was[1] + more[1], was[2] + more[2]];
        }
        return { ...write.posture, joints };
      },
    };
    return part({ modifiers: [modifier] });
  }

  /**
   * Places the root rigidly along keys, keeping no plant: a body falling,
   * tipping or carried off its feet.
   *
   * Each key is the rig origin's position and the whole body's attitude, in
   * the root's placement as the act was entered (`frame: "entry"`, the
   * default) or in the world. The position and the attitude's heading and tips
   * (yaw, pitch, roll, each the short way round, so attitudes stay within one
   * chart: pitch within a quarter turn) move on the minimum-jerk path through
   * the keys at their instants, at rest only at the first and the last. The
   * joints and limb goals stay as the posture before it holds them.
   *
   * Use it for a fall, a tip, a lift or a carry, where nothing plants the
   * feet; a body travelling on its feet is `AutoMovieMotionHumanStep`'s, and a
   * free flight under gravity `AutoMovieMotionHumanFlight.ballistic`'s.
   * Positions are metres. Skill and seed change nothing here.
   *
   * The part is a primitive on the root and the trunk (whose channel owns the
   * pitch and the roll) from the first key's instant to the last's. It reports
   * no defaults and emits no events.
   *
   * @param context The occurrence's context; its entry posture is the `entry`
   *   frame.
   * @param props The phases, the keys and the frame.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `keys` for fewer
   *   than two keys (fix: give at least two keys at rising instants); on
   *   `keys[i].at` for an instant not after the one before (fix: order the
   *   keys by their instants).
   */
  export function root<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IRoot<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const times: readonly number[] = timed(props.phases, props.keys);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const base: IAutoMovieRigidTransform =
      (props.frame ?? "entry") === "entry"
        ? { position: entry.root, rotation: humanPostureHeading(entry) }
        : { position: ZERO_VECTOR, rotation: IDENTITY };
    // The keys in the world, fixed once.
    const placed: readonly IAutoMovieRigidTransform[] = props.keys.map(
      (key: IAutoMovieMotionHumanPose.IRootKey<Instant>): IAutoMovieRigidTransform => ({
        position: AutoMovieEngineVector3.add(
          base.position,
          AutoMovieEngineQuaternion.rotateVector(base.rotation, key.root.position),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(base.rotation, key.root.rotation),
        ),
      }),
    );
    // Each key as its position and its attitude's heading and tips, the
    // angles kept in one chart from key to key.
    const spline: (seconds: number) => number[] = prepareViaPoints(
      times,
      unwrapped(
        placed.map((key: IAutoMovieRigidTransform): number[] => {
          const angles: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> =
            humanPostureHeading.angles(key.rotation);
          return [
            key.position.x,
            key.position.y,
            key.position.z,
            angles.yaw,
            angles.pitch,
            angles.roll,
          ];
        }),
        [3, 4, 5],
      ),
    );
    return part({
      primitives: [
        {
          channels: ROOT_CHANNELS,
          from: times[0]!,
          to: times[times.length - 1]!,
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
          ): IAutoMovieMotionHumanPosture => {
            const x: number[] = spline(seconds);
            return {
              ...posture,
              root: { x: x[0]!, y: x[1]!, z: x[2]! },
              yaw: x[3]!,
              pitch: x[4]!,
              roll: x[5]!,
            };
          },
        },
      ],
    });
  }
}

/*
 * The channels the root's placement writes: the root (position and heading)
 * and the trunk (the tips).
 */
const ROOT_CHANNELS: readonly AutoMovieMotionHumanChannel[] = ["root", "trunk"];

/*
 * How many intervals of a segment the range check reads to bracket each
 * column's extrema before Brent's method refines them.
 */
const RANGE_GRID: number = 32;

/*
 * The time tolerance of that refinement, seconds: a millisecond.
 */
const BRENT_SECONDS: number = 1e-3;

/*
 * How far past a range end a path may lie before it is refused, degrees: the
 * engine's joint-limit tolerance, so a key authored at the end itself passes.
 */
const RANGE_TOLERANCE: number = AutoMovieEngineRomTolerance;

/*
 * The clinical axes' names, for the refusal.
 */
const AXES: readonly string[] = ["flexion", "abduction", "twist"];

/*
 * One axis's range, as the rig's constraint gives it.
 */
type AngleRange = NonNullable<
  NonNullable<ReturnType<typeof AutoMovieEngineKinematics.getConstraint>>["twist"]
>;
/*
 * The angles of a bone the posture holds none for.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];

/*
 * The world origin and the identity attitude, the `world` frame.
 */
const ZERO_VECTOR: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * The writers a part may carry; every other field is empty.
 */
interface IPartFields {
  primitives?: readonly IAutoMovieMotionHumanPrimitive[];
  modifiers?: readonly IAutoMovieMotionHumanModifier[];
}

/*
 * A key's instant, which every keyed command orders.
 */
interface IKeyed<Instant extends string> {
  at: Instant;
}

/*
 * A part carrying the given writers and nothing else.
 */
function part(fields: IPartFields): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: fields.primitives ?? [],
    modifiers: fields.modifiers ?? [],
    events: [],
    claims: [],
    defaults: [],
    leans: [],
    attachments: [],
  };
}

/*
 * The keys' seconds, refused when there are fewer than two or an instant does
 * not come after the one before.
 */
function timed<Instant extends string>(
  phases: IAutoMovieMotionHumanPhases<Instant>,
  keys: readonly IKeyed<Instant>[],
): number[] {
  if (keys.length < 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "keys",
      value: keys.length,
      feasible: { kind: "range", minimum: 2, maximum: null, unit: "" },
      reason: `${keys.length} key cannot make a movement`,
      fix: "give at least two keys at rising instants",
    });
  const times: number[] = keys.map((key: IKeyed<Instant>): number =>
    phases.at(key.at),
  );
  times.forEach((seconds: number, i: number): void => {
    if (i > 0 && !(seconds > times[i - 1]!))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `keys[${i}].at`,
        value: keys[i]!.at,
        feasible: {
          kind: "range",
          minimum: times[i - 1]!,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `"${keys[i]!.at}" falls at ${seconds} s, not after the key before at ${times[i - 1]} s`,
        fix: "order the keys by their instants, each after the one before",
      });
  });
  return times;
}

/*
 * The minimum-jerk path through key coordinates at their seconds (Flash and
 * Hogan 1985): a quintic on each interval, with position, velocity and
 * acceleration continuous at every interior key and at rest only at the first
 * and the last (`HumanMinimumJerkSpline`, `HumanQuinticSegment`), so a body
 * moving through several keys does not stop at each. Two keys give one
 * minimum-jerk segment. Planned once; each read is a closed form.
 */
function prepareViaPoints(
  times: readonly number[],
  coordinates: readonly (readonly number[])[],
): (seconds: number) => number[] {
  const segments: readonly HumanQuinticSegment.ISegment[] = viaSegments(
    times,
    coordinates,
  );
  return (seconds: number): number[] => {
    const i: number = segment(times, seconds);
    return HumanQuinticSegment.position(segments[i]!, seconds - times[i]!);
  };
}

/*
 * The quintic segments of the minimum-jerk path through key coordinates
 * (`prepareViaPoints`), one per interval.
 */
function viaSegments(
  times: readonly number[],
  coordinates: readonly (readonly number[])[],
): HumanQuinticSegment.ISegment[] {
  const rates: HumanMinimumJerkSpline.IDerivatives =
    HumanMinimumJerkSpline.derivatives(times, coordinates);
  return times
    .slice(1)
    .map(
      (end: number, i: number): HumanQuinticSegment.ISegment =>
        HumanQuinticSegment.prepare(
          {
            position: coordinates[i]!,
            velocity: rates.velocities[i]!,
            acceleration: rates.accelerations[i]!,
          },
          {
            position: coordinates[i + 1]!,
            velocity: rates.velocities[i + 1]!,
            acceleration: rates.accelerations[i + 1]!,
          },
          end - times[i]!,
        ),
    );
}

/*
 * Refuse a key path whose joint column passes its joint's range between the
 * keys. Each column's extrema on each segment are bracketed on `RANGE_GRID`
 * intervals and refined by Brent's method (Brent 1973) between the grid's
 * neighbours of the largest and of the least, so a peak between grid seconds
 * is found; a path that leaves the range is refused, never clamped, since a
 * clamp would change the authored pose.
 */
function admitRanges(
  body: IAutoMovieMotionHumanActionContext["body"],
  times: readonly number[],
  coordinates: readonly (readonly number[])[],
  bones: readonly AutoMovieHumanoidBone[],
  keyed: readonly IKeyed<string>[],
): void {
  const segments: readonly HumanQuinticSegment.ISegment[] = viaSegments(
    times,
    coordinates,
  );
  segments.forEach((piece: HumanQuinticSegment.ISegment, s: number): void => {
    const step: number = piece.duration / RANGE_GRID;
    const grid: number[][] = Array.from(
      { length: RANGE_GRID + 1 },
      (_: unknown, g: number): number[] =>
        HumanQuinticSegment.position(piece, g * step),
    );
    bones.forEach((bone: AutoMovieHumanoidBone, b: number): void => {
      const limits: ReturnType<typeof AutoMovieEngineKinematics.getConstraint> =
        AutoMovieEngineKinematics.getConstraint(
          bone,
          readHumanBone(body, bone)?.constraint ?? null,
        );
      ([0, 1, 2] as const).forEach((axis: 0 | 1 | 2): void => {
        const range: AngleRange | null | undefined =
          axis === 0
            ? limits?.flexion
            : axis === 1
              ? limits?.abduction
              : limits?.twist;
        if (range === null || range === undefined) return;
        const column: number = 6 + 3 * b + axis;
        for (const sign of [1, -1] as const) {
          // The grid's extreme in this direction, refined between its
          // neighbours: sign 1 seeks the largest, -1 the least.
          let best: number = 0;
          for (let g: number = 1; g <= RANGE_GRID; ++g)
            if (sign * grid[g]![column]! > sign * grid[best]![column]!) best = g;
          const found: ReturnType<typeof minimizeHumanBrent> =
            minimizeHumanBrent(
              (seconds: number): number =>
                -sign * HumanQuinticSegment.position(piece, seconds)[column]!,
              Math.max(0, best - 1) * step,
              Math.min(RANGE_GRID, best + 1) * step,
              BRENT_SECONDS,
            );
          const extreme: number = Math.max(
            sign * grid[best]![column]!,
            -found.value,
          );
          const bound: number = sign > 0 ? range.max : -range.min;
          if (extreme <= bound + RANGE_TOLERANCE) continue;
          const at: number =
            -found.value > sign * grid[best]![column]! ? found.at : best * step;
          const nearest: number = at < piece.duration / 2 ? s : s + 1;
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `keys[${nearest}].posture`,
            value: keyed[nearest]!.at,
            feasible: {
              kind: "range",
              minimum: range.min,
              maximum: range.max,
              unit: "degrees",
            },
            reason: `between "${keyed[s]!.at}" and "${keyed[s + 1]!.at}" the ${bone}'s ${AXES[axis]} reaches ${(sign * extreme).toFixed(2)} degrees, ${(extreme - bound).toFixed(2)} past its ${sign > 0 ? "maximum" : "minimum"} of ${(sign * bound).toFixed(2)}`,
            fix: "keep the keys' angles farther from the range's end, space the keys farther apart, or stop at the key with a second key of the same posture",
          });
        }
      });
    });
  });
}

/*
 * Key coordinates with the given angle columns kept in one chart: each key's
 * angle moved by whole turns to lie within half a turn of the key before, so
 * the path between two headings is the short way round.
 */
function unwrapped(
  coordinates: readonly (readonly number[])[],
  angles: readonly number[],
): number[][] {
  const out: number[][] = coordinates.map((x: readonly number[]): number[] => [
    ...x,
  ]);
  for (let k: number = 1; k < out.length; ++k)
    for (const c of angles)
      out[k]![c] =
        out[k]![c]! - 360 * Math.round((out[k]![c]! - out[k - 1]![c]!) / 360);
  return out;
}
/*
 * The segment a second falls in: the last key at or before it, at most the
 * second-to-last key.
 */
function segment(times: readonly number[], seconds: number): number {
  let i: number = 0;
  while (i < times.length - 2 && seconds >= times[i + 1]!) ++i;
  return i;
}
