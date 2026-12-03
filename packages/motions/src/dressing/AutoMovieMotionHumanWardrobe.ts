import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWardrobeSide,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/** Put on headwear, pass a sleeve or shoe, and work a staged zip. */
export namespace AutoMovieMotionHumanWardrobe {
  /** The held prop, hand and manner left open by a headwear row. */
  export type IDressRow = Omit<IAutoMovieMotionHumanDress.IParams, "item">;

  /**
   * Put a held hat onto the crown.
   *
   * @param context The hat, hand and manner.
   * @returns The hat row of {@link dress}, including the custody transfer.
   * @throws {AutoMovieMotionHumanRefusal} As {@link dress}.
   */
  export function dressHat(
    context: IAutoMovieMotionHumanActionContext<IDressRow>,
  ): IAutoMovieMotionHumanPrepared {
    return dress({ ...context, params: { ...context.params, item: "hat" } });
  }

  /**
   * Put held glasses onto the bridge of the nose.
   *
   * @param context The glasses, hand and manner.
   * @returns The glasses row of {@link dress}, including the custody transfer.
   * @throws {AutoMovieMotionHumanRefusal} As {@link dress}.
   */
  export function dressGlasses(
    context: IAutoMovieMotionHumanActionContext<IDressRow>,
  ): IAutoMovieMotionHumanPrepared {
    return dress({ ...context, params: { ...context.params, item: "glasses" } });
  }

  /** The zip rows and the free hand that works the slider. */
  export type IZip = Omit<IAutoMovieMotionHumanWardrobeSide, "kind" | "held"> & {
    kind: "closeZip" | "openZip";
  };

  /** A held rigid helmet and its authored phase lengths. */
  export interface IHelmet {
    /** The helmet with `hold`, `brace` and `wear` sites. */
    prop: string;

    /** Positive seconds from entry to clearing the crown. */
    lift: number;

    /** Positive seconds from clearing the crown to seating the rim. */
    lower: number;

    /** Seconds to hold the seated helmet before releasing it. */
    seat: number;

    /** Time after release before the next action, in seconds. */
    recover: number;
  }

