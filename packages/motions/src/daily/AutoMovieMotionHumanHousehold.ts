import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHandSequenceContact,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
} from "../authoring";

/** Household action templates staged on the performer's entry supports. */
export namespace AutoMovieMotionHumanHousehold {
  /**
   * Set one held laundry bundle into an open washer or basket.
   *
   * Enter within reach of the opening with a rigid bundle in one hand. Its
   * placement site reaches the receiving frame at `loaded`, stays through the
   * dwell, and leaves the hand at `released`. The hand then retracts. The scene
   * provides the clear opening and any fabric deformation. Skill and seed
   * preserve the supplied cue lengths and destination.
   *
   * @param context The entry grip, receiving frame and cue lengths.
   * @returns The placement and release, decisive at `loaded`.
   * @throws {AutoMovieMotionHumanRefusal} For missing custody or placement site,
   *   an unreachable destination or invalid phase lengths.
   * @see https://producthelp.whirlpool.com/Laundry/Washers/Product_Info/Washer_Tips_and_Tricks/Preventing_Damaged_Clothing_in_a_Top_Load_HE_Washer
   * @mechanics delegated
   */
  export function loadLaundry(
    context: IAutoMovieMotionHumanActionContext<ILoadLaundry>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      bundle, side, baseSite, receiving, approachSeconds, dwellSeconds,
      retractSeconds,
    }: ILoadLaundry = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "loaded" | "released" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: approachSeconds, fixed: true, event: false },
        { name: "loaded", length: dwellSeconds, fixed: true },
        { name: "released", length: retractSeconds, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.place(context, {
          phases,
          prop: bundle,
          side,
          via: baseSite,
          target: { type: "rest", on: receiving },
          freedom: { type: "fixed" },
          start: "start",
          time: "loaded",
          holdEnd: "released",
          end: "end",
        }),
      ],
      decisive: "loaded",
      interrupts: END_CUT,
    });
  }

  /**
   * Scrub a supported dish with one out-and-back pass of a held sponge.
   *
   * Stage the dish within reach. Supply sponge poses in its frame with the
   * cleaning face against the dish at `scrubStart`, `scrubTurn` and `scrubEnd`.
   * The return pass ends at the first contact pose. The sponge then lifts to
   * the clear pose by the end and stays held. The scene supplies water and any
   * change in the dish's appearance. Skill and seed preserve the keys and clock.
   *
   * @param context The sponge grip, dish frame, sponge poses and cue lengths.
   * @returns The prepared sponge course, decisive at `scrubStart`.
   * @throws {AutoMovieMotionHumanRefusal} For missing custody, an unavailable
   *   frame, a sponge pose beyond the arm's fit or invalid phase lengths.
   * @see https://www.fda.gov/media/164194/download#page=130
   * @mechanics delegated
   */
  export function washDish(
    context: IAutoMovieMotionHumanActionContext<IWashDish>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      sponge, side, dish, contact, far, clear, approachSeconds, outSeconds,
      backSeconds, liftSeconds,
    }: IWashDish = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "scrubStart" | "scrubTurn" | "scrubEnd" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: approachSeconds, fixed: true, event: false },
        { name: "scrubStart", length: outSeconds, fixed: true },
        { name: "scrubTurn", length: backSeconds, fixed: true },
        { name: "scrubEnd", length: liftSeconds, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.move(context, {
          phases,
          prop: sponge,
          lead: side,
          frame: dish,
          path: [
            { time: "scrubStart", pose: contact },
            { time: "scrubTurn", pose: far },
            { time: "scrubEnd", pose: contact },
            { time: "end", pose: clear },
          ],
        }),
      ],
      decisive: "scrubStart",
      interrupts: END_CUT,
    });
  }

  /**
   * Stage one downward-and-forward chopping stroke with a held kitchen knife.
   *
   * Author the knife poses in the board frame. The knife reaches the raised
   * pose at `raised`, meets the board at `cut`, and lifts clear by the end.
   * Stage the ingredient and free hand clear of the stroke. The scene handles
   * the ingredient's change at `cut`. Skill and seed preserve the poses and
   * the fixed clock.
   *
   * @param context The knife grip, board frame, knife poses and cue lengths.
   * @returns The prepared stroke, decisive at `cut`, with the knife still held.
   * @throws {AutoMovieMotionHumanRefusal} For missing custody, an unavailable
   *   board frame, an unreachable knife pose or invalid phase lengths.
   * @see https://ext.vt.edu/content/pubs_ext_vt_edu/en/FST/FST-268/FST-268.html
   * @mechanics delegated
   */
  export function chopOnBoard(
    context: IAutoMovieMotionHumanActionContext<IChopOnBoard>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      knife, side, board, raised, cut, clear, raiseSeconds, cutSeconds,
      liftSeconds,
    }: IChopOnBoard = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "raise" | "raised" | "cut" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "raise", length: raiseSeconds, fixed: true, event: false },
        { name: "raised", length: cutSeconds, fixed: true },
        { name: "cut", length: liftSeconds, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.move(context, {
          phases,
          prop: knife,
          lead: side,
          frame: board,
          path: [
            { time: "raised", pose: raised },
            { time: "cut", pose: cut },
            { time: "end", pose: clear },
          ],
        }),
      ],
      decisive: "cut",
      interrupts: END_CUT,
    });
  }

  /**
   * Raise a held medicine cup to the lips, tip it, and lower it.
   *
   * Supply cup poses in a frame near the mouth. Its rim reaches the lips at
   * `atLips`, tips at `tipped`, and stays tipped through `lower`. The cup stays
   * in hand. Use `tipped` to cue the scene's contents and swallow. Skill and
   * seed preserve the authored poses and clock.
   *
   * @param context The cup grip, mouth frame, cup poses and cue lengths.
   * @returns The prepared cup course, decisive at `tipped`.
   * @throws {AutoMovieMotionHumanRefusal} For missing custody, an unavailable
   *   mouth frame, an unreachable cup pose or invalid phase lengths.
   * @see https://www.accessdata.fda.gov/drugsatfda_docs/label/2009/022011s002lbl.pdf#page=21
   * @mechanics delegated
   */
  export function takeMedicine(
    context: IAutoMovieMotionHumanActionContext<ITakeMedicine>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      cup, side, mouth, atLips, tipped, lowered, raiseSeconds, tipSeconds,
      dwellSeconds, lowerSeconds,
    }: ITakeMedicine = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "raise" | "atLips" | "tipped" | "lower" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "raise", length: raiseSeconds, fixed: true, event: false },
        { name: "atLips", length: tipSeconds, fixed: true },
        { name: "tipped", length: dwellSeconds, fixed: true },
        { name: "lower", length: lowerSeconds, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.move(context, {
          phases,
          prop: cup,
          lead: side,
          frame: mouth,
          path: [
            { time: "atLips", pose: atLips },
            { time: "tipped", pose: tipped },
            { time: "lower", pose: tipped },
            { time: "end", pose: lowered },
          ],
        }),
      ],
      decisive: "tipped",
      interrupts: END_CUT,
    });
  }

  /**
   * Raise an uncapped inhaler to the lips, key its pressing digit, and lower it.
   *
   * Enter with the inhaler held. Its mouthpiece reaches the lips at `sealed`.
   * The supplied digit reaches the pressed key at `actuated` and returns to
   * its entry angles by `lower`, while the device stays at the mouth. The
   * inhaler then lowers in the same grip. Use `actuated` to cue the device and
   * breathing in the scene. Skill and seed preserve the authored cues.
   *
   * @param context The inhaler grip, mouth frame, poses, digit and cue lengths.
   * @returns The prepared inhaler and digit tracks, decisive at `actuated`.
   * @throws {AutoMovieMotionHumanRefusal} For missing custody, an unavailable
   *   frame, an unreachable pose, invalid phase lengths or an infeasible key.
   * @see https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/219622Orig1s000lbl.pdf#page=31
   * @mechanics delegated
   */
  export function useInhaler(
    context: IAutoMovieMotionHumanActionContext<IUseInhaler>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      inhaler, side, mouth, sealed, lowered, press, raiseSeconds, pressSeconds,
      releaseSeconds, lowerSeconds,
    }: IUseInhaler = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "raise" | "sealed" | "actuated" | "lower" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "raise", length: raiseSeconds, fixed: true, event: false },
        { name: "sealed", length: pressSeconds, fixed: true },
        { name: "actuated", length: releaseSeconds, fixed: true },
        { name: "lower", length: lowerSeconds, fixed: true },
      ],
    });
    const moved: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanCustody.move(context, {
        phases,
        prop: inhaler,
        lead: side,
        frame: mouth,
        path: [
          { time: "sealed", pose: sealed },
          { time: "lower", pose: sealed },
          { time: "end", pose: lowered },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        moved,
        AutoMovieMotionHumanHand.sequence(
          AutoMovieMotionHumanAuthoring.over(context, [moved]),
          {
            phases,
            side,
            prop: inhaler,
            start: "sealed",
            back: "lower",
            keys: [{ time: "actuated", digits: [press], stop: true }],
          },
        ),
      ],
      decisive: "actuated",
      interrupts: END_CUT,
    });
  }

  /**
   * Let a held prop slip from the hand and fall.
   *
   * The grip ends at `dropped`. The prop inherits its displayed velocity at
   * release and then follows the take's flight. The hand relaxes over the
   * remaining phase. Use this for the failed fumble outcome that ends in a
   * drop. Skill and seed preserve the authored release cue.
   *
   * @param context The entry grip and the hold and opening cue lengths.
   * @returns The grip window, opening hand and prop launch, decisive at `dropped`.
   * @throws {AutoMovieMotionHumanRefusal} For missing custody or invalid lengths.
   * @see https://openstax.org/books/university-physics-volume-1/pages/3-5-free-fall
   * @mechanics delegated
   */
  export function dropObject(
    context: IAutoMovieMotionHumanActionContext<IDropObject>,
  ): IAutoMovieMotionHumanPrepared {
    const { prop, side, holdSeconds, openSeconds }: IDropObject = context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "dropped" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "hold", length: holdSeconds, fixed: true, event: false },
          { name: "dropped", length: openSeconds, fixed: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.launch(context, {
          phases,
          prop,
          sides: [side],
          time: "dropped",
          aim: {
            type: "velocity",
            velocity: AutoMovieMotionHumanFrame.prepareSample(context, {
              target: { type: "held", prop },
            })(phases.time("dropped")).velocity,
          },
        }),
        AutoMovieMotionHumanHand.shape(context, {
          phases,
          side,
          shape: "relaxed",
          start: "dropped",
        }),
      ],
      decisive: "dropped",
      interrupts: END_CUT,
    });
  }

  /** One laundry placement into an open receptacle. */
  export interface ILoadLaundry {
    /** Rigid bundle already in hand. */
    bundle: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** Material site on the bundle that lands on the receiving frame. */
    baseSite: string;
    /** Fixed receiving frame inside the washer or basket. */
    receiving: IAutoMovieMotionFrameTarget;
    /** Seconds to bring the bundle to the receiving frame. */
    approachSeconds: number;
    /** Seconds to steady the bundle before release. */
    dwellSeconds: number;
    /** Seconds to open the hand and pull it clear. */
    retractSeconds: number;
  }

  /** One scrubbing pass on a supported dish. */
  export interface IWashDish {
    /** Sponge already in hand. */
    sponge: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The frame of the supported dish. */
    dish: IAutoMovieMotionFrameTarget;
    /** Sponge pose in `dish` at both ends of the scrub's round trip. */
    contact: IAutoMovieRigidTransform;
    /** Sponge pose in `dish` at the turn of the scrub. */
    far: IAutoMovieRigidTransform;
    /** Sponge pose in `dish` after lifting off. */
    clear: IAutoMovieRigidTransform;
    /** Seconds to lower onto the dish. */
    approachSeconds: number;
    /** Seconds along the outward pass. */
    outSeconds: number;
    /** Seconds along the return pass. */
    backSeconds: number;
    /** Seconds to lift off. */
    liftSeconds: number;
  }

  /** One chopping stroke through an ingredient. */
  export interface IChopOnBoard {
    /** Knife already in hand. */
    knife: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The cutting board's frame. */
    board: IAutoMovieMotionFrameTarget;
    /** Knife pose in `board` above the ingredient. */
    raised: IAutoMovieRigidTransform;
    /** Knife pose in `board` with the edge at the cutting surface. */
    cut: IAutoMovieRigidTransform;
    /** Knife pose in `board` after the edge clears the surface. */
    clear: IAutoMovieRigidTransform;
    /** Seconds to raise the knife. */
    raiseSeconds: number;
    /** Seconds for the chopping stroke. */
    cutSeconds: number;
    /** Seconds to clear the cutting surface. */
    liftSeconds: number;
  }

  /** One sip from a prepared medicine cup. */
  export interface ITakeMedicine {
    /** Medicine cup already in hand. */
    cup: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The staged mouth frame. */
    mouth: IAutoMovieMotionFrameTarget;
    /** Cup pose in `mouth` at first lip contact. */
    atLips: IAutoMovieRigidTransform;
    /** Cup pose in `mouth` tipped with the rim still at the lips. */
    tipped: IAutoMovieRigidTransform;
    /** Cup pose in `mouth` after lowering. */
    lowered: IAutoMovieRigidTransform;
    /** Seconds to reach the lips. */
    raiseSeconds: number;
    /** Seconds to tip the cup. */
    tipSeconds: number;
    /** Seconds to hold the cup tipped. */
    dwellSeconds: number;
    /** Seconds to lower the cup. */
    lowerSeconds: number;
  }

  /** One staged actuation of a held inhaler. */
  export interface IUseInhaler {
    /** Uncapped inhaler already in hand. */
    inhaler: string;
    /** The holding and pressing hand. */
    side: AutoMovieHumanSide;
    /** The staged mouth frame. */
    mouth: IAutoMovieMotionFrameTarget;
    /** Inhaler pose in `mouth` during the actuation. */
    sealed: IAutoMovieRigidTransform;
    /** Inhaler pose in `mouth` after lowering. */
    lowered: IAutoMovieRigidTransform;
    /** The pressed digit's angles or a momentary touch on the actuator frame. */
    press: IAutoMovieMotionHumanHandSequencePose | IActuatorTouch;
    /** Seconds to bring the mouthpiece to the lips. */
    raiseSeconds: number;
    /** Seconds from the seal to the pressed key. */
    pressSeconds: number;
    /** Seconds for the digit to release and return. */
    releaseSeconds: number;
    /** Seconds to lower the device. */
    lowerSeconds: number;
  }

  /** A digit touches the actuator at `actuated` and can return immediately. */
  export interface IActuatorTouch extends IAutoMovieMotionHumanHandSequenceContact {
    /** The touch ends at its key. */
    hold: false;
  }

  /** A fumble ending with one prop dropped. */
  export interface IDropObject {
    /** Prop already in hand. */
    prop: string;
    /** The hand that loses the prop. */
    side: AutoMovieHumanSide;
    /** Seconds before the grip ends. */
    holdSeconds: number;
    /** Seconds to relax the hand after release. */
    openSeconds: number;
  }
}

/** A completed chore can lead into another act with the entry supports and any grip. */
const END_CUT: IAutoMovieMotionHumanPreparedCuts = AutoMovieMotionHumanCut.table(
  {
    rows: [
      {
        target: "any",
        window: { start: 1, end: 1 },
        keep: ["stanceFoot", "grip"],
      },
    ],
  },
);
