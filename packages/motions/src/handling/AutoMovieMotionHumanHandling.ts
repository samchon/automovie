import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanHandVoiced,
  IAutoMovieMotionHumanHandVoicedNote,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * Handling action templates: fasteners, grasps, placements and handovers of
 * props. Each prepares its motion once as data; its descriptor is its row in
 * `AutoMovieMotionHumanHandlingTable`.
 */
export namespace AutoMovieMotionHumanHandling {
  /**
   * Work a fastener with one hand's pinch while the other hand steadies the
   * cloth or the casing: draw a zip by its pull, or pass a button through its
   * opening.
   *
   * YKK's usage guidance calls for a straight pull along the zipper chain while
   * the casing is held (https://lyncs.ykkfastening.com/shop/pages/about_products_09.aspx).
   * The hand leaves at `start`, pinches the fastener at `stroke`, works it
   * through by `relax` and is back at `end`; the other hand holds `steady`
   * meanwhile (`AutoMovieMotionHumanHand.fasten`). The approach is timed by
   * Fitts's law over the hand's distance to the fastener's pinched face, a
   * point target, and the return by that distance alone.
   *
   * Cases, each a row of `AutoMovieMotionHumanHandlingTable`:
   *
   * - `zip`: `fastener: { type: "zip", pull, articulation, travel? }`, a
   *   pouch's casing as `steady`;
   * - `button`: `fastener: { type: "button", button, opening }`, the panel's
   *   rim as `steady`.
   *
   * Pass `direction: "open"` to unzip or unbutton.
   *
   * Events: `stroke`, `pinched`, `relax`, `fastened` (decisive) and `end`.
   *
   * @param context The occurrence, with the fastener, the steadying site, the
   *   stroke and the hand bound.
   * @returns The prepared stroke.
   * @throws {AutoMovieMotionHumanRefusal} Each refusal of
   *   `AutoMovieMotionHumanHand.fasten`: `affordance` (axis `fastener.pull`)
   *   for pull faces that are not opposed, (axis `fastener.button`) for a
   *   button that faces away, (axis `fastener.opening`) for an opening
   *   narrower than its button, and `reach` (axis `fastener`) for a fastener
   *   beyond the hand. `parameter` (axis `phases[1].length`) for a negative
   *   `duration` (`AutoMovieMotionHumanPhases.sequence`).
   */
  export function fasten(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFasten>,
  ): IAutoMovieMotionHumanPrepared {
    const { fastener, direction, steady, duration } = context.params;
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const pinched: IAutoMovieMotionFrameTargetSite =
      fastener.type === "zip" ? fastener.pull[0] : fastener.button;
    const reach: number = AutoMovieMotionHumanFrame.distance(context, {
      from: { type: "link", link: `${side}Hand` },
      to: pinched,
      seconds: 0,
    });
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "stroke" | "relax" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "aimed", reach, target: 0 },
          event: false,
        },
        { name: "stroke", length: duration },
        { name: "relax", length: { type: "transport", reach } },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family: "fasten",
      // Once the button is through, the hands may leave for anything.
      interrupts: {
        any: [
          { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanHand.fasten(context, {
          phases,
          side,
          fastener,
          ...(direction !== undefined ? { direction } : {}),
          ...(steady !== undefined ? { steady } : {}),
          start: "start",
          time: "stroke",
          holdEnd: "relax",
          end: "end",
        }),
      ],
      decisive: "fastened",
    });
  }

  /**
   * Play notes on an instrument's keys, strings or fingerboard: a melody, a
   * chord, or a whole score on a piano, a harp, a guitar or a cello.
   *
   * The hands leave at `start` for the first note's site, the passage opens at
   * `play` and every note sounds at its onset from there; the hands stay on the
   * instrument at `end`. The passage lasts as long as
   * `AutoMovieMotionHumanHand.measureVoice` reports, and its notes are played
   * by `AutoMovieMotionHumanHand.voice`, which keeps each note's digit and
   * chooses the others. The approach is timed by Fitts's law over the first
   * hand's distance to its note's site, a point target.
   *
   * Cases:
   *
   * - a keyboard score or a single key: `instrument: { type: "keys", prop,
   *   travel }`, every note of the score in `notes`;
   * - a fretted chord or note: `instrument: { type: "fretted", prop, strings,
   *   frets, sound }`, one onset for the chord's notes;
   * - a harp's strings: `instrument: { type: "strings", prop }`.
   *
   * Skill scatters the onsets within the performer's timing spread, and the
   * seed draws them; the fingering never changes with them.
   *
   * Events: `play`, `note<n>` at each onset from 1 (`note1` decisive) and
   * `end`.
   *
   * @param context The occurrence, with the instrument, the notes and the
   *   hands bound.
   * @returns The prepared passage.
   * @throws {AutoMovieMotionHumanRefusal} Each refusal of
   *   `AutoMovieMotionHumanHand.measureVoice`: `affordance` (axis
   *   `instrument.prop`) for a missing key or string site, `parameter` (axis
   *   `notes[i].pitch`) for a pitch the instrument lacks, and `reach` (axis
   *   `notes[i]`) for a chord wider than the hand.
   */
  export function play(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlay>,
  ): IAutoMovieMotionHumanPrepared {
    const { instrument, notes, sides } = context.params;
    const voiced: IAutoMovieMotionHumanHandVoiced =
      AutoMovieMotionHumanRefusal.unwrap(
        AutoMovieMotionHumanHand.measureVoice(context, {
          instrument,
          notes,
          ...(sides !== undefined ? { sides } : {}),
        }),
      );
    const first: IAutoMovieMotionHumanHandVoicedNote = voiced.notes[0]!;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "play" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: {
            type: "aimed",
            reach: AutoMovieMotionHumanFrame.distance(context, {
              from: { type: "link", link: `${first.side}Hand` },
              to: { type: "site", entity: instrument.prop, site: first.site },
              seconds: 0,
            }),
            target: 0,
          },
          event: false,
        },
        { name: "play", length: voiced.duration, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanHand.voice(context, {
          phases,
          instrument,
          notes,
          ...(sides !== undefined ? { sides } : {}),
          start: "start",
          time: "play",
        }),
      ],
      decisive: "note1",
    });
  }
}
