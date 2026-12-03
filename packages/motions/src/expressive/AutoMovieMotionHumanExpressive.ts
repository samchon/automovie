import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law";

/** Action templates for fingerspelling, mime and stage magic. */
export namespace AutoMovieMotionHumanExpressive {
  /**
   * Fingerspell an authored phrase with one already raised hand.
   *
   * Each `letter.N` cue marks the Nth authored handshape, numbered from one.
   * The intermediate keys pass through their shapes in order. The last shape
   * stays through `spellingEnded`, then the digits return to their entry pose.
   * `spellingEnded` opens cuts to stand or walk. The wrist keeps its entered
   * orientation and location. Use this for letters that can be formed there,
   * with the contextual digits and timing supplied by the signer.
   *
   * Jerde, Soechting and Flanders (2003) measured how a handshape changes
   * with neighboring letters. The plan preserves authored keys and seconds
   * across skill and seed, using the public keyed digit sequence.
   *
   * @param context The signing hand, its entry pose and the timed handshapes.
   * @returns The entered base and the digit sequence with its last letter decisive.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `side` for a hand
   *   already holding or bearing. A nonpositive approach, coincident keys,
   *   invalid digit poses or cross-digit clearance failures also refuse.
   * @see https://www.jneurosci.org/content/23/6/2383
   * @see https://www.dgp.toronto.edu/papers/gelkoura_SCA2003.pdf
   * @mechanics delegated
   */
  export function fingerspell(
    context: IAutoMovieMotionHumanActionContext<IFingerspell>,
  ): IAutoMovieMotionHumanPrepared {
    const { side, letters, approach, recover } = context.params;
    AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
    const cues: readonly ILetterCue[] = letters.map(
      (letter: ILetter, i: number): ILetterCue => ({
        ...letter,
        name: `letter.${i + 1}`,
      }),
    );
    const last: string = cues.at(-1)!.name;
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "approach",
            length: AutoMovieMotionHumanRefusal.Bound.above(
              "approach", approach, 0, "s",
            ),
            fixed: true,
            event: false,
          },
          ...cues.map(
            ({ name, duration }: ILetterCue): IAutoMovieMotionHumanPhases.IPhase => ({
              name,
              length: duration,
              fixed: true,
            }),
          ),
          { name: "spellingEnded", length: recover, fixed: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanHand.sequence(context, {
          phases,
          side,
          keys: [
            ...cues.map(
              ({ name, digits }: ILetterCue): IAutoMovieMotionHumanHand.ISequenceKey<string> => ({
                time: name,
                digits,
                stop: name === last,
              }),
            ),
            { time: "spellingEnded", digits: [], stop: true },
          ],
          back: "end",
        }),
      ],
      family: "fingerspell",
      decisive: last,
      interrupts: recoveryCuts("spellingEnded"),
    });
  }

  /**
   * Place one flat palm against an imaginary wall, pause and withdraw.
   *
   * The fixed world frame names the point and the wall's outward normal.
   * `wallTouched` marks arrival and starts the hold. `wallReleased` ends the
   * hold and opens cuts to stand or walk. The arm returns to its entry goal
   * with its fingers flat. The wall has no entity, load or real contact.
   * Phase seconds and the touch point stay fixed across seeds.
   *
   * @param context The miming hand, wall frame and phase times.
   * @returns The entered base with one palm reach and `wallTouched` decisive.
   * @throws {AutoMovieMotionHumanRefusal} An occupied or weight-bearing hand,
   *   unordered times or a wall point the arm cannot reach without recruiting
   *   the body.
   * @see https://americanarchive.org/catalog/cpb-aacip-15-49g4fgv7
   * @mechanics delegated
   */
  export function mimeWall(
    context: IAutoMovieMotionHumanActionContext<IMimeWall>,
  ): IAutoMovieMotionHumanPrepared {
    const { side, wall, approach, hold, recover } = context.params;
    AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
    const phases: IAutoMovieMotionHumanPhases<
      "approach" | "wallTouched" | "wallReleased" | "start" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "wallTouched", length: hold, fixed: true },
        { name: "wallReleased", length: recover, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanReach.arm(context, {
          phases,
          side,
          shape: "flat",
          recourse: [],
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side, surface: "palm" },
                target: wall,
                align: "contact",
                freedom: {
                  type: "slab",
                  normal: { x: 0, y: 1, z: 0 },
                  of: wall,
                },
              },
              start: "wallTouched",
              end: "wallReleased",
              touch: true,
            },
          ],
          back: "end",
        }),
      ],
      family: "mimeWall",
      decisive: "wallTouched",
      interrupts: recoveryCuts("wallReleased"),
    });
  }

  /**
   * Open the apparently loaded hand for the reveal of a coin vanish.
   *
   * Enter after the feint with the coin palmed in one hand and the empty hand
   * closed and already turned for the audience. At `emptyHandShown` the empty
   * hand reaches its authored open shape. It holds through `displayEnded`,
   * then restores its entry finger angles. The other hand keeps the coin in
   * its entered grip through the act and past its end. Cut to stand or walk
   * from `displayEnded`. Timing and grip stay fixed across skill and seed.
   *
   * The reveal follows the last beat of Mac King's filmed vanish in Cui et
   * al., Figure 2A. Set the audience view and palmed grip in the entry scene.
   *
   * @param context The palmed coin, the empty displaying hand and its reveal times.
   * @returns The retained coin hold and the digit sequence, with `emptyHandShown` decisive.
   * @throws {AutoMovieMotionHumanRefusal} An occupied displaying hand or a
   *   coin absent from the entry holds, a nonpositive opening, unordered
   *   keys, or a digit pose that exceeds the hand's range or clearance.
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC3202226/#F2
   * @mechanics delegated
   */
  export function coinVanishReveal(
    context: IAutoMovieMotionHumanActionContext<ICoinVanishReveal>,
  ): IAutoMovieMotionHumanPrepared {
    const { side, coin, open, opening, display, recover } = context.params;
    AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
    const holder: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
      prop: coin,
      axis: "coin",
    });
    const phases: IAutoMovieMotionHumanPhases<
      "opening" | "emptyHandShown" | "displayEnded" | "start" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "opening",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "opening",
            opening,
            0,
            "s",
          ),
          fixed: true,
          event: false,
        },
        { name: "emptyHandShown", length: display, fixed: true },
        { name: "displayEnded", length: recover, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: coin,
          sides: [holder],
          start: "start",
          end: "end",
        }),
        AutoMovieMotionHumanHand.sequence(context, {
          phases,
          side,
          keys: [
            { time: "emptyHandShown", digits: open, stop: true },
            { time: "displayEnded", digits: [], stop: true },
          ],
          back: "end",
        }),
      ],
      family: "coinVanishReveal",
      decisive: "emptyHandShown",
      interrupts: recoveryCuts("displayEnded"),
    });
  }

  /** One or more authored digit poses at an instant, each digit named once. */
  export type Handshape = readonly [
    IAutoMovieMotionHumanHandSequencePose,
    ...IAutoMovieMotionHumanHandSequencePose[],
  ];

  /** A one-handed phrase staged at the signing hand's entered wrist. */
  export interface IFingerspell {
    /** The free, already raised signing hand. */
    side: AutoMovieHumanSide;

    /** The handshapes in spelling order. */
    letters: readonly [ILetter, ...ILetter[]];

    /** Positive seconds to form the first handshape from entry. */
    approach: number;

    /** Positive seconds after the last display to restore the entry angles. */
    recover: number;
  }

  /** A handshape keyed at the start of one letter's span. */
  export interface ILetter {
    /** The digit angles for this letter in context. Omitted digits retain their angles. */
    digits: Handshape;

    /** Positive seconds to the next letter's key, or the last letter's display time. */
    duration: number;
  }

  /** A one-palm fixed point in the imaginary-wall mime. */
  export interface IMimeWall {
    /** The free hand facing the wall. */
    side: AutoMovieHumanSide;

    /** The fixed world frame at the palm point, with +Y pointing out of the wall. */
    wall: IAutoMovieMotionFrameTargetWorld;

    /** Positive seconds to reach the wall. */
    approach: number;

    /** Nonnegative seconds the palm stays at the wall. */
    hold: number;

    /** Positive seconds to withdraw to the entered arm goal. */
    recover: number;
  }

  /** An empty-hand reveal with the coin already palmed in the other hand. */
  export interface ICoinVanishReveal {
    /** The free hand that opens. */
    side: AutoMovieHumanSide;

    /** The subject of the coin held by the other hand at entry. */
    coin: string;

    /** The displaying hand's open digit angles. Omitted digits retain their entry angles. */
    open: Handshape;

    /** Positive seconds for the empty hand to open. */
    opening: number;

    /** Positive seconds to display the open hand. */
    display: number;

    /** Positive seconds to restore the displaying hand's entry angles. */
    recover: number;
  }
}

/** A letter's pose and span with its indexed clock name. */
interface ILetterCue extends AutoMovieMotionHumanExpressive.ILetter {
  name: string;
}

/** Stand or walk once the last held beat ends. */
function recoveryCuts(start: string): IAutoMovieMotionHumanPreparedCuts {
  return AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start, end: 1 }, blend: "deliberate" },
      { target: "walk", window: { start, end: 1 }, blend: "deliberate" },
    ],
  });
}
