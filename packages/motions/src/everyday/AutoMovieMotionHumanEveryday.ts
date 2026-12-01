import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanHeadTilt,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanShiftStandingWeight,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRoot } from "../compose/internal/AutoMovieMotionHumanRoot";
import { stand as standGeometry } from "../compose/locomotion/stand";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * Everyday action templates: a quiet stand, a look, a head tilt and a planted
 * weight shift. Each prepares its motion once as data; its descriptor is its
 * row in `AutoMovieMotionHumanEverydayTable`.
 */
export namespace AutoMovieMotionHumanEveryday {
  /**
   * Stand quietly for `hold` seconds (1.5 when absent): both feet planted
   * where the entry left them (or landed beside each other from the air), the
   * pelvis settling over them in up to 0.5 s, the arms hanging relaxed and the
   * body swaying a few millimetres.
   *
   * Use it between actions that move the body, or to hold a performer still
   * in a shot. To stand while doing something with the arms or head, give
   * that action instead: it is performed on a standing base already.
   *
   * `hold` stays fixed at any skill or pace. `sway` is the RMS displacement in
   * metres along each horizontal axis: 3 mm at elite skill up to 4.8 mm at
   * novice skill when absent, zero for stillness. The seed changes the sway
   * path while keeping the entry, end and plants exact. `on.prop` names the
   * moving support; when absent the feet keep their entry supports. The sway
   * follows quiet-standing measurements from Prieto et al. (1996) and
   * skill-dependent balance from Perrin et al. (2002).
   *
   * Events: `settled` once the pelvis has settled over the feet.
   *
   * @example
   *   AutoMovieMotionHumanChain.subject("anna")
   *     .walk({ to: { x: 0, y: 0, z: 2 } })
   *     .stand({ hold: 2 });
   * @param context The occurrence, with the hold, sway and support bound.
   * @param side The side that signs lateral sway, the right when absent; the
   *   left mirrors only the lateral sway on the same seed.
   * @returns The prepared stand.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `hold` or `sway`
   *   (positive seconds, nonnegative metres); `base` on `base` from a seated
   *   or lying entry, or a body entering too far above the floor to settle.
   */
  export function stand(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
    side: AutoMovieHumanSide = "right",
  ): IAutoMovieMotionHumanPrepared {
    const { hold = standGeometry.SECONDS, sway, on } = context.params;
    AutoMovieMotionHumanRefusal.Bound.above("hold", hold, 0, "s");
    const settle: number = Math.min(standGeometry.SETTLE, hold);
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "settling" | "settled" | "end"
    > = AutoMovieMotionHumanPhases.sequence<"settling" | "settled">(context, {
      phases: [
        { name: "settling", length: settle, fixed: true, event: false },
        { name: "settled", length: hold - settle, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.stand(context, {
        phases,
        side,
        ...(sway === undefined ? {} : { sway }),
        ...(on === undefined ? {} : { on: on.prop }),
      }),
      parts: [],
    });
  }

  /**
   * Tilt the head toward one shoulder, hold, and return, over the entry
   * posture or a carrier that yields its head.
   *
   * One lateral roll peaks at `stroke`, holds, and returns from `relax`: rise,
   * hold and return take equal thirds of the duration, 0.9 s when absent.
   * Hadar, Steiner and Clifford Rose (1985, J Nonverbal Behav 9:214) observed
   * single-direction head movements during conversational listening. The 20
   * degree cap and the 0.9 s phrase are provisional, missing the amplitude and
   * duration of a listener's lateral head tilt. The 0.6 s minimum leaves 0.2 s
   * for the carrier's fade at each end. Without a duration, manner may vary
   * the hold.
   *
   * Events: `ready`, `strokeStart`, `stroke` and `relax`.
   *
   * @see https://doi.org/10.1007/BF00986881
   * @param context The occurrence, with the roll, duration and manner bound.
   * @returns The prepared tilt.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` when `degrees` is
   *   outside [-20, 20] or the duration is below 0.6 s.
   */
  export function headTilt(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeadTilt>,
  ): IAutoMovieMotionHumanPrepared {
    const { duration, manner } = context.params;
    const degrees: number = AutoMovieMotionHumanRefusal.Bound.within(
      "degrees",
      context.params.degrees,
      -20,
      20,
      "degrees",
    );
    const third: number =
      AutoMovieMotionHumanRefusal.Bound.least(
        "seconds",
        duration ?? 0.9,
        0.6,
        "s",
      ) / 3;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "strokeStart" | "stroke" | "strokeEnd" | "end" | "ready" | "relax"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      ...(duration === undefined && manner !== undefined ? { manner } : {}),
      phases: [
        { name: "strokeStart", length: third, fixed: true },
        { name: "stroke", length: third, still: true },
        { name: "strokeEnd", length: third, fixed: true },
      ],
      names: { start: "ready", strokeEnd: "relax" },
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanLook.tilt(context, {
          phases,
          from: "start",
          to: "end",
          rise: third,
          fall: third,
          // `degrees` tilts toward the right shoulder; `roll` toward the left.
          roll: -degrees,
        }),
      ],
    });
  }

  /**
   * Turn the eyes, head and trunk to a target, at once or, when cued by
   * something seen or heard, after the performer's reaction time: the
   * orienting response of a bystander.
   *
   * The feet stay where they are (a stand, or the carried body under an
   * overlay), and the gaze is `AutoMovieMotionHumanLook.at`: eyes, head and
   * trunk recruited in that order, the target tracked while the look lasts.
   * Use the gaze layer to look while doing something else; this template is
   * for a gaze that is the whole performance or that must turn the trunk.
   *
   * An uncued look at a target outside the attended field, 60 degrees either
   * side of the heading (the binocular field's half width, Strasburger,
   * Rentschler and Juttner 2011, J Vis 11(5):13), is refused: declare the cue
   * that draws it. A cue delays the shift by a simple reaction to its sense
   * (`AutoMovieMotionHumanVariation.reaction`: `seen` by sight, `signal` by
   * hearing). The turn lasts as long as the slowest part takes
   * (`AutoMovieMotionHumanLook.measure`), and the look then holds the
   * performer's draw of about two fixations, 0.6 s (Henderson 2003, Trends
   * Cogn Sci 7:498), unless the author states the duration. A duration
   * shorter than the wait and the turn ends the turn where it ends.
   *
   * Events: `gazeOn` when the eyes reach the target and `settled` when the
   * head and trunk end their turn (both `AutoMovieMotionHumanLook.at`'s).
   *
   * @param context The occurrence, with the target, recruit, cue and duration
   *   bound.
   * @returns The prepared look.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `yaw` when an uncued
   *   target lies outside the attended field, or on `duration` when it is not
   *   positive.
   */
  export function look(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLook.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const cue: IAutoMovieMotionHumanLook.IParams["cue"] = context.params.cue;
    const recruit: IAutoMovieMotionHumanGaze.Recruit =
      context.params.recruit ?? "auto";
    const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
      context,
      { target: context.params.target },
    );
    const shift: IAutoMovieMotionHumanLook.IMeasured =
      AutoMovieMotionHumanLook.measure(context, {
        target,
        recruit,
        seconds: 0,
        ...(cue === undefined ? {} : { cue }),
      });
    if (cue === undefined)
      AutoMovieMotionHumanRefusal.Bound.within("yaw", shift.yaw, -60, 60, "degrees");
    const reacted: IAutoMovieMotionHumanVariation.IReacted | undefined =
      cue === undefined
        ? undefined
        : AutoMovieMotionHumanVariation.reaction(context, {
            sense: cue === "signal" ? "heard" : "seen",
            stimulus: "look.cue",
          });
    const held: IAutoMovieMotionHumanVariation.IQuantified | undefined =
      context.params.duration === undefined
        ? AutoMovieMotionHumanVariation.quantity(context, { range: LOOK_HOLD })
        : undefined;
    const delay: number = reacted?.seconds ?? 0;
    const settle: number = Math.max(shift.eyes, shift.head, shift.trunk);
    const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
      "duration",
      context.params.duration ?? delay + settle + held!.value,
      0,
      "s",
    );
    const react: number = Math.min(delay, duration);
    const turn: number = Math.min(settle, duration - react);
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "react" | "turn" | "track" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "react", length: react, still: true, event: false },
        { name: "turn", length: turn, fixed: true, event: false },
        {
          name: "track",
          length: duration - react - turn,
          still: true,
          event: false,
        },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base:
        context.carrier === undefined
          ? AutoMovieMotionHumanBase.stand(context, { phases })
          : AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanLook.at(context, {
          phases,
          target,
          recruit,
          track: "live",
          from: "turn",
          to: "end",
          fall: 0,
          // A cued shift leads with the eyes; a willed one starts every part
          // together.
          ...(cue === undefined ? {} : { cue }),
          // A trunk turned on the look's own stand lets the hanging arms out
          // as a swinging arm is.
          ...(context.carrier === undefined
            ? { hanging: ["left", "right"] as const }
            : {}),
        }),
        AutoMovieMotionHumanAuthoring.part({
          variations: [
            ...(reacted?.uses ?? []),
            ...(held === undefined ? [] : [held.use]),
          ],
        }),
      ],
    });
  }

  /**
   * Shift the weight sideways with both feet planted: the hips travel `by`
   * metres toward the performer's left (negative, the right) with the trunk
   * upright, hold, and return when a return time is given.
   *
   * A force-plate study of prolonged standing observed spontaneous lateral
   * shifts with both feet on the ground (https://stacks.cdc.gov/view/cdc/224979);
   * centre-of-pressure shifts (https://pubmed.ncbi.nlm.nih.gov/9924098/)
   * reflect the force distribution. With no duration the transfer takes the
   * performer's draw of about 0.8 s (provisional). The support is convex and
   * the hips travel straight, so a centre over the feet at the full shift is
   * over them all the way; a shift that carries it off the feet is refused.
   *
   * Cases: a held shift (`hold` alone) and a shift and return (`hold` and
   * `returnSeconds`).
   *
   * Events: `shifted` when the hips arrive, and on a return `release` when
   * they leave and `returned` at the end.
   *
   * @param context The occurrence, with the distance and timing bound.
   * @returns The prepared shift.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` when a time or the
   *   distance is out of range or the shifted centre leaves the feet; `base`
   *   when the entry is not standing.
   */
  export function shiftStandingWeight(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanShiftStandingWeight>,
  ): IAutoMovieMotionHumanPrepared {
    const { by, duration, hold = 0, returnSeconds } = context.params;
    AutoMovieMotionHumanRefusal.Bound.above("by", Math.abs(by), 0, "m");
    if (duration !== undefined)
      AutoMovieMotionHumanRefusal.Bound.above("duration", duration, 0, "s");
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    if (returnSeconds !== undefined)
      AutoMovieMotionHumanRefusal.Bound.above(
        "returnSeconds",
        returnSeconds,
        0,
        "s",
      );
    if (context.entry.base.kind !== "standing")
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: context.entry.base.kind,
        feasible: { kind: "alternatives", values: ["standing on both feet"] },
        reason: "a planted weight shift requires both feet planted on the ground",
        fix: "establish a standing pose on both feet before shifting",
      });
    AutoMovieMotionHumanRefusal.Bound.least(
      "by",
      AutoMovieMotionHumanBalance.measure(context, {
        posture: AutoMovieMotionHumanRoot.place(context.entry.posture, {
          point: { x: by, y: 0, z: 0 },
          yaw: 0,
        }),
      }).margin,
      0,
      "m",
    );
    const transfer: IAutoMovieMotionHumanPhases.Length = duration ?? {
      type: "range",
      range: SHIFT_TRANSFER,
    };
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "transfer" | "shifted" | "release" | "end" | "returned"
    > = AutoMovieMotionHumanPhases.sequence<
      "transfer" | "shifted" | "release",
      "returned"
    >(context, {
      ...(returnSeconds === undefined ? {} : { names: { end: "returned" } }),
      phases: [
        { name: "transfer", length: transfer, fixed: true, event: false },
        { name: "shifted", length: hold, still: true },
        ...(returnSeconds === undefined
          ? []
          : [{ name: "release" as const, length: returnSeconds, fixed: true }]),
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.stand(context, { phases }),
      decisive: "shifted",
      parts: [
        AutoMovieMotionHumanTrunk.lean(context, {
          phases,
          from: "start",
          to: "end",
          rise: phases.at("shifted"),
          fall:
            returnSeconds === undefined
              ? 0
              : phases.duration - phases.at("release"),
          // The performer's left is a quarter turn from the facing.
          toward: { type: "heading", azimuth: by > 0 ? 90 : -90 },
          shift: Math.abs(by),
        }),
      ],
    });
  }
}

/*
 * How long a look holds after it settles when the author states no duration,
 * seconds: about two fixations of scene viewing, whose mean is near 0.3 s
 * (Henderson 2003, Trends Cogn Sci 7:498), scattered as fixation durations
 * are.
 */
const LOOK_HOLD: IAutoMovieMotionHumanVariation.IRange = {
  key: "look.hold",
  novice: 0.6,
  elite: 0.6,
  unit: "s",
  axis: "timing",
  scatter: [0.3, 0.3],
  source: {
    type: "provisional",
    missing:
      "how long a bystander's orienting gaze dwells on what drew it, from eye tracking",
  },
};

/*
 * A weight shift's transfer seconds when none is given, varied by the
 * performer's draw.
 */
const SHIFT_TRANSFER: IAutoMovieMotionHumanVariation.IRange = {
  key: "shiftStandingWeight.transfer",
  novice: 0.8,
  elite: 0.8,
  unit: "s",
  axis: "timing",
  scatter: [0.15, 0.1],
  source: {
    type: "provisional",
    missing:
      "the duration of a deliberate lateral weight transfer in quiet standing, from force-plate studies",
  },
};
