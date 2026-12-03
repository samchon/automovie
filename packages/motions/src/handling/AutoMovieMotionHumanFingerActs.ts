import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanGrip } from "../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";

/** Action templates for manipulating small surfaces with the digits. */
export namespace AutoMovieMotionHumanFingerActs {
  /**
   * Text with both thumbs on a stationary touchscreen.
   *
   * Enter with the wrists already beside the supported screen. Each tap lands
   * the named thumb pad at its key, holds until release and lifts to its hover
   * before the next tap. After the last lift, both thumbs return to their
   * entered angles. Azenkot and Zhai (MobileHCI 2012) measured two-thumb text
   * entry with each thumb serving a region of the keyboard. The caller assigns
   * the keys to the thumbs and supplies exact tap times for the shot.
   *
   * `tap1`, `tap1Released` and `tap1Lifted` name the first key's boundaries,
   * followed by the corresponding events of subsequent taps. The last tap is
   * decisive. A cut to stand or walk may begin after the last lift.
   *
   * @param context The entered wrists, stationary screen and timed taps.
   * @returns The entered base with a keyed digit sequence for each thumb.
   * @throws {AutoMovieMotionHumanRefusal} A phase refuses negative timing.
   *   `AutoMovieMotionHumanHand.sequence` refuses a missing thumb's keys,
   *   coincident keys for one thumb, unreachable goals or a screen contact
   *   that cannot stay stationary relative to the wrist through release.
   * @see https://doi.org/10.1145/2371574.2371612
   * @mechanics delegated
   */
  export function text(
    context: IAutoMovieMotionHumanActionContext<IText>,
  ): IAutoMovieMotionHumanPrepared {
    const { taps, settle } = context.params;
    const strokes: readonly IStroke[] = taps.map(
      (tap: IThumbTap, i: number): IStroke => ({
        ...tap,
        landed: `tap${i + 1}`,
        released: `tap${i + 1}Released`,
        lifted: `tap${i + 1}Lifted`,
        approaching: `tap${i + 1}Approach`,
      }),
    );
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: strokes.flatMap(
          (stroke: IStroke, i: number): IAutoMovieMotionHumanPhases.IPhase[] => [
            {
              name: stroke.approaching,
              length: stroke.approach,
              fixed: true,
              event: false,
            },
            { name: stroke.landed, length: stroke.dwell, fixed: true },
            { name: stroke.released, length: stroke.lift, fixed: true },
            {
              name: stroke.lifted,
              length: i === strokes.length - 1 ? settle : 0,
              fixed: true,
            },
          ],
        ),
      });
    const last: IStroke = strokes.at(-1)!;
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: SIDES.map((side: AutoMovieHumanSide) =>
        AutoMovieMotionHumanHand.sequence(context, {
          phases,
          side,
          keys: thumbKeys(strokes, side),
          back: "end",
        }),
      ),
      family: "text",
      decisive: last.landed,
      interrupts: recoveredCuts(last.lifted),
    });
  }

  /**
   * Pinch and turn one articulated page of a supported book.
   *
   * The hand closes on `page-edge` at `pageHeld`, drives the `page` hinge
   * until `pageTurned` and returns empty while the leaf keeps its final angle.
   * The single rigid leaf follows the book's articulation. For observed finger
   * contact during manual page turns, see "A Study on Pressure Modulation
   * for Biomimetic Fine Manipulation", § IV.
   *
   * A cut to stand or walk may begin once the page has turned and the hand
   * starts its release.
   *
   * @param context The supported book, operating hand, angle and phase times.
   * @returns The page grip, drive and release, with `pageTurned` decisive.
   * @throws {AutoMovieMotionHumanRefusal} Negative phase times or the timed
   *   grip drive's refusals for unordered boundaries, unreachable wrists or a
   *   swing outside the page hinge's remaining range.
   * @see https://api.repository.cam.ac.uk/server/api/core/bitstreams/4d1c1392-b98d-4319-b8ce-cb00bee54afa/content
   * @mechanics delegated
   */
  export function turnPage(
    context: IAutoMovieMotionHumanActionContext<ITurnPage>,
  ): IAutoMovieMotionHumanPrepared {
    const { book, side, angle, approach, turn, recover } = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "approach" | "pageHeld" | "pageTurned" | "start" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "pageHeld", length: turn, fixed: true },
        { name: "pageTurned", length: recover, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanGrip.drive(context, {
          phases,
          target: { type: "site", entity: book, site: "page-edge" },
          effector: { type: "hand", side, surface: "grip" },
          mechanism: { type: "swing", angle },
          time: "pageHeld",
          holdEnd: "pageTurned",
          end: "end",
        }),
      ],
      family: "turnPage",
      decisive: "pageTurned",
      interrupts: recoveredCuts("pageTurned"),
    });
  }

  /**
   * Lay one already pinched playing card at its dealt position.
   *
   * `cardLanded` marks contact with the destination. At `cardDealt` the hand
   * releases the card and starts to return empty. This is one placement in a
   * deal, after the card has been separated from the deck. Stage the card's
   * face and heading with the destination frame.
   *
   * @param context The entered card grip, fixed destination and phase lengths.
   * @returns The placement and release, with `cardDealt` decisive.
   * @throws {AutoMovieMotionHumanRefusal} For absent custody, invalid timing,
   *   or a destination the card cannot meet within the placement bounds.
   * @see https://github.com/shlomif/PySolFC/blob/0d48f10c96a1040a432f2f3bf6697d1a340e01f4/pysollib/stack.py#L1728-L1740
   * @mechanics delegated
   */
  export function dealCard(
    context: IAutoMovieMotionHumanActionContext<IPiecePlacement>,
  ): IAutoMovieMotionHumanPrepared {
    return placePiece(context, "dealCard", "cardLanded", "cardDealt");
  }

  /**
   * Count one already pinched banknote or coin by placing it on a mark.
   *
   * `pieceLanded` marks contact with the tray or counted pile. At the
   * decisive cue `pieceCounted`, the grip releases and the hand returns
   * empty. Stage the piece separately from the uncounted pile at entry.
   *
   * @param context The entered grip, fixed destination and phase lengths.
   * @returns The placement and release, with `pieceCounted` decisive.
   * @throws {AutoMovieMotionHumanRefusal} For absent custody, invalid timing,
   *   or a destination the piece cannot meet within the placement bounds.
   * @mechanics delegated
   */
  export function countMoney(
    context: IAutoMovieMotionHumanActionContext<IPiecePlacement>,
  ): IAutoMovieMotionHumanPrepared {
    return placePiece(context, "countMoney", "pieceLanded", "pieceCounted");
  }

  /** An authored sequence of thumb taps on one supported touchscreen. */
  export interface IText {
    /** Taps in playback order, including at least one for each thumb. */
    taps: readonly [IThumbTap, IThumbTap, ...IThumbTap[]];

    /** Positive time for both thumbs to return after the final lift, seconds. */
    settle: number;
  }

  /** One contact with a touchscreen key and the lift that follows it. */
  export interface IThumbTap {
    /** The thumb that touches this key. */
    side: AutoMovieHumanSide;

    /** The key's point and outward normal, as a site or an offset on the screen. */
    key: IAutoMovieMotionFrameTargetSite | IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite>;

    /** The lifted pad's frame above the screen, with +Y pointing toward the pad. */
    hover: IAutoMovieMotionFrameTarget;

    /** Time from the previous lift or the act's start to this tap, seconds. */
    approach: number;

    /** Positive time on the key before release, seconds. */
    dwell: number;

    /** Positive time from release to the lifted pad, seconds. */
    lift: number;
  }

  /** A modeled book leaf turned by its precision edge grip. */
  export interface ITurnPage {
    /** The supported book with a `page-edge` grip riding its `page` hinge. */
    book: string;

    /** The hand turning the page. */
    side: AutoMovieHumanSide;

    /** Signed hinge movement from the book's entered state, degrees. */
    angle: number;

    /** Time from entry to the closed pinch, seconds. */
    approach: number;

    /** Positive time from closure to the leaf's destination, seconds. */
    turn: number;

    /** Positive time to return the released hand to entry, seconds. */
    recover: number;
  }

  /** An entered precision grip releasing one rigid piece onto a fixed support. */
  export interface IPiecePlacement {
    /** A distinct card, banknote or coin held by `side` at entry. */
    piece: string;

    /** The hand that holds and places the piece. */
    side: AutoMovieHumanSide;

    /** A bearing site on the piece. Its origin is used when omitted. */
    bearing?: string;

    /** The fixed frame the bearing site or origin must meet at landing. */
    target: IAutoMovieMotionFrameTarget;

    /** Seconds from entry to landing. */
    approach: number;

    /** Seconds to keep the grip after landing, zero or greater. */
    hold: number;

    /** Seconds from release to the placing hand's return. */
    recover: number;
  }
}

