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
 * What carries the body during an act: the whole-body motion every channel
 * keeps when the act's parts leave it unclaimed.
 *
 * Every act names exactly one base as its `base`, and the base lasts the
 * act's phases (`IAutoMovieMotionHumanPhases.duration`). The parts (a reach, a
 * lean, a step) are layered over it by `AutoMovieMotionHumanAuthoring.act`.
 * Choose the base by what carries the body:
 *
 * - `entered`: whatever the body was entered on, held as it is; the default
 *   when the act changes nothing about the base, and the only base under an
 *   overlay (a gesture performed while walking);
 * - `stand`, `seat`, `kneel`, `lie`: the same, but refused when the body is on
 *   another base, so an act that needs a seated body cannot run on a standing
 *   one by accident; `stand` also lets a standing body settle and sway;
 * - `settle`: a whole posture reached over a window in a frame that may move
 *   (draped over a saddle, lifted over a carrier);
 * - `ride`: carried by a site that moves (a saddle, a seat, a deck);
 * - `hang`: carried by hand and foot holds (a ladder, a rope, a wall).
 *
 * A base carries the body; it does not change what carries it. Sitting down,
 * rising, kneeling and lying down are actions of their own: perform one before
 * the act, then build the act on the base it ends on.
 */
export namespace AutoMovieMotionHumanBase {
  /**
   * Keep the body exactly as it was entered, on whatever carries it, for the
   * whole act.
   *
   * Use it when the act changes nothing about the base and needs no check of
   * it: a gesture, a look, a hand's task. For a body that should settle into
   * quiet standing and sway, use `stand`; to refuse an act entered on the
   * wrong base, use `stand`, `seat`, `kneel` or `lie`.
   *
   * Inputs: `phases`, the act's phases; the base lasts their duration.
   *
   * Result: the whole posture at every second. Under an overlay it is the
   * carrier's posture (the walk a gesture rides on). Otherwise it is the entry
   * posture held still, and every support the body rested on at the entry (the
   * feet, the seat, a knee, a hand on a rail) stays open as a contact window
   * over the whole act. No event, no defaults.
   *
   * Refusals: none.
   *
   * Variation: none; the entry decides everything.
   *
   * Source: the entry state the performance hands over.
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
   * Stand quietly for the whole act: feet planted, the body settling upright
   * over them, the arms hanging relaxed, swaying slightly.
   *
   * Use it for any act performed standing in place (a talk, a look around, a
   * reach on the spot). To hold the entry posture exactly, with no settle and
   * no sway, use `entered`.
   *
   * Inputs: `phases`, the act's phases; the base lasts their duration.
   *
   * Result: the whole posture at every second. The feet keep the plants the
   * entry left (a foot not yet planted lands beside the other, turned out 7°).
   * Over the first 0.5 s the pelvis moves on a minimum-jerk course to the
   * middle of the feet, 5 mm below full extension so the knees are not locked,
   * and the column comes upright, inclined slightly forward at the ankles. The
   * arms hang with 12° of elbow flexion, clear of the thighs. Both feet are
   * contact windows over the whole act. No event, no defaults.
   *
   * Refusals: `base` (axis `base`) when the body was not entered standing;
   * perform a stand or a rise before this act, or build it on `entered`.
   *
   * Variation: the sway moves the root on two seeded smooth signals below
   * 1 Hz, side to side and front to back, with an RMS of 3 mm for an elite and
   * 4.8 mm for a novice; another seed sways along another path.
   *
   * Source: quiet-stance sway (Prieto et al. 1996), less sway with skill
   * (Perrin et al. 2002); the foot progression angle (Perry and Burnfield,
   * Gait Analysis, 2nd ed.); minimum-jerk motion (Flash and Hogan 1985).
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base`, as above.
   */
  export function stand(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanActionPlan {
    expect(context, "standing");
    return standLaw.prepare({ ...context, params: {} })(props.phases.duration);
  }

  /**
   * Stay seated for the whole act, exactly as the body sat down.
   *
   * Use it for any act performed seated (a drink at a table, typing, a talk on
   * a bench), so the act refuses a body that is not sitting. To sit down, use
   * a sitting action before the act. For a seat that moves (a saddle, a car
   * seat), use `ride`.
   *
   * Inputs: `phases`, the act's phases; the base lasts their duration.
   *
   * Result: the entry posture held still at every second. The supports it
   * rested on (the seat bones, the feet, a back, an armrest) stay open as
   * contact windows over the whole act. No event, no defaults.
   *
   * Refusals: `base` (axis `base`) when the body was not entered seated;
   * perform a sit before this act, or build it on `entered`.
   *
   * Variation: none; the entry decides everything.
   *
   * Source: the entry state the performance hands over.
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base`, as above.
   */
  export function seat(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanActionPlan {
    expect(context, "seated");
    return HeldBase.under(context, props.phases.duration);
  }

  /**
   * Stay kneeling for the whole act, exactly as the body knelt.
   *
   * Use it for any act performed on one or both knees (tying a shoe, tending a
   * fire, a proposal), so the act refuses a body that is not kneeling. To
   * kneel down, use a kneeling action before the act. For a squat on the
   * feet, use `entered` on the crouched body.
   *
   * Inputs: `phases`, the act's phases; the base lasts their duration.
   *
   * Result: the entry posture held still at every second. The knee or knees
   * and the feet it rested on stay open as contact windows over the whole act.
   * No event, no defaults.
   *
   * Refusals: `base` (axis `base`) when the body was not entered kneeling;
   * perform a kneel before this act, or build it on `entered`.
   *
   * Variation: none; the entry decides everything.
   *
   * Source: the entry state the performance hands over.
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base`, as above.
   */
  export function kneel(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanActionPlan {
    expect(context, "kneeling");
    return HeldBase.under(context, props.phases.duration);
  }

  /**
   * Stay lying for the whole act, supine, prone or on a side, exactly as the
   * body lay down.
   *
   * Use it for any act performed lying (reading in bed, a sit-up's rest, a
   * wounded soldier's reach), so the act refuses a body that is not lying. To
   * lie down, use a lying action before the act. To roll over, use a turning
   * action; this base never changes the side the body lies on.
   *
   * Inputs: `phases`, the act's phases; the base lasts their duration.
   *
   * Result: the entry posture held still at every second. The surface the body
   * lay on stays open as its contact windows over the whole act. No event, no
   * defaults.
   *
   * Refusals: `base` (axis `base`) when the body was not entered lying;
   * perform a lie down before this act, or build it on `entered`.
   *
   * Variation: none; the entry decides everything.
   *
   * Source: the entry state the performance hands over.
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base`, as above.
   */
  export function lie(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanActionPlan {
    expect(context, "lying");
    return HeldBase.under(context, props.phases.duration);
  }

  /**
   * Bring the whole body into a given posture over a window, in a frame that
   * may move, and keep it there: a body draped over a saddle, a carried body
   * lifted over its carrier's shoulder, a gymnast set down on a beam.
   *
   * Use it when the body ends in a posture you can state, held by something
   * else's motion. For a rider sitting on a moving seat, use `ride`; for holds
   * that carry the body from stance to stance, use `hang`; for one limb or the
   * trunk only, use that owner (`AutoMovieMotionHumanReach`,
   * `AutoMovieMotionHumanTrunk`, `AutoMovieMotionHumanPose`) over `entered`.
   *
   * Inputs:
   *
   * - `phases`: the act's phases; the base lasts their duration;
   * - `posture`: the posture to reach, expressed in `frame`: its root in the
   *   frame's metres, its yaw, pitch and roll composed after the frame's
   *   rotation, its joints as they are;
   * - `frame`: the frame the posture is expressed in, read live at every
   *   second, so a site on a moving entity carries the body with it;
   * - `via`: points the root passes through on the way, in order (absent: a
   *   direct course);
   * - `from`: the instant the body leaves its entry posture;
   * - `to`: the instant it holds the target posture, later than `from`.
   *
   * Result: the whole posture at every second. Before `from`, the entry
   * posture. Between `from` and `to` every joint blends from the entry to the
   * target by minimum-jerk progress, and the root follows a minimum-jerk
   * spline through the entry root, the via points and the target root, at rest
   * at both ends, the via points evenly spaced in time and each read at its
   * own second. The frame's movement during the window is added by the same
   * progress, so the root meets the moving target exactly at `to`. From `to`
   * the body rides the frame. No contact windows: the commands that bear the
   * body (a seat, a hold, a bearing) declare theirs. No event, no defaults.
   *
   * Refusals: `parameter` (axis `to`) when `to` does not fall after `from`;
   * name a closing instant later than the opening one. A frame or via point
   * that cannot be read is refused as `AutoMovieMotionHumanFrame.at` refuses
   * it.
   *
   * Variation: none of its own; the via points are the law's places, which
   * vary as places do, and the window's length comes from the phases.
   *
   * Source: minimum-jerk motion and via-point splines (Flash and Hogan 1985);
   * a displacement map onto a moving target (Witkin and Popović 1995).
   *
   * @param context The occurrence's context.
   * @param props The phases, the target posture and its frame, the via points
   *   and the window.
   * @returns The base plan, lasting the phases' duration.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as above.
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
