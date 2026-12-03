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
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import {
  prepareHumanCustodyDemands,
} from "../compose/internal/prepareHumanCustodyDemands";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { admitPutDown } from "./internal/admitPutDown";

const CARRIER_PICKUP_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: 0, end: "gripClosed" },
        blend: "deliberate",
      },
      {
        target: "stand",
        window: { start: "gripClosed", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
      {
        target: "takeFromCarrier",
        window: { start: "gripClosed", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
      {
        target: "walk",
        window: { start: "lifted", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
    ],
  });

/** Handling action templates for grasps, placements, fasteners and instruments. */
export namespace AutoMovieMotionHumanHandling {
  /** Before closure the hand may abandon the pickup. After lifting it keeps the grip. */
  export const pickUpCuts: IAutoMovieMotionHumanPreparedCuts =
    AutoMovieMotionHumanCut.table({
      rows: [
        {
          target: "stand",
          window: { start: 0, end: "gripClosed" },
          blend: "deliberate",
        },
        {
          target: "stand",
          window: { start: "lifted", end: 1 },
          blend: "deliberate",
          keep: ["grip"],
        },
        {
          target: "walk",
          window: { start: "lifted", end: 1 },
          blend: "deliberate",
          keep: ["grip"],
        },
      ],
    });

  /** The empty hand may leave for standing or walking once the fingers have opened. */
  export const putDownCuts: IAutoMovieMotionHumanPreparedCuts =
    AutoMovieMotionHumanCut.table({
      rows: [
        {
          target: "stand",
          window: { start: "release", end: 1 },
          blend: "deliberate",
        },
        {
          target: "walk",
          window: { start: "release", end: 1 },
          blend: "deliberate",
        },
      ],
    });

  /**
   * Take a prop by an affordance and lift it to a carrying grip.
   *
   * The stages are approach, closure, load, vertical lift and upright carry.
   * McIntosh et al. (2018, doi:10.1037/xhp0000512) model the approach by wrist
   * travel and grasped width. Johansson and Westling (1984, Exp Brain Res
   * 56:550) distinguish load from lift-off. The load defaults to 0.15 s and
   * the lift to 0.1 m. An explicit zero lift takes the grip in place. If the
   * other hand already holds the prop, this hand takes a steadying grip.
   *
   * `gripClosed` is decisive. `liftOff` starts the rise, `lifted` marks its end
   * and `upright` marks the end of the return to carry. With zero lift,
   * `lifted` coincides with closure. `pickUpCuts` keeps the grip when cutting
   * to stand or walk after `lifted`.
   *
   * @param context The occurrence, with its prop, grip, hand and lift.
   * @returns The prepared pickup and the hold it leaves in the hand.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `lift` for a negative
   *   height or a nonzero lift by a steadying hand. The grasp may also refuse
   *   a missing affordance or a grip or lift beyond reach.
   * @mechanics delegated
   */
  export function pickUp(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      ...AutoMovieMotionHumanGrip.preparePickUp(context),
      family: "pickUp",
      interrupts: pickUpCuts,
      overlay: true,
    });
  }

  /**
   * Take a displayed object from a carrier with the ordinary pickup grip.
   *
   * Stage the object's grasp site at the carrier and leave its lift clear.
   * From `gripClosed`, a cut to stand or another carrier pickup can retain
   * the grasp. A cut to walk still waits for `lifted`.
   *
   * A nonzero lift uses the ordinary load and rise phases. Set the lift to
   * zero if a later action will move the prop off the display. If the other
   * hand is already carrying the prop, this hand may only steady it.
   *
   * @param context The displayed object, pickup hand and lift.
   * @returns The pickup plan with the earlier grip-retaining cut.
   * @throws {AutoMovieMotionHumanRefusal} As {@link pickUp}.
   * @mechanics delegated
   */
  export function takeFromCarrier(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return { ...pickUp(context), interrupts: CARRIER_PICKUP_CUTS };
  }

  /**
   * Set a held prop at a world mark, on a bone or on another prop's socket.
   *
   * The hand transports the prop with its entry grip offset. A direct
   * placement approaches from above for the last 0.05 m by default. A bone
   * or socket receives custody at `placed`, the decisive event. A world
   * placement leaves the prop resting with its origin within 10 mm of the
   * mark. The fingers finish opening at `release`, 0.2 s after `placed` by
   * default. `putDownCuts` permits a cut to stand or walk from `release`.
   * Both defaults are provisional.
   *
   * In a chain starting with a pickup, use `putDownPlaying` to let the grasp
   * account for the requested resting attitude or socket alignment.
   *
   * @param context The occurrence, with its held prop, hand and destination.
   * @returns The prepared placement and release.
   * @throws {AutoMovieMotionHumanRefusal} As the grip, destination and approach
   *   are admitted.
   * @mechanics delegated
   */
  export function putDown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      ...AutoMovieMotionHumanCustody.preparePutDown(context),
      family: "putDown",
      interrupts: putDownCuts,
      overlay: true,
    });
  }

  /**
   * Bind a put-down playing to its earlier grasp demand.
   *
   * A world mark constrains the matching hand's earlier grasp when the prop
   * declares an affordance. An authored rotation also constrains its up axis.
   * A rigid mount through the held prop's own socket asks both sockets to
   * align. A tracked receiver is fitted when the put-down starts.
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
   * @mechanics delegated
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
   * Play an independently supported instrument, optionally working a pedal.
   *
   * The skill-timed approach ends at `play`. The score keeps its authored
   * note offsets from there, including any initial rest. `note1` is decisive.
   * Use MIDI key site names such as `key60` for middle C. Notes retain their
   * authored hands and digits. A strum follows the supplied string order.
   *
   * Leave the playing hands free and stage the working foot on the released
   * pedal. The pedal holds use action seconds and emit `down<n>` and `up<n>`.
   * The keys and pedal return to rest by `end`. The wrists stay near their
   * last playing sites during recovery.
   *
   * @param context The occurrence, with the instrument, notes and optional pedal.
   * @returns The prepared passage.
   * @throws {AutoMovieMotionHumanRefusal} The refusals of
   *   `AutoMovieMotionHumanHand.voice` and `AutoMovieMotionHumanFoot.pedal`,
   *   `affordance` on `sides` for a playing hand needed by its entry, or
   *   `parameter` if the fixed end leaves no recovery time.
   * @mechanics delegated
   */
  export function play(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlay>,
  ): IAutoMovieMotionHumanPrepared {
    const { instrument, notes, sides, duration, pedal } = context.params;
    const voiced: IAutoMovieMotionHumanHandVoiced =
      AutoMovieMotionHumanRefusal.unwrap(
        AutoMovieMotionHumanHand.measureVoice(context, {
          instrument,
          notes,
          ...(sides !== undefined ? { sides } : {}),
        }),
      );
    const first: IAutoMovieMotionHumanHandVoicedNote = voiced.notes[0]!;
    const sounding: AutoMovieHumanSide | undefined =
      instrument.type === "fretted" && instrument.sound !== "none"
        ? first.side === "left"
          ? "right"
          : "left"
        : undefined;
    const firstHand: AutoMovieHumanSide =
      first.digit === undefined ? (sounding ?? first.side) : first.side;
    const playing: Set<AutoMovieHumanSide> = new Set(
      voiced.notes
        .filter(
          ({ digit }: IAutoMovieMotionHumanHandVoicedNote): boolean =>
            digit !== undefined,
        )
        .map(
          ({ side }: IAutoMovieMotionHumanHandVoicedNote): AutoMovieHumanSide =>
            side,
        ),
    );
    if (sounding !== undefined) playing.add(sounding);
    for (const side of playing)
      AutoMovieMotionHumanEntry.free(context, { side, axis: "sides" });

    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "play" | "recover" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: {
            type: "aimed",
            reach: AutoMovieMotionHumanFrame.prepareDistance(context, {
              from: { type: "link", link: `${firstHand}Hand` },
              to: { type: "site", entity: instrument.prop, site: first.site },
            })(0),
            target: 0,
          },
          event: false,
        },
        {
          name: "play",
          length: voiced.end,
          fixed: true,
        },
        {
          name: "recover",
          length:
            duration === undefined
              ? AutoMovieMotionHumanPhases.pause("brief")
              : { type: "at", time: duration },
          event: false,
          fixed: true,
        },
      ],
    });
    AutoMovieMotionHumanRefusal.Bound.above(
      "duration",
      phases.end,
      phases.time("recover"),
      "s",
    );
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
        ...(pedal === undefined
          ? []
          : [AutoMovieMotionHumanFoot.pedal(context, { ...pedal, phases })]),
      ],
      decisive: "note1",
    });
  }

  /**
   * Pluck an open-string harp passage.
   *
   * Sites are named by MIDI pitch, such as `string69` for A4. Score times
   * count from `play`, after the approach. Each pluck touches on its beat.
   * A hand that the score does not use can keep its entry grip.
   *
   * @param context The staged harp, timed notes and optional hand assignments.
   * @returns The prepared passage, decisive at the first note.
   * @throws {AutoMovieMotionHumanRefusal} The refusals of {@link play} for a
   *   missing string, unavailable hand, infeasible pluck or insufficient time.
   * @see https://github.com/cuthbertLab/music21/blob/40e95ae567fe8b8e35317447dc74d5cdbb2fb83d/music21/pitch.py#L2368-L2399 for MIDI pitch numbering.
   * @mechanics delegated
   */
  export function harp(
    context: IAutoMovieMotionHumanActionContext<IHarp>,
  ): IAutoMovieMotionHumanPrepared {
    const { prop, ...passage } = context.params;
    return play({
      ...context,
      params: { ...passage, instrument: { type: "strings", prop } },
    });
  }

  /** An open-string passage on a staged harp. */
  export interface IHarp extends Omit<
    IAutoMovieMotionHumanPlay,
    "instrument" | "pedal"
  > {
    /** Independently supported harp with `string<MIDI number>` sites. */
    prop: string;
  }
}
