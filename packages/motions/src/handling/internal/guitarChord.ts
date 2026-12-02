import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGuitarChord,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { resolveGuitarStringContact } from "./resolveGuitarStringContact";

/*
 * Keep the left index and middle fingertips on two stopped strings while the
 * right index sweeps them on one continuous path over the soundboard. A
 * downstroke goes from the lower pitch to the higher pitch, as taught by
 * [Fender](https://www.fender.com/articles/techniques/how-to-strum-beginner-guitar-tips).
 * The [RITMO fourMs
 * archive](https://www.uio.no/ritmo/english/research/labs/fourms/research/Datasets/)
 * includes a synchronized jazz guitar pilot recording. The fixed voicing (the
 * index on `string3` at `fret4`, the middle on `string2` at `fret5`), the
 * authored times and the narrow travel are staging choices.
 *
 * The left hand comes down onto the strings straight along the soundboard's
 * normal from a lift of an eighth of the hand and presses both strings to
 * their frets (`AutoMovieMotionHumanHand.chord`, the defaults key
 * `press.string`) until the release. The right index's sweep is one
 * minimum-jerk stroke laid so it crosses the two strings at its first and
 * second thirds. Both hands must be free and the guitar must have a fixed
 * frame.
 *
 * Events: `stop`, `sweepStart`, the first and the second string crossed
 * (`string3` then `string2` down, the reverse up), `sweepEnd` and `release`;
 * the first crossing is decisive.
 */
export const guitarChord: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGuitarChord> =
  AutoMovieMotionHumanAuthoring.law({
    name: "guitarChord",
    interrupts: {},
    plan: act,
  });

/*
 * The chord's act: the left hand frets the two strings by `stopAt` and holds
 * them, the right index sweeps both between `sweepStartAt` and `sweepEndAt`,
 * and both hands lift away by the end.
 * Parameter context: The guitar, the direction and the five times.
 * Returns: The act.
 * When the times do not rise strictly or leave no distinct crossings, the
 * direction is neither down nor up, a hand holds something, the guitar is not
 * fixed, or the strings leave no room to clear: refused on `stopAt`,
 * `sweepStartAt`, `direction`, `hands`, `prop` or `strings`.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuitarChord>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanGuitarChord = context.params;
  const sweep: number = p.sweepEndAt - p.sweepStartAt;
  const firstAt: number = p.sweepStartAt + sweep / 3;
  const secondAt: number = p.sweepEndAt - sweep / 3;
  admit(context, firstAt, secondAt);
  const affordances: readonly IAutoMovieAffordance[] =
    context.prop(p.prop).prop.affordances ?? [];
  const index: ReturnType<typeof resolveGuitarStringContact> =
    resolveGuitarStringContact(
      { fret: "fret4", string: "string3" },
      affordances,
    );
  const middle: ReturnType<typeof resolveGuitarStringContact> =
    resolveGuitarStringContact(
      { fret: "fret5", string: "string2" },
      affordances,
    );
  // The soundboard's frame turns every target: its +Y the board's normal.
  const board: IAutoMovieQuaternion = affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === "body",
  )!.frame.rotation;
  function on(
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion = board,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of: { type: "root", entity: p.prop },
      transform: { position: point, rotation },
    };
  }
  // The guitar is fixed. Bind the press targets and the sweep's endpoints.
  function fixedKey(point: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: AutoMovieMotionHumanFrame.at(context, {
        target: on(point),
        seconds: 0,
      }),
    };
  }
  // The fretting hand's frame turns about the board's normal so its X runs
  // from the index's stop to the middle's: the two fingertips lie across the
  // neck along the voicing, as the hand comes over the fingerboard.
  const voicing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(board),
    AutoMovieEngineVector3.subtract(middle.stop, index.stop),
  );
  const fretting: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    board,
    AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 1, z: 0 },
      (Math.atan2(-voicing.z, voicing.x) * 180) / Math.PI + 180,
    ),
  );

  // One minimum-jerk stroke from `before` to `after` crosses the first string
  // at its first third and the second at its second when both ends overrun
  // the crossings by the share the stroke has covered at a third, over the
  // share it covers between the thirds.
  const down: boolean = p.direction === "down";
  const first: IAutoMovieVector3 = (down ? index : middle).pluck;
  const second: IAutoMovieVector3 = (down ? middle : index).pluck;
  const third: number = AutoMovieMotionHumanPhases.progress({
    value: 1 / 3,
    from: 0,
    to: 1,
  });
  const overrun: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(second, first),
    third / (1 - 2 * third),
  );
  if (
    !(AutoMovieEngineVector3.length(overrun) > 0) ||
    AutoMovieEngineVector3.length(overrun) >=
      Math.min(
        AutoMovieEngineVector3.length(index.sweep),
        AutoMovieEngineVector3.length(middle.sweep),
      )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "strings",
      value: ["string3", "string2"],
      reason:
        "the two crossings need room to clear before the neighbouring strings",
      fix: "use the adjacent, separately spaced guitar strings",
    });

  const crossed: [string, string] = down
    ? ["string3", "string2"]
    : ["string2", "string3"];
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: p.stopAt, fixed: true, event: false },
        { name: "stop", length: p.sweepStartAt - p.stopAt, fixed: true },
        { name: "sweepStart", length: firstAt - p.sweepStartAt, fixed: true },
        { name: crossed[0], length: secondAt - firstAt, fixed: true },
        { name: crossed[1], length: p.sweepEndAt - secondAt, fixed: true },
        { name: "sweepEnd", length: p.releaseAt - p.sweepEndAt, fixed: true },
        { name: "release", length: p.duration - p.releaseAt, fixed: true },
      ],
    });
  const lift: number = context.body.measure.hand / 8;
  const fretted: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "press.string" });
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: crossed[0],
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side: "left",
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side: "left", surface: "indexTip" },
              target: on(index.stop, fretting),
              align: "contact",
              setback: lift,
            },
            start: "stop",
            end: "release",
          },
        ],
        back: "end",
      }),
      AutoMovieMotionHumanHand.chord(context, {
        phases,
        side: "left",
        keys: [
          {
            digit: "indexTip",
            target: fixedKey(index.stop),
            travel: fretted.value,
          },
          {
            digit: "middleTip",
            target: fixedKey(middle.stop),
            travel: fretted.value,
          },
        ],
        start: "stop",
        time: "sweepStart",
        holdEnd: "sweepEnd",
        end: "release",
      }),
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side: "right",
        shape: "point",
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side: "right", surface: "indexTip" },
              target: fixedKey(AutoMovieEngineVector3.subtract(first, overrun)),
              align: "contact",
              setback: lift,
            },
            start: "sweepStart",
          },
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side: "right", surface: "indexTip" },
              target: fixedKey(AutoMovieEngineVector3.add(second, overrun)),
              align: "contact",
            },
            start: "sweepEnd",
          },
        ],
        back: "end",
      }),
      AutoMovieMotionHumanAuthoring.part({ defaults: [fretted.use] }),
    ],
  };
}

/*
 * Admits strictly rising times with two distinct crossings, a down or up
 * sweep, two free hands and a guitar staged fixed on its own support.
 */
