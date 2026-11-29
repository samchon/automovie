import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { stand as standLaw } from "../actions/internal/stand";
import { AutoMovieMotionHumanBase as HeldBase } from "../compose/internal/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanMinimumJerkSpline } from "../posture/internal/HumanMinimumJerkSpline";
import { HumanQuinticSegment } from "../posture/internal/HumanQuinticSegment";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { mixHumanPosture } from "../posture/internal/mixHumanPosture";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";

/**
 * The base an authored act is performed on: the plan whose posture every
 * channel the act's parts leave unclaimed keeps, for as long as the act's
 * phases last.
 *
 * A base carries the body; it does not change what carries it. Sitting down,
 * rising, kneeling and lying down are actions of their own, and an act is
 * performed on the base it was entered on. `entered` holds that base whatever
 * it is (or plays the carrier under an overlay). `stand`, `seat`, `kneel` and
 * `lie` hold it too, and refuse when the entry is on another base, so an act
 * that needs a seated body cannot run on a standing one by accident.
 *
 * Every base lasts the phases' duration
 * (`IAutoMovieMotionHumanPhases.duration`), so
 * `AutoMovieMotionHumanAuthoring.act` composes it with the phases' clock.
 */
export namespace AutoMovieMotionHumanBase {
  /**
   * The base the act was entered on, held for the phases' duration.
   *
   * Under an overlay the base is the carrier's posture at each second (the walk
   * an overlaid gesture rides on). Otherwise it is the entry posture, held
   * still on the supports the body rested on at the entry, which the plan
   * reports as contact windows over the whole act.
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base plan.
   */
  export function entered(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanActionPlan {
    return HeldBase.under(context, props.phases.duration);
  }

  /**
   * A standing base: quiet standing for the phases' duration, the stand law's
   * own plan (`standLaw.prepare`). The feet stay planted where the entry put
   * them (under the hips when entered from the air), the pelvis settles over
   * them and the column comes upright over the first `StandData.SETTLE`
   * seconds, the arms hang relaxed and the body sways slightly on seeded
   * signals. An act that wants the entry posture held exactly uses `entered`
   * instead.
   *
   * Refuses with `base` (axis `base`) when the entry is not standing; the act
   * then needs the action that stands the body up first.
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base plan.
   */
  export function stand(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanActionPlan {
    expect(context, "standing");
    return standLaw.prepare({ ...context, params: {} })(props.phases.duration);
  }

  /**
   * A seated base: the entry posture held on the seat the body was entered on,
   * with the supports it rested on (the seat bones, the feet, a back or an
   * armrest) open for the whole act.
   *
   * Refuses with `base` (axis `base`) when the entry is not seated; the act
   * then needs the action that sits the body down first.
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base plan.
   */
  export function seat(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanActionPlan {
    expect(context, "seated");
    return HeldBase.under(context, props.phases.duration);
  }

  /**
   * A kneeling base: the entry posture held on the knee or knees and the feet
   * it rested on, for the whole act.
   *
   * Refuses with `base` (axis `base`) when the entry is not kneeling.
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base plan.
   */
  export function kneel(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanActionPlan {
    expect(context, "kneeling");
    return HeldBase.under(context, props.phases.duration);
  }

  /**
   * A lying base: the entry posture held on the surface the body lay on,
   * supine, prone or on a side as it was entered, for the whole act.
   *
   * Refuses with `base` (axis `base`) when the entry is not lying.
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base plan.
   */
  export function lie(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanActionPlan {
    expect(context, "lying");
    return HeldBase.under(context, props.phases.duration);
  }

  /**
   * A whole posture reached over a window in a frame that may move: the body
   * leaves its entry posture at `from`, passes its root through the via points,
   * holds the target posture at `to`, and afterwards follows the frame (a body
   * draped over a saddle, a carried body lifted over its carrier and set down
   * on its far side).
   *
   * Every joint blends from the entry posture to the target by minimum-jerk
   * progress between the two instants (Flash and Hogan 1985), rotations by the
   * posture blend (`mixHumanPosture`). The root follows a minimum-jerk spline
   * through the entry root, the via points and the target root, with matched
   * rate and acceleration at each via point and rest at both ends; the knots
   * split the window evenly. Each via point is read at its knot second. The
   * target is read live: the frame's movement since `to` is added to the path
   * by the same progress, as a displacement map (Witkin and Popovi훶 1995), so
   * the root meets the moving target exactly at `to` and rides it afterwards.
   * Before `from` the base is the entry posture. The base declares no supports:
   * the commands that bear the body (a support, a seat) declare theirs.
   *
   * Refuses with `parameter` (axis `to`) when `to` does not fall after `from`,
   * and as `AutoMovieMotionHumanFrame.at` does for a frame or a via point it
   * cannot read.
   *
   * @param context The occurrence's context.
   * @param props The phases, the target posture and its frame, the via points
   *   and the window.
   * @returns The base plan, lasting the phases' duration.
   */
  export function settle(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ISettle<string>,
  ): IAutoMovieMotionHumanActionPlan {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    if (!(to > from))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.to,
        feasible: {
          kind: "range",
          minimum: from,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `the window closes at ${to.toFixed(3)} s, not after it opens at ${from.toFixed(3)} s`,
        fix: "name a closing instant later than the opening one",
      });
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    function target(seconds: number): IAutoMovieMotionHumanPosture {
      return expressed(
        props.posture,
        AutoMovieMotionHumanFrame.at(context, { target: props.frame, seconds }),
      );
    }
    // The path is planned once, on the via points at their knot seconds and
    // the target where the frame holds it at `to`; later frame movement is a
    // displacement added on top, so preparation reads no sample.
    const via: readonly IAutoMovieMotionFrameTarget[] = props.via ?? [];
    const times: number[] = [from];
    const points: IAutoMovieVector3[] = [entry.root];
    via.forEach((point: IAutoMovieMotionFrameTarget, i: number): void => {
      const seconds: number = from + ((i + 1) * (to - from)) / (via.length + 1);
      times.push(seconds);
      points.push(
        AutoMovieMotionHumanFrame.at(context, { target: point, seconds })
          .position,
      );
    });
    const landed: IAutoMovieMotionHumanPosture = target(to);
    times.push(to);
    points.push(landed.root);
    const coordinates: number[][] = points.map(
      (p: IAutoMovieVector3): number[] => [p.x, p.y, p.z],
    );
    const slopes: HumanMinimumJerkSpline.IDerivatives =
      HumanMinimumJerkSpline.derivatives(times, coordinates);
    const segments: HumanQuinticSegment.ISegment[] = times.slice(1).map(
      (end: number, i: number): HumanQuinticSegment.ISegment =>
        HumanQuinticSegment.prepare(
          {
            position: coordinates[i]!,
            velocity: slopes.velocities[i]!,
            acceleration: slopes.accelerations[i]!,
          },
          {
            position: coordinates[i + 1]!,
            velocity: slopes.velocities[i + 1]!,
            acceleration: slopes.accelerations[i + 1]!,
          },
          end - times[i]!,
        ),
    );
    function path(seconds: number): IAutoMovieVector3 {
      let i: number = 0;
      while (i < segments.length - 1 && seconds > times[i + 1]!) i += 1;
      const p: number[] = HumanQuinticSegment.position(
        segments[i]!,
        seconds - times[i]!,
      );
      return { x: p[0]!, y: p[1]!, z: p[2]! };
    }
    return {
      duration: props.phases.duration,
      events: [],
      contacts: [],
      posture: (seconds: number): IAutoMovieMotionHumanPosture => {
        if (seconds <= from) return entry;
        const now: IAutoMovieMotionHumanPosture = target(seconds);
        if (seconds >= to) return now;
        const share: number = props.phases.share(props.from, props.to, seconds);
        const along: IAutoMovieVector3 = path(seconds);
        return {
          ...mixHumanPosture(entry, now, share),
          root: {
            x: along.x + share * (now.root.x - landed.root.x),
            y: along.y + share * (now.root.y - landed.root.y),
            z: along.z + share * (now.root.z - landed.root.z),
          },
        };
      },
    };
  }
}

/*
 * A posture given in a frame, placed in the world: its root carried by the
 * frame, and its heading composed after the frame's rotation in the
 * posture's own yaw-pitch-roll convention (`humanPostureHeading`). Joints
 * and limb goals are body-relative and pass through unchanged.
 */
function expressed(
  posture: IAutoMovieMotionHumanPosture,
  frame: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanPosture {
  const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    posture.root,
  );
  return {
    ...posture,
    root: {
      x: frame.position.x + turned.x,
      y: frame.position.y + turned.y,
      z: frame.position.z + turned.z,
    },
    ...humanPostureHeading.angles(
      AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        humanPostureHeading(posture),
      ),
    ),
  };
}

/*
 * The actions that put a body on each base a command can hold, named in a
 * refusal's fix.
 */
const ENTERED_BY: Readonly<
  Record<"standing" | "seated" | "kneeling" | "lying", string>
> = {
  standing: "a stand or a rise",
  seated: "a sit",
  kneeling: "a kneel",
  lying: "a lie down",
};

/*
 * Refuse a base command whose entry is on another base. Under an overlay the
 * carrier decides the base, so the entry's declared base is what the carrier
 * was entered on and is checked the same way.
 */
function expect(
  context: IAutoMovieMotionHumanActionContext,
  kind: keyof typeof ENTERED_BY,
): void {
  const entered: IAutoMovieMotionHumanBase.Kind = context.entry.base.kind;
  if (entered === kind) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "base",
    value: entered,
    feasible: { kind: "alternatives", values: [kind] },
    reason: `the act needs a ${kind} base, but the body was entered ${entered}`,
    fix: `perform ${ENTERED_BY[kind]} before this act, or build the act on AutoMovieMotionHumanBase.entered`,
  });
}
