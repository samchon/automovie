import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { turnHumanPosture } from "../../body-kinematics/turnHumanPosture";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { prepareHeight } from "../../floor-support/travel/prepareHeight";
import { prepareRollProfile } from "../../floor-support/travel/prepareRollProfile";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { prepareHumanShapeBlend } from "../../pose-shape-blend/prepareHumanShapeBlend";
import { UP } from "../../reference-frames/UP";
import { prepareSupportPostures } from "../support/prepareSupportPostures";

/**
 * Roll a lying body over the ground about its own length.
 *
 * The body turns rigidly in its rolling shape about the line from its feet to
 * its head, and rolls without slipping: the root travels, over each angle, the
 * distance its lowest point rolls through, so the part that bears does not
 * slide on the ground (`prepareRollProfile`, the lower hull of the shape's
 * colliders about that line, integrated exactly). The turn follows a
 * minimum-jerk share of its window (Flash and Hogan 1985). Each second the
 * root stands where the lowest collider of the posture shown touches the
 * ground.
 *
 * The entry's joints blend into the rolling shape from `leave` to `start` in
 * place, or, without `leave`, over the first half turn while the body rolls.
 * A target place takes the whole half turns whose rolled pelvis lies nearest
 * it.
 *
 * Only a turn about the length is served; a forward roll is
 * `AutoMovieMotionHumanBase.roll`.
 */
