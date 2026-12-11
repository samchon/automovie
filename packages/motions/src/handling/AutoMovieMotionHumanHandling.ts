import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDrawFromCarrier,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPour,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { pour as preparePour } from "../internal/action-preparation/pour";
import { prepareDrawFromCarrier } from "../internal/carrier-draw/prepareDrawFromCarrier";
import { prepareFastenAction } from "../internal/fastening/prepareFastenAction";
import { prepareHarpAction } from "../internal/instrument-performance/prepareHarpAction";
import { prepareInstrumentPlayAction } from "../internal/instrument-performance/prepareInstrumentPlayAction";
import { PICKUP_CUTS } from "../internal/pickup/PICKUP_CUTS";
import { preparePickUpAction } from "../internal/pickup/preparePickUpAction";
import { prepareTakeFromCarrierAction } from "../internal/pickup/prepareTakeFromCarrierAction";
import { PUT_DOWN_CUTS } from "../internal/put-down/PUT_DOWN_CUTS";
import { bindPutDownPlaying } from "../internal/put-down/bindPutDownPlaying";
import { preparePutDownAction, preparePutDownActionResult } from "../internal/put-down/preparePutDownAction";
import { preparePutDownApertureAction } from "../internal/put-down/preparePutDownApertureAction";
import { createHumanMotionAbort } from "../internal/human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../internal/human-refusal-diagnostics/HumanMotionBound";

/** Handling action templates for grasps, placements, fasteners and instruments. */
export namespace AutoMovieMotionHumanHandling {
  /**
   * Pour from a held vessel into a placed receiver while keeping the grip.
   *
   * The vessel tips about its lip above the receiver, transfers liquid between
   * `flowStart` and `flowEnd`, then rights and returns to its carry.
   *
   * @param context The source, receiver, grip and authored stage lengths.
   * @returns The prepared pour with its grip and liquid-transfer interval, or
   *   findings on the entered grip, vessels, timing or reach.
   */
  export function pour(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPour.IParams>,
  ): ReturnType<typeof preparePour> {
    return preparePour(context);
  }

  /** Before closure the hand may abandon the pickup. After lifting it keeps the grip. */
  export const pickUpCuts: IAutoMovieMotionHumanPreparedCuts = PICKUP_CUTS;

  /** The empty hand may leave for standing or walking once the fingers have opened. */
  export const putDownCuts: IAutoMovieMotionHumanPreparedCuts =
    PUT_DOWN_CUTS;

  /**
   * Take a prop by an affordance and lift it to a carrying grip.
   *
   * The stages are approach, closure, load, vertical lift and upright carry.
   * McIntosh et al. (2018, doi:10.1037/xhp0000512) model the approach by wrist
   * travel and grasped width. Johansson and Westling (1984, Exp Brain Res
   * 56:550) distinguish load from lift-off. The load defaults to 0.15 s and
   * the lift to 0.1 m. An explicit zero lift takes the grip in place. If the
   * other hand already holds the prop, the free hand keeps a steadying grip
   * into the following action while the original hand carries the prop.
   *
   * `gripClosed` is decisive. `liftOff` starts the rise, `lifted` marks its end
   * and `upright` marks the end of the return to carry. With zero lift,
   * `lifted` coincides with closure. `pickUpCuts` keeps the grip when cutting
   * to stand or walk after `lifted`.
   *
   * @param context The occurrence, with its prop, grip, hand and lift.
   * @returns The prepared pickup and the hold it leaves in the hand.
   * @throws {Error} `parameter` on `lift` for a negative
   *   height or a nonzero lift by a steadying hand. The grasp may also refuse
   *   a missing affordance or a grip or lift beyond reach.
   * @mechanics delegated
   */
  export function pickUp(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  ): ReturnType<typeof preparePickUpAction> {
    return preparePickUpAction(context);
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
   * @throws {Error} As {@link pickUp}.
   * @mechanics delegated
   */
  export function takeFromCarrier(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  ): ReturnType<typeof prepareTakeFromCarrierAction> {
    return prepareTakeFromCarrierAction(context);
  }

  /**
   * Draw a gripped object out of its carrier along the carrier's line: a
   * sword out of its scabbard.
   *
   * The hand already holds the object seated (`takeFromCarrier` with no
   * lift). The object travels from the carrier's seat (`from.point`) to its
   * opening (`from.aperture`), the line the carrier's slider runs, as one
   * aimed movement over that length, held in the seat's frame
   * (`AutoMovieMotionHumanCustody.move`), so a canted or worn carrier keeps it
   * on its own line. Where the opening lies beyond the arm, the body lowers,
   * leans, turns or steps by the move's recourse. The other hand's `pull` is
   * not taken.
   *
   * Events: `start` and `drawn`, decisive, when the object's frame reaches the
   * opening.
   *
   * @param context The performer, the gripped object, the hand and the
   *   carrier's seat, opening, slider and slide.
   * @returns The prepared draw.
   * @throws {Error} As `AutoMovieMotionHumanCustody.move`:
   *   `affordance` (axis `prop`) when the hand does not hold the object, and
   *   the reach's refusals for an opening beyond the arm and its recourse.
   * @mechanics delegated
   */
  export function drawFromCarrier(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanDrawFromCarrier, "pull">>,
  ): ReturnType<typeof prepareDrawFromCarrier> {
    return prepareDrawFromCarrier(context);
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
   * @throws {Error} As the grip, destination and approach
   *   are admitted.
   * @mechanics delegated
   */
  export function putDown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return preparePutDownAction(context);
  }

  /**
   * Prepare a held prop's placement with its authored destination findings.
   *
   * @param context The performer, held prop, hand and placement destination.
   * @returns The admitted placement and release, or the findings on its fit.
   */
  export function preparePutDown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  ): ReturnType<typeof preparePutDownActionResult> {
    return preparePutDownActionResult(context);
  }