/** Place the entered piece and separate the landing and release cues. */
function placePiece(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IPiecePlacement>,
  family: "dealCard" | "countMoney",
  landed: "cardLanded" | "pieceLanded",
  released: "cardDealt" | "pieceCounted",
): IAutoMovieMotionHumanPrepared {
  const { piece, side, bearing, target, approach, hold, recover } = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | typeof landed | typeof released | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: approach, fixed: true, event: false },
      { name: landed, length: hold, fixed: true },
      { name: released, length: recover, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.place(context, {
        phases,
        prop: piece,
        side,
        target: { type: "rest", on: target },
        ...(bearing === undefined ? {} : { via: bearing }),
        start: "start",
        time: landed,
        holdEnd: released,
        end: "end",
        recourse: [],
      }),
    ],
    family,
    decisive: released,
    interrupts: recoveredCuts(released),
  });
}

/** The four named instants for one tap. */
interface IStroke extends AutoMovieMotionHumanFingerActs.IThumbTap {
  approaching: string;
  landed: string;
  released: string;
  lifted: string;
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** The pad holds through release and then rises to the authored hover. */
function thumbKeys(
  strokes: readonly IStroke[],
  side: AutoMovieHumanSide,
): readonly IAutoMovieMotionHumanHand.ISequenceKey<string>[] {
  return strokes
    .filter((stroke: IStroke): boolean => stroke.side === side)
    .flatMap((stroke: IStroke): IAutoMovieMotionHumanHand.ISequenceKey<string>[] => [
      {
        time: stroke.landed,
        stop: true,
        digits: [{ type: "contact", digit: "thumbPad", target: stroke.key }],
      },
      { time: stroke.released, stop: true, digits: [] },
      {
        time: stroke.lifted,
        stop: true,
        digits: [{ type: "contact", digit: "thumbPad", target: stroke.hover, hold: false }],
      },
    ]);
}

/** Stand or walk once the last contact has ended. */
function recoveredCuts(window: string): IAutoMovieMotionHumanPreparedCuts {
  return AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: window, end: 1 },
        blend: "deliberate",
      },
      { target: "walk", window: { start: window, end: 1 }, blend: "deliberate" },
    ],
  });
}