export function prepareTumble<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ITumble<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const end: number = props.phases.end;
  const from: number = props.phases.time(props.start);
  const to: number = props.phases.time(props.end);
  const leave: number =
    props.leave === undefined ? from : props.phases.time(props.leave);
  if (props.axis !== "long")
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "axis",
      value: props.axis,
      reason: `a turn about the ${props.axis} axis has no rolling law here`,
      fix: "roll about the length, or use AutoMovieMotionHumanBase.roll for a forward or backward roll",
    }], leave);
  if (props.risen !== undefined || props.slope !== undefined)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: props.risen !== undefined ? "risen" : "slope",
      value: props.risen ?? props.slope,
      reason: "a log roll stays lying on level ground here",
      fix: "rise with a separate action, and roll on level ground",
    }], leave);
  if (!(0 <= leave && leave <= from && from < to && to <= end))
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "end",
      value: [leave, from, to],
      reason: "the body leaves its entry, starts turning and stops in this order inside the action",
      fix: "give increasing instants inside the action",
    }], from);
  if (entry.base.kind !== "lying")
    return humanValidationFailure(context, [{
      kind: "base",
      axis: "axis",
      value: entry.base.kind,
      reason: "a roll about the length starts lying",
      fix: "lie down first",
    }], 0, entry.posture.root);

  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const frames: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const height: ReturnType<typeof prepareHeight> = prepareHeight(body);
  const entered: ReturnType<typeof turnHumanPosture> = turnHumanPosture(
    entry.posture,
  );
  const lying: IAutoMovieQuaternion = entered.rotation;
  // The rolling shape's joints, read like a support key's.
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  let shape: IAutoMovieMotionHumanPosture["joints"] = entry.posture.joints;
  if (props.posture !== undefined) {
    const read: ReturnType<ReturnType<typeof prepareSupportPostures>> =
      prepareSupportPostures(context, entry.posture)(
        { posture: props.posture },
        "posture",
        from,
      );
    if (!read.success) return read;
    shape = read.value.posture.joints;
    variations.push(...read.value.uses);
  }
  const blend: (ratio: number) => IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanShapeBlend(entry.posture.joints, {
      ...entry.posture.joints,
      ...shape,
    });
  /** The body at the origin, turned `degrees` about `axis` from its entry. */
  function posed(
    joints: IAutoMovieMotionHumanPosture["joints"],
    axis: IAutoMovieVector3,
    degrees: number,
  ): IAutoMovieMotionHumanPosture {
    return {
      root: ZERO,
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints,
      limbs: {},
      rotation: {
        about: ZERO,
        turn: AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.prepareAxisAngle(axis)(degrees),
          lying,
        ),
      },
    };
  }
  /** The level direction of the body's left. */
  const left: IAutoMovieVector3 = level(
    AutoMovieCoreQuaternion.rotateVector(lying, { x: 1, y: 0, z: 0 }),
  );
  if (AutoMovieCoreVector3.length(left) < 1e-6)
    return humanValidationFailure(context, [{
      kind: "base",
      axis: "axis",
      value: entry.base.kind,
      reason: "the body lies on its side, so its left points at the ground",
      fix: "lie on the back or the front before rolling",
    }], 0, entry.posture.root);
  const floor: number = -height(frames(resolve(entry.posture).pose));
  const pelvis: IAutoMovieVector3 = entered.position;
  // Supine when the front faces up.
  const supine: boolean =
    AutoMovieCoreQuaternion.rotateVector(lying, { x: 0, y: 0, z: 1 }).y > 0;

  /** The roll's direction and its rolling profile. */
  function profileOf(toward: IAutoMovieVector3) {
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.cross(UP, toward),
    );
    const profile: ReturnType<typeof prepareRollProfile> = prepareRollProfile(
      prepareHumanCollidersPlaced(body, body.colliders.bones)(
        frames(resolve(posed({ ...entry.posture.joints, ...shape }, axis, 0)).pose),
      ),
      toward,
    );
    return profile === null ? undefined : { axis, profile, toward };
  }
  /** The root's travel after a turn of `turns`, whole turns counted. */
  function travelled(
    profile: NonNullable<ReturnType<typeof prepareRollProfile>>,
    turns: number,
  ): number {
    const whole: number = Math.floor(turns);
    return whole * profile.at(1).travel + profile.at(turns - whole).travel;
  }

  let turns: number;
  let rolled: NonNullable<ReturnType<typeof profileOf>> | undefined;
  if (typeof props.turns === "number") {
    if (!(props.turns !== 0 && Number.isFinite(props.turns)))
      return humanValidationFailure(context, [{
        kind: "parameter",
        axis: "turns",
        value: props.turns,
        reason: "a roll turns a nonzero, finite amount",
        fix: "give the turns, positive toward the left",
      }], from);
    // A positive turn rolls toward the body's own left, face up or down.
    rolled = profileOf(
      AutoMovieCoreVector3.scale(left, Math.sign(props.turns)),
    );
    turns = Math.abs(props.turns);
  } else {
    const gap: IAutoMovieVector3 = level(
      AutoMovieCoreVector3.subtract(props.turns.to, pelvis),
    );
    const toward: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      left,
      AutoMovieCoreVector3.dot(gap, left) >= 0 ? 1 : -1,
    );
    rolled = profileOf(toward);
    if (rolled === undefined) return unprofiled();
    const distance: number = Math.abs(AutoMovieCoreVector3.dot(gap, left));
    const half: number = travelled(rolled.profile, 0.5);
    // The ends ask for the parity of the half turns.
    const odd: boolean | undefined =
      props.turns.ends === undefined
        ? undefined
        : (props.turns.ends === "supine") !== supine;
    let halves: number = Math.max(1, Math.round(distance / half));
    if (odd !== undefined && (halves % 2 === 1) !== odd)
      halves +=
        halves > 1 && Math.abs((halves - 1) * half - distance) <
          Math.abs((halves + 1) * half - distance)
          ? -1
          : 1;
    const missed: number = Math.abs(travelled(rolled.profile, halves / 2) - distance);
    if (missed > half / 2)
      return humanValidationFailure(context, [{
        kind: "parameter",
        axis: "turns.to",
        value: props.turns.to,
        feasible: {
          kind: "range",
          minimum: travelled(rolled.profile, 0.5) / 2,
          maximum: null,
          unit: "m",
        },
        reason: `whole half turns bring the pelvis no nearer than ${missed.toFixed(3)} m to the place`,
        fix: "name a place a whole number of half turns away along the body's side, or give the turns",
      }], from, props.turns.to);
    turns = halves / 2;
  }
  if (rolled === undefined) return unprofiled();
  const { axis, profile, toward } = rolled;
  const total: number = 360 * turns;
  const share: (u: number) => number =
    AutoMovieCoreMotionSampling.prepareMinimumJerk().share;
  const inverse: (s: number) => number =
    AutoMovieCoreMotionSampling.prepareMinimumJerkTime();

  /** The posture at a second. */
  function posture(t: number): IAutoMovieMotionHumanPosture {
    const time: number = Math.min(end, Math.max(0, t));
    const blending: number =
      leave < from
        ? share(Math.min(1, Math.max(0, (time - leave) / (from - leave))))
        : 1;
    const turned: number =
      time <= from ? 0 : turns * share(Math.min(1, (time - from) / (to - from)));
    // Without a separate window the shape forms over the first half turn.
    const formed: number =
      leave < from ? blending : share(Math.min(1, turned * 2));
    const shown: IAutoMovieMotionHumanPosture = posed(
      blend(formed),
      axis,
      360 * turned,
    );
    const along: number = travelled(profile, turned);
    const root: IAutoMovieVector3 = {
      x: pelvis.x + toward.x * along,
      y: floor + height(frames(resolve(shown).pose)),
      z: pelvis.z + toward.z * along,
    };
    return {
      ...shown,
      root,
      rotation: { ...shown.rotation!, about: root },
    };
  }

  // The parts that bear, by the share of each whole turn they bear over.
  const instant = (angle: number): number =>
    (from + (to - from) * inverse(Math.min(1, angle / total))) / end;
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  for (let k: number = 0; k < Math.ceil(turns); ++k)
    for (const window of profile.windows) {
      const start: number = (k + window.start) * 360;
      const stop: number = Math.min(total, (k + window.end) * 360);
      if (start >= total) continue;
      contacts.push({
        part: window.part,
        kind: window.part === "back" || window.part === "seat" ? "lie" : "bear",
        start: k === 0 && window.start === 0 ? 0 : instant(start),
        end: stop >= total ? 1 : instant(stop),
        support: { kind: "ground" },
      });
    }
  return {
    success: true,
    value: prepareHumanPlan({
      end,
      events: [],
      contacts,
      base: entry.base,
      posture,
      ...(variations.length === 0 ? {} : { variations }),
    }),
  };

  function unprofiled(): ReturnType<typeof humanValidationFailure> {
    return humanValidationFailure(context, [{
      kind: "affordance",
      axis: "posture",
      value: body.colliders.bones,
      reason: "a roll needs collision surfaces all round the body",
      fix: "provide a physical body profile",
    }], from, pelvis);
  }
}

/** A vector's level part, of unit length; zero when it is vertical. */
function level(vector: IAutoMovieVector3): IAutoMovieVector3 {
  const flat: IAutoMovieVector3 = { x: vector.x, y: 0, z: vector.z };
  const length: number = AutoMovieCoreVector3.length(flat);
  return length < 1e-9
    ? { x: 0, y: 0, z: 0 }
    : AutoMovieCoreVector3.scale(flat, 1 / length);
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