function admit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuitarChord>,
  firstAt: number,
  secondAt: number,
): void {
  const p: IAutoMovieMotionHumanGuitarChord = context.params;
  if (
    !(
      0 < p.stopAt &&
      p.stopAt < p.sweepStartAt &&
      p.sweepStartAt < p.sweepEndAt &&
      p.sweepEndAt < p.releaseAt &&
      p.releaseAt < p.duration
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stopAt",
      value: [p.stopAt, p.sweepStartAt, p.sweepEndAt, p.releaseAt, p.duration],
      reason: "the fretting, sweep and release need ordered times",
      fix: "give 0 < stopAt < sweepStartAt < sweepEndAt < releaseAt < duration",
    });
  if (
    !(p.sweepStartAt < firstAt && firstAt < secondAt && secondAt < p.sweepEndAt)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "sweepStartAt",
      value: [p.stopAt, p.sweepStartAt, p.sweepEndAt, p.duration],
      reason:
        "the preparation and both crossings need distinct representable times",
      fix: "give the hand preparation and sweep wider time intervals",
    });
  if (p.direction !== "down" && p.direction !== "up")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "direction",
      value: p.direction,
      reason: "the chord takes one directed sweep",
      fix: "choose down or up",
    });
  const holds: IAutoMovieMotionHumanActionContext["entry"]["holds"] =
    context.entry.holds;
  if (holds.left !== undefined || holds.right !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "channel",
      axis: "hands",
      value: holds,
      reason: "the chord uses both hands",
      fix: "free both hands and support the guitar independently",
    });
  const model: IAutoMovieMotionHumanPropReader["prop"] = context.prop(
    p.prop,
  ).prop;
  if (
    model.fixed !== true ||
    model.motion !== undefined ||
    model.worn !== undefined ||
    model.mounted !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: p.prop,
      reason: "the chord takes an independently supported, stationary guitar",
      fix: "stage the guitar in a fixed frame",
    });
}