  /**
   * Put a held prop through a receptacle's opening into its seat: a blade
   * returned to its scabbard.
   *
   * The prop passes the receptacle's `approach` stops, its `aperture` and its
   * `insertion` stops in order and mounts on the seat (`point`) at `placed`;
   * the hand opens and returns as `putDown`'s does
   * (`AutoMovieMotionHumanCustody.preparePutDownAperture`). The hand carries
   * the prop the whole way; a receptacle's guide is not taken.
   *
   * Events: `aperture`, `placed` (decisive) and `release`.
   *
   * @param context The performer, the held prop, the hand and the
   *   receptacle's sites.
   * @returns The prepared placement and release.
   * @throws {Error} As
   *   `AutoMovieMotionHumanCustody.preparePutDownAperture`.
   * @mechanics delegated
   */
  export function putDownAperture(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCustody.IPutDownAperture>,
  ): IAutoMovieMotionHumanPrepared {
    return preparePutDownApertureAction(context);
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
    return bindPutDownPlaying(params, preparePutDown);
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
   * Cases, by the fastener's `type`:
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
   * @throws {Error} Each refusal of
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
    return prepareFastenAction(context);
  }

  /**
   * Play an independently supported instrument, optionally working a pedal.
   *
   * The skill-timed approach ends at `play`. The score keeps its authored
   * note offsets from there, including any initial rest. `note1` is decisive.
   * Use MIDI key site names such as `key60` for middle C. Notes retain their
   * authored hands and digits. A strum follows the supplied string order.
   * A fretted score may name a lap or strap support. The player enters with
   * the guitar attached to the supporting thigh or chest. The lower rim must
   * bear on the seated thigh, or both ends of the modeled strap must meet
   * the guitar while its shoulder face bears on the player.
   *
   * Leave the playing hands free and stage the working foot on the released
   * pedal. The pedal holds use action seconds and emit `down<n>` and `up<n>`.
   * The keys and pedal return to rest by `end`. The wrists stay near their
   * last playing sites during recovery.
   *
   * @param context The occurrence, with the instrument, notes and optional pedal.
   * @returns The prepared passage.
   * @throws {Error} The refusals of
   *   `AutoMovieMotionHumanHand.voice` and `AutoMovieMotionHumanFoot.pedal`,
   *   `affordance` on `sides` for a playing hand needed by its entry, or
   *   `parameter` if the fixed end leaves no recovery time or a non-fretted
   *   instrument names body support. `affordance` at `support` or its anchors
   *   for a missing attachment, bearing face or closed strap connection.
   * @mechanics delegated
   */
  export function play(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlay>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareInstrumentPlayAction(context);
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
   * @throws {Error} The refusals of {@link play} for a
   *   missing string, unavailable hand, infeasible pluck or insufficient time.
   * @see https://github.com/cuthbertLab/music21/blob/40e95ae567fe8b8e35317447dc74d5cdbb2fb83d/music21/pitch.py#L2368-L2399 for MIDI pitch numbering.
   * @mechanics delegated
   */
  export function harp(
    context: IAutoMovieMotionHumanActionContext<IHarp>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHarpAction(context);
  }

  /**
   * Bring a site of each held prop to a frame and hold it there: a pen's tip
   * to its `ready` point above the paper, chopstick tips around a morsel, a
   * knife's blade onto the food while the fork's tines go in beside it.
   *
   * Each named hand keeps the grip it entered with, and its arm lays the held
   * site (`IAutoMovieMotionHumanEffectorHeld`) on the hand's target by
   * `brought`, after an aimed movement timed by Fitts's law over the longest
   * site's straight-line travel to its target and the target's `width`. The
   * sites stay there for `hold` seconds, until `end`. Play the held-tool
   * action, such as `AutoMovieMotionHumanHeldTool.write` or
   * `AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork`, next.
   *
   * @param context The held props, their sites and targets, and the hold.
   * @returns The prepared bring, decisive at `brought`.
   * @throws {Error} `parameter` on `hands` when none is
   *   named, on `width` below 0 and on `hold` below 0; `Custody.carry`'s
   *   refusal for a hand that does not hold its prop, and the reach's for a
   *   target the arm cannot lay the site on.
   * @mechanics delegated
   */
  export function bring(
    context: IAutoMovieMotionHumanActionContext<IBring>,
  ): IAutoMovieMotionHumanPrepared {
    const sides: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
      (side: AutoMovieHumanSide): boolean => context.params.hands[side] !== undefined,
    );
    if (sides.length === 0)
      throw createHumanMotionAbort({
        kind: "parameter",
        axis: "hands",
        value: context.params.hands,
        feasible: null,
        reason: "no hand brings a held site",
        fix: "name the left or the right hand's prop, site and target",
      });
    const width: number = HumanMotionBound.least(
      "width",
      context.params.width ?? 0,
      0,
      "m",
    );
    const hold: number = HumanMotionBound.least(
      "hold",
      context.params.hold ?? 0,
      0,
      "s",
    );
    const effector = (side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorHeld => ({
      type: "held",
      prop: context.params.hands[side]!.prop,
      site: context.params.hands[side]!.site,
    });
    const travel: number = Math.max(
      ...sides.map(
        (side: AutoMovieHumanSide): number =>
          AutoMovieMotionHumanReach.prepareMeasure(context, {
            limb: `${side}Arm`,
            side,
            target: context.params.hands[side]!.target,
            effector: effector(side),
          })(0).travel,
      ),
    );
    const phases = AutoMovieMotionHumanPhases.sequence<"bring" | "brought">(
      context,
      {
        phases: [
          {
            name: "bring",
            length: { type: "aimed", reach: travel, target: width },
            event: false,
          },
          { name: "brought", length: hold, fixed: true },
        ],
      },
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: sides.flatMap((side: AutoMovieHumanSide) => {
        const hand: IBringHand = context.params.hands[side]!;
        return [
          AutoMovieMotionHumanReach.arm(context, {
            phases,
            side,
            stages: [
              {
                type: "goal",
                goal: {
                  effector: effector(side),
                  target: hand.target,
                  align: hand.align ?? "frame",
                },
                start: "brought",
              },
            ],
          }),
          AutoMovieMotionHumanCustody.carry(context, {
            phases,
            prop: hand.prop,
            sides: [side],
            start: "start",
            end: "end",
          }),
        ];
      }),
      decisive: "brought",
    });
  }

  /** Held sites brought to frames, by hand. */
  export interface IBring {
    /** Each bringing hand's held prop, its site and the frame it goes to. */
    hands: Partial<Record<AutoMovieHumanSide, IBringHand>>;
    /** The targets' width for the aimed movement, metres; 0 (a point) when absent. */
    width?: number;
    /**
     * Seconds the sites stay on their frames, at least 0; 0 when absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** One hand's held site and the frame it is brought to. */
  export interface IBringHand {
    /** The prop the hand holds at entry. */
    prop: string;
    /** The prop's site brought to the target, such as a pen's tip. */
    site: string;
    /** The frame the site's frame meets. */
    target: IAutoMovieMotionFrameTarget;
    /** How the site's frame meets the target's; `frame` (coincide) when absent. */
    align?: IAutoMovieMotionGoal<IAutoMovieMotionHumanEffectorHeld>["align"];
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