  /**
   * Lift a held rigid helmet above the crown and lower it onto the head.
   *
   * Enter gripping a side wall. The other hand grasps the opposite wall
   * by `lifted`, and both steady the shell at `placed`. Custody transfers
   * to the head at `release`, the decisive cue. The cut opens at `relax`.
   *
   * @param context The performer, helmet and authored phase lengths.
   * @returns The prepared lift, descent and wear.
   * @throws {AutoMovieMotionHumanRefusal} For unordered phases, incompatible
   *   shell or entry grips, or an obstructed or unreachable path.
   */
  export function dressHelmet(
    context: IAutoMovieMotionHumanActionContext<IHelmet>,
  ): IAutoMovieMotionHumanPrepared {
    const { prop, lift, lower, seat, recover }: IHelmet = context.params;
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lift", length: lift, fixed: true, event: false },
        { name: "lifted", length: lower, fixed: true, event: false },
        { name: "placed", length: seat, fixed: true, event: false },
        { name: "release", length: recover, fixed: true, event: false },
      ],
      names: { end: "relax" },
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanReach.overHead(context, {
          phases,
          prop,
          wear: "wear",
          times: { lifted: "lifted", placed: "placed", release: "release" },
        }),
      ],
      family: "dress",
      decisive: "release",
      interrupts: RECOVERY_CUTS,
    });
  }

  /** A held neck loop and the dresser's phase lengths in seconds. */
  export interface IPlaceOverHead extends IAutoMovieMotionHumanPlaceOverHead {
    /** Positive seconds to bring the loop above the crown. */
    lift: number;

    /** Positive seconds to lower and seat the loop. */
    lower: number;

    /** Seconds to keep the loop seated before transferring custody. */
    seat: number;

    /** Seconds after the release before opening a cut. */
    recover: number;
  }

  /**
   * Place a held rigid neck loop over a stationary partner's head.
   *
   * Name a loop with a fixed `opening`, `wear`, `front`, `holdLeft` and
   * `holdRight`. The free hand joins above the crown at `lifted`. The loop
   * rests at `placed` and becomes worn at `release`, the decisive cue.
   *
   * @param context The held loop, its recipient and the phase lengths.
   * @returns The prepared overhead course, grips and partner wear.
   * @throws {AutoMovieMotionHumanRefusal} For an incompatible loop, entry grip,
   *   timing or an obstructed or unreachable passage.
   */
  export function placeOverHead(
    context: IAutoMovieMotionHumanActionContext<IPlaceOverHead>,
  ): IAutoMovieMotionHumanPrepared {
    const { prop, partner, side, lift, lower, seat, recover }: IPlaceOverHead = context.params;
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lift", length: lift, fixed: true, event: false },
        { name: "lifted", length: lower, fixed: true, event: false },
        { name: "placed", length: seat, fixed: true, event: false },
        { name: "release", length: recover, fixed: true, event: false },
      ],
      names: { end: "relax" },
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [AutoMovieMotionHumanReach.overHead(context, {
        type: "neckLoop",
        prop,
        partner,
        ...(side === undefined ? {} : { side }),
        phases,
        times: { lifted: "lifted", placed: "placed", release: "release" },
      })],
      family: "dress",
      decisive: "release",
      interrupts: RECOVERY_CUTS,
    });
  }

  /** One staged opening and its three phase lengths. */
  export interface IThread {
    /** The passage and its direction. */
    kind: "sleeveIn" | "sleeveOut" | "footwearOn" | "footwearOff";

    /** The garment's scene subject. */
    prop: string;

    /** The arm in the sleeve or the foot in the shoe. */
    side: AutoMovieHumanSide;

    /** Seconds from entry to the opening. */
    approach: number;

    /** Positive seconds from the opening to the clear position. */
    passage: number;

    /** Positive seconds after the passage for the hand or foot to return. */
    recover: number;
  }

  /**
   * Thread or clear one sleeve, or put on or take off one rigid shoe.
   *
   * Stage the sleeve at the collar and name its side. For a shoe, enter
   * seated with the other foot planted. The opposite hand holds the shoe
   * for donning and takes it by the heel counter for removal.
   *
   * The opening and completion cues keep the authored seconds. The sleeve
   * emits `sleeveOpening` and `sleeveClear`. Footwear emits
   * `footwearOpening` and either `footwearWorn` or `footwearClear` at
   * the transfer of custody. `relax` opens the cut after recovery.
   *
   * @param context The staged garment, working side and phase lengths.
   * @returns The prepared passage, decisive at its completion.
   * @throws {AutoMovieMotionHumanRefusal} For an unordered passage,
   *   incompatible garment, missing custody or support, or unreachable fit.
   * @see https://sites.cc.gatech.edu/gvu/people/faculty/greg.turk/paper_pages/2015_animating_human_dressing/index.html
   */
  export function thread(
    context: IAutoMovieMotionHumanActionContext<IThread>,
  ): IAutoMovieMotionHumanPrepared {
    const { kind, prop, side, approach, passage, recover }: IThread =
      context.params;
    const row: IThreadRow = THREAD_ROWS[kind];
    const sleeve: boolean = row.limb === "Arm";
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "crossing", length: passage, fixed: true, event: false },
        {
          name: "recovery",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "recover",
            recover,
            0,
            "s",
          ),
          fixed: true,
          event: false,
        },
      ],
      names: {
        crossing: row.openingEvent,
        recovery: row.clearEvent,
        end: "relax",
      },
    });
    const part: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanReach.thread(context, {
        phases,
        garment: prop,
        limb: `${side}${row.limb}`,
        opening: sleeve ? `${side}SleeveOpening` : "opening",
        direction: row.direction,
        times: { opening: "crossing", clear: "recovery" },
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family: "wardrobe",
      phases,
      base: sleeve
        ? AutoMovieMotionHumanBase.entered(context, { phases })
        : part,
      parts: sleeve ? [part] : [],
      decisive: row.clearEvent,
      interrupts: RECOVERY_CUTS,
    });
  }

  /**
   * Put a held hat on the crown or held glasses on the nose bridge.
   *
   * Acquire the prop by its hold before this action, with its `wear` socket
   * prepared for the destination. Leaving the hand unspecified uses the left
   * when it alone holds the prop and otherwise uses the right. The other palm
   * steadies the hat at the temple. For glasses, the other index tip steadies
   * the temple arm at the ear.
   *
   * A hat descends along the crown normal from at least its measured depth
   * below `wear`, with its roll free. Glasses approach the bridge square to
   * the face. The prop becomes worn and leaves the holding hand at the
   * decisive `stroke`. The steadying hand stays through `relax`.
   *
   * `strokeStart` and its alias `ready` precede `stroke` by a provisional
   * 0.4 s at normal tempo. The next 0.15 s ends at `relax`, when standing
   * and walking cuts open. Skill times the free transport and manner scales
   * the phases. The seed leaves the destinations and custody transfer fixed.
   *
   * @param context The occurrence with the held prop, item, hand and manner.
   * @returns The prepared action and the wear that starts at `stroke`.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` for a missing hold or
   *   wear site, or for hat mode on a prop with both `hold` and `brace`
   *   sidewalls. `reach` when either hand cannot fit its goal.
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC6851484/
   */
  export function dress(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDress.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const { item, prop, hand, manner } = context.params;
    const hat: boolean = item === "hat";
    const side: AutoMovieHumanSide =
      hand ??
      (context.entry.holds.left === prop && context.entry.holds.right !== prop
        ? "left"
        : "right");
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const otherSite: "Left" | "Right" = other === "left" ? "Left" : "Right";
    if (
      hat &&
      AutoMovieMotionHumanFrame.affords(context, {
        prop,
        sites: ["hold", "brace"],
        time: 0,
      })
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: prop,
        reason: "the sidewall grips require a two-hand overhead placement",
        fix: "stage a hat with one hold for this action",
      });
    const worn: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      site: hat ? "crown" : "noseBridge",
    };
    const steadied: IAutoMovieMotionFrameTarget = hat
      ? {
          type: "offset",
          of: { type: "site", site: `temple${otherSite}` },
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 1, z: 0, w: 0 },
          },
        }
      : { type: "site", site: `ear${otherSite}` };
    const reach: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: side === "left" ? "leftArm" : "rightArm",
      side,
      target: worn,
      effector: { type: "held", prop, site: "wear" },
    })(0).travel;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "strokeStart" | "ready" | "stroke" | "relax" | "end"
    > =
      AutoMovieMotionHumanPhases.sequence(context, {
        ...(manner === undefined ? {} : { manner }),
        phases: [
          {
            name: "approach",
            length: { type: "transport", reach },
            event: false,
          },
          {
            name: "strokeStart",
            length: AutoMovieMotionHumanPhases.pause("beat"),
          },
          { name: "stroke", length: AutoMovieMotionHumanPhases.pause("brief") },
          { name: "relax", length: { type: "transport", reach } },
        ],
        names: { strokeStart: "ready" },
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family: "dress",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "stand", window: "fromRelax", blend: "deliberate" },
          { target: "walk", window: "fromRelax", blend: "deliberate" },
        ],
      }),
      overlay: true,
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.place(context, {
          phases,
          prop,
          side,
          target: {
            type: "wear",
            on: worn,
            ...(hat
              ? {}
              : {
                  offset: {
                    position: { x: 0, y: 0, z: 0 },
                    rotation: { x: 1, y: 0, z: 0, w: 0 },
                  },
                }),
          },
          via: "wear",
          ...(hat
            ? {
                retreat: AutoMovieMotionHumanDefaults.number(context, {
                  key: "place.setback",
                }).value,
              }
            : {
                approach: { x: 0, y: 1, z: 0 },
                freedom: { type: "fixed" },
                retreat: 0,
              }),
          start: "start",
          time: "stroke",
          end: "end",
        }),
        AutoMovieMotionHumanReach.arm(context, {
          phases,
          side: other,
          shape: hat ? "flat" : "point",
          stages: [
            {
              type: "goal",
              goal: {
                effector: {
                  type: "hand",
                  side: other,
                  surface: hat ? "palm" : "indexTip",
                },
                target: steadied,
                align: "contact",
              },
              start: "strokeStart",
              end: "relax",
            },
          ],
          start: "start",
          back: "end",
        }),
      ],
      decisive: "stroke",
    });
  }

  /**
   * Move the zip on a staged garment to its open or closed stop.
   *
   * Stage the garment with an articulated `zip` slider whose positive
   * travel moves its visible pull toward the closed stop. Use a free hand.
   * Closing advances from the displayed entry state to the declared travel.
   * Opening returns to zero. The drive retains its endpoint after the action.
   *
   * Grip begins at `zipHeld`. The decisive `strokeEnd` ends the drive and
   * begins the return. `relax` marks the terminal cut. Skill times transport
   * from hand travel and remaining slider travel. The endpoint is fixed.
   *
   * @param context The occurrence with the staged garment, side and zip row.
   * @returns The prepared reach, grip, release and persistent slider drive.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `side` for an
   *   occupied hand or on `opening` for an incompatible zip. `reach` when
   *   the hand cannot fit the slider, and `parameter` for an invalid drive.
   * @throws {Error} When the occurrence cannot read the garment.
   */
  export function wardrobe(
    context: IAutoMovieMotionHumanActionContext<IZip>,
  ): IAutoMovieMotionHumanPrepared {
    const { kind, prop, side } = context.params;
    const held: string | undefined = context.entry.holds[side];
    if (held !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "side",
        value: side,
        reason: `the ${side} hand already holds ${held}`,
        fix: "free the hand that works the zip",
      });
    const reader: IAutoMovieMotionHumanPropReader = context.prop(prop);
    const slider: IAutoMovieAffordance | undefined =
      reader.prop.affordances?.find((site) => site.id === "zip");
    if (
      reader.prop.articulate === undefined ||
      slider?.kind !== "slider" ||
      slider.travel === undefined ||
      slider.travel <= 0 ||
      !slider.parts?.length
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "opening",
        value: "zip",
        reason: "the closure needs an articulated slider with positive travel and visible parts",
        fix: "declare the garment's zip slider and the pull it moves",
      });
    const current: number = reader.state?.(context.offset)?.zip ?? 0;
    const travel: number = (kind === "closeZip" ? slider.travel : 0) - current;
    const target: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: prop,
      site: "zip",
    };
    const reach: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: side === "left" ? "leftArm" : "rightArm",
      side,
      target,
      effector: { type: "hand", side, surface: "grip" },
    })(0).travel;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "zipHeld" | "strokeEnd" | "relax" | "end"
    > =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "approach",
            length: { type: "transport", reach },
            event: false,
          },
          {
            name: "zipHeld",
            length: { type: "transport", reach: Math.abs(travel) },
          },
          { name: "strokeEnd", length: { type: "transport", reach } },
        ],
        names: { end: "relax" },
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family: "wardrobe",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: "fromRelax" }],
      }),
      accepts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "sit", window: { start: "seated", end: 1 } },
          {
            target: "pickUp",
            window: { start: "lifted", end: 1 },
            keep: ["grip"],
          },
        ],
      }),
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanGrip.drive(context, {
          phases,
          target,
          effector: { type: "hand", side, surface: "grip" },
          mechanism: { type: "slide", travel },
          time: "zipHeld",
          holdEnd: "strokeEnd",
          end: "end",
        }),
      ],
      decisive: "strokeEnd",
    });
  }
}

interface IThreadRow {
  limb: "Arm" | "Leg";
  direction: "on" | "off";
  openingEvent: "sleeveOpening" | "footwearOpening";
  clearEvent: "sleeveClear" | "footwearWorn" | "footwearClear";
}

// Preserve the passage modes and cue names of 7c7029e77's wardrobe.
const THREAD_ROWS: Readonly<
  Record<AutoMovieMotionHumanWardrobe.IThread["kind"], IThreadRow>
> = {
  sleeveIn: {
    limb: "Arm",
    direction: "on",
    openingEvent: "sleeveOpening",
    clearEvent: "sleeveClear",
  },
  sleeveOut: {
    limb: "Arm",
    direction: "off",
    openingEvent: "sleeveOpening",
    clearEvent: "sleeveClear",
  },
  footwearOn: {
    limb: "Leg",
    direction: "on",
    openingEvent: "footwearOpening",
    clearEvent: "footwearWorn",
  },
  footwearOff: {
    limb: "Leg",
    direction: "off",
    openingEvent: "footwearOpening",
    clearEvent: "footwearClear",
  },
};

const RECOVERY_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "any", window: "fromRelax" }],
  });
