import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGuitarNote,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { resolveGuitarStringContact } from "./resolveGuitarStringContact";

/*
 * A left index stops one string while the right index crosses it on a
 * stationary guitar. The left stops at the chosen fret bar's crossing with the
 * string; the right crosses that same string at the soundboard centre's
 * projection, on the bridge side of the stop (`resolveGuitarStringContact`).
 * Each fingertip comes down onto the string straight along the soundboard's
 * normal from a lift of an eighth of the hand
 * (`AutoMovieMotionHumanReach.arm`'s setback); the right crosses the string in
 * one sweep between the neighbouring strings, centred on the pluck, and lifts
 * clear as the left keeps holding until the release.
 *
 * ElKoura and Singh (2003),
 * [Handrix](https://www.dgp.toronto.edu/~gelkoura/handrix/paper.html), motivate
 * the fretting-hand contact. Pérez-Carrillo (2019), [Finger-String Interaction
 * Analysis in Guitar Playing With Optical Motion
 * Capture](https://doi.org/10.3389/fcomp.2019.00008), observes approach,
 * transverse contact and clearance in the right hand. The author places and
 * supports the guitar and sets the three contact times; both hands must be
 * free and within reach of the guitar.
 *
 * Events: `stop`, `pluck` and `release`.
 */
export const guitarNote: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGuitarNote> =
  AutoMovieMotionHumanAuthoring.law({
    name: "guitarNote",
    interrupts: {},
    plan: act,
  });

/*
 * The note's act: the left index lands on the stop by `stopAt` and holds it,
 * the right index sweeps across the string centred on `pluckAt`, and both lift
 * away by the end.
 * Parameter context: The guitar, the fret, the string and the three times.
 * Returns: The act.
 * When the times do not rise strictly, a hand holds something, or the guitar
 * is not fixed on its own: refused on `stopAt`, `hands` or `prop`.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuitarNote>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanGuitarNote = context.params;
  admit(context);
  const reader: IAutoMovieMotionHumanPropReader = context.prop(p.prop);
  const affordances: readonly IAutoMovieAffordance[] =
    reader.prop.affordances ?? [];
  const sites: ReturnType<typeof resolveGuitarStringContact> =
    resolveGuitarStringContact(p, affordances);
  // The soundboard's frame turns every target: its +Y the board's normal.
  const board: IAutoMovieQuaternion = affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === "body",
  )!.frame.rotation;
  function on(point: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of: { type: "root", entity: p.prop },
      transform: { position: point, rotation: board },
    };
  }
  // The sweep's endpoints stay fixed on the soundboard.
  function waypoint(point: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: AutoMovieMotionHumanFrame.at(context, {
        target: on(point),
        seconds: 0,
      }),
    };
  }

  // The sweep is centred on the pluck and as long as the shorter of the
  // stretches to the stop and to the release.
  const half: number =
    Math.min(p.pluckAt - p.stopAt, p.releaseAt - p.pluckAt) / 2;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: p.stopAt, fixed: true, event: false },
        { name: "stop", length: p.pluckAt - half - p.stopAt, fixed: true },
        { name: "sweep", length: half, fixed: true, event: false },
        { name: "pluck", length: half, fixed: true },
        {
          name: "cleared",
          length: p.releaseAt - p.pluckAt - half,
          fixed: true,
          event: false,
        },
        { name: "release", length: p.duration - p.releaseAt, fixed: true },
      ],
    });
  const lift: number = context.body.measure.hand / 8;
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "pluck",
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side: "left",
        shape: "point",
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side: "left", surface: "indexTip" },
              target: on(sites.stop),
              align: "contact",
              setback: lift,
            },
            start: "stop",
            end: "release",
          },
        ],
        back: "end",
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
              target: waypoint(
                AutoMovieEngineVector3.subtract(sites.pluck, sites.sweep),
              ),
              align: "contact",
              setback: lift,
            },
            start: "sweep",
          },
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side: "right", surface: "indexTip" },
              target: waypoint(
                AutoMovieEngineVector3.add(sites.pluck, sites.sweep),
              ),
              align: "contact",
            },
            start: "cleared",
          },
        ],
        back: "end",
      }),
    ],
  };
}

/*
 * Admits strictly rising times, two free hands and a guitar staged fixed on
 * its own support.
 */
function admit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuitarNote>,
): void {
  const { stopAt, pluckAt, releaseAt, duration, prop } = context.params;
  if (
    !(
      0 < stopAt &&
      stopAt < pluckAt &&
      pluckAt < releaseAt &&
      releaseAt < duration
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stopAt",
      value: [stopAt, pluckAt, releaseAt, duration],
      reason:
        "the note needs strictly increasing times from entry to clearance",
      fix: "give 0 < stopAt < pluckAt < releaseAt < duration in seconds",
    });
  const holds: IAutoMovieMotionHumanActionContext["entry"]["holds"] =
    context.entry.holds;
  if (holds.left !== undefined || holds.right !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "channel",
      axis: "hands",
      value: holds,
      reason: "the stopped note uses both index fingers",
      fix: "place the guitar on a support and free both hands before the note",
    });
  const model: IAutoMovieMotionHumanPropReader["prop"] =
    context.prop(prop).prop;
  if (
    model.fixed !== true ||
    model.motion !== undefined ||
    model.worn !== undefined ||
    model.mounted !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: prop,
      reason: "guitarNote takes a stationary, independently staged guitar",
      fix: "stage the guitar on its support with a fixed frame",
    });
}
