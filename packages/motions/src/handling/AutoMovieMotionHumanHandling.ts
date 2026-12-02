import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanHandVoiced,
  IAutoMovieMotionHumanHandVoicedNote,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { prepareHumanCustodyDemands } from "../compose/internal/humanCustodyDemands";
import { admitPutDown } from "./internal/admitPutDown";
import { PICK_UP_INTERRUPTS } from "./internal/pickUp";
import { putDown as placement } from "./internal/putDown";

/**
 * Handling action templates: fasteners, grasps, placements and handovers of
 * props. Each prepares its motion once as data; its descriptor is its row in
 * `AutoMovieMotionHumanHandlingTable`.
 */
export namespace AutoMovieMotionHumanHandling {
  /**
   * Take a prop at its grip and, when requested, lift it clear and carry it
   * upright. A second hand on the same prop steadies it.
   *
   * Events: `gripClosed` (decisive), `liftOff` when it rises, `lifted`
   * and `upright`.
   *
   * @param context The occurrence, with its prop, grip, hand and lift.
   * @returns The prepared pickup and the hold it leaves in the hand.
   * @throws {AutoMovieMotionHumanRefusal} As the grip and lift are admitted.
   */
  export function pickUp(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      ...AutoMovieMotionHumanGrip.preparePickUp(context),
      family: "pickUp",
      interrupts: PICK_UP_INTERRUPTS,
      overlay: true,
    });
  }

  /**
   * Set a held prop at a world mark, on a bone, or on another prop's socket.
   * The hand keeps the grip through the transport and opens after placement.
   *
   * Events: `placed` (decisive) and `release` when the fingers finish opening.
   *
   * @param context The occurrence, with its held prop, hand and destination.
   * @returns The prepared placement and release.
   * @throws {AutoMovieMotionHumanRefusal} As the grip, destination and approach
   *   are admitted.
   */
  export function putDown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      ...AutoMovieMotionHumanCustody.preparePutDown(context),
      family: "putDown",
      interrupts: placement.interrupts,
      overlay: placement.overlay,
    });
  }

  /**
   * Play a put down with the placement goal available to the earlier pickup.
   *
   * @param params The held prop, hand and placement destination.
   * @returns The playing with its grasp demand.
   */
  export function putDownPlaying(
    params: IAutoMovieMotionHumanPutDown.IParams,
  ): IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanPutDown.IParams> {
    const placement = admitPutDown(params);
    return {
      name: "putDown",
      template: putDown,
      params,
      demands: [
        {
          prop: params.prop,
          side: params.hand ?? "right",
          prepare: (context) => prepareHumanCustodyDemands(context, placement),
        },
      ],
    };
  }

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
    const reach: number = AutoMovieMotionHumanFrame.prepareDistance(context, {
      from: { type: "link", link: `${side}Hand` },
      to: pinched,
    })(0);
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
            reach: AutoMovieMotionHumanFrame.prepareDistance(context, {
              from: { type: "link", link: `${first.side}Hand` },
              to: { type: "site", entity: instrument.prop, site: first.site },
            })(0),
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
