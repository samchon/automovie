import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip as Grip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach as Reach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide as Side } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { supportedPlay } from "../play/supportedPlay";
import { sided } from "../social-act/sided";

/**
 * Walk between two crutches, which go ahead together or in turn with the feet.
 *
 * @todo Waits for a support that two props in the hands bear at once while one foot swings
 *   and the other never lands, with a posture of its own at each key and a balance that is
 *   let go between two of them. The compiler refuses each of these today. Then both swings
 *   play as they are declared here.
 */
export function crutchWalk(
  props: crutchWalk.IProps,
): IAutoMovieMotionHumanPlay {
  const { mode, crutches, injured, stations, style, seconds, manner } = props;
  const swings: boolean = mode !== "fourPoint";
  const healthy: AutoMovieHumanSide = Side.other(injured);

  const tip = (side: AutoMovieHumanSide): crutchWalk.IBearer => {
    const prop: string = crutches[side];
    return {
      effector: { type: "held", prop, site: "tip" }, lift: style.tipLift,
      entered: { type: "site", entity: prop, site: "tip" },
      // The foot lands ahead of tips that stop short of the place it swings to.
      ...(mode === "swingThrough" ? { short: style.past } : {}),
      // Both tips carry the whole body while the foot swings, and a part of it otherwise.
      load: swings ? { share: 1 / 2, during: "foot" } : { share: style.partial },
    };
  };
  const foot = (side: AutoMovieHumanSide): crutchWalk.IBearer => ({
    effector: { type: "foot", side },
    lift: style.footLift,
    entered: { type: "site", site: sided("sole", side) },
  });
  const movers: readonly crutchWalk.IMover[] = swings
    ? [{ name: "tips", bearers: [tip("left"), tip("right")] }, { name: "foot", bearers: [foot(healthy)] }]
    : [injured, healthy].flatMap((side): crutchWalk.IMover[] => [
        // Each crutch goes ahead of the foot on the other side.
        { name: `${Side.other(side)}Tip`, bearers: [tip(Side.other(side))] },
        { name: `${side}Foot`, bearers: [foot(side)] },
      ]);

  const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
    { name: "reach", length: seconds.reach, fixed: true, event: false },
    { name: "held", length: seconds.shift, fixed: true },
  ];
  for (const [index] of stations.entries())
    for (const mover of movers) {
      const k: number = index + 1;
      const last: boolean = k === stations.length && mover === movers.at(-1);
      const length: number = mover.bearers[0]!.effector.type === "held"
        ? seconds.tip
        : seconds.foot;
      phases.push(
        ...(mover.name === "foot"
          ? [`footUp${k}`, `footPass${k}`].map((name) => ({ name, length: { type: "part" as const, of: length, share: 1 / 2 }, fixed: true }))
          : [{ name: `${mover.name}Up${k}`, length, fixed: true }]),
        { name: `${mover.name}Down${k}`, length: last ? seconds.settle : seconds.shift, fixed: true },
      );
    }

  const contacts: Contact[] = movers.flatMap(({ name, bearers }) => bearers.flatMap((
    { effector, lift, entered, short, load },
  ): Contact[] => [
    { effector, end: `${name}Up1` },
    ...stations.map((station, index): Contact => {
      const k: number = index + 1;
      return {
        effector, lift, start: `${name}Down${k}`,
        ...(k === stations.length ? {} : { end: `${name}Up${k + 1}` }),
        // It stands to the walker there as it stands to the walker now.
        target: {
          type: "kept", of: entered, from: { type: "root" },
          to: short === undefined ? station : { type: "proportional", of: station, axes: "of", z: { shares: { thigh: -short } } },
        },
        ...(load === undefined ? {} : {
          load: { share: load.share, ...(load.during === undefined ? {} : { start: `${load.during}Up${k}`, end: `${load.during}Down${k}` }) },
        }),
      };
    }),
  ]));
  if (swings)
    contacts.push({ effector: { type: "foot", side: injured }, end: "held" });

  const carried = (press: number): IAutoMovieMotionHumanExerciseKey.IShape => ({
    trunk: { pitch: style.lean },
    both: { shrug: -press },
  });
  const keys: IAutoMovieMotionHumanBase.ISupportKey<string>[] = [
    { time: "tipsUp1", posture: carried(0) },
    ...stations.flatMap((_, index) => [
      { time: `tipsDown${index + 1}`, posture: carried(0) },
      // The body swings between the crutches over no more than the line of their two tips.
      { time: `footPass${index + 1}`, posture: carried(style.press), balance: "free" as const },
      { time: `footDown${index + 1}`, posture: carried(0) },
    ]),
  ];
  // The spared foot hangs so far above the floor under its own hip, whichever way the leg folds for it.
  const spared = Reach.leg<string>({
    side: injured,
    stages: [
      {
        type: "goal",
        start: "tipsUp1",
        end: "end",
        goal: {
          effector: { type: "foot", side: injured },
          align: "frame",
          track: "live",
          target: {
            type: "proportional",
            of: { type: "link", link: `${injured}UpperLeg` },
            axes: "heading",
            y: { shares: { hipHeight: style.spared.up - 1 } },
            z: { shares: { thigh: style.spared.ahead } },
          },
        },
      },
    ],
  });

  return supportedPlay({
    name: "crutchAndWalkerNuances", phases, decisive: swings ? "tipsDown1" : `${Side.other(injured)}TipDown1`,
    ...(manner === undefined ? {} : { manner }),
    base: Base.support<string>({ contacts, ...(swings ? { keys } : {}), ends: "standing" }),
    work: [
      ...(["left", "right"] as const).map((side) => Grip.on<string>({
        side, target: { type: "site", entity: crutches[side], site: "grip" }, time: "held",
      })),
      ...(swings ? [spared] : []),
    ],
  });
}

/** Companion types of {@link crutchWalk}. */
export namespace crutchWalk {
  /** The sizes of a walk between two crutches. */
  export interface IStyle {
    /** Metres a tip clears the floor on its way. @exclusiveMinimum 0 */
    readonly tipLift: number;

    /** Metres a stepping foot clears the floor. @exclusiveMinimum 0 */
    readonly footLift: number;

    /** Thigh lengths by which the tips stop short of the place that the foot swings through to. */
    readonly past: number;

    /** Degrees the body leans forward onto the crutches. */
    readonly lean: number;

    /** Degrees the shoulder girdle is pressed down as the arms carry the body. */
    readonly press: number;

    /** Where the spared sole is carried in a swing. */
    readonly spared: {
      /** Hip heights above the floor on which the other leg would stand straight. @exclusiveMinimum 0 */
      readonly up: number;

      /** Thigh lengths ahead of its own hip, behind it below 0. */
      readonly ahead: number;
    };

    /** The share of the weight on each crutch that stands while the feet walk. */
    readonly partial: number;
  }

  export interface IProps extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "swingTo" | "swingThrough" | "fourPoint";
    readonly crutches: Readonly<Record<AutoMovieHumanSide, string>>;
    readonly injured: AutoMovieHumanSide;
    readonly stations: readonly IAutoMovieMotionFrameTarget[];
    readonly style: IStyle;
    readonly seconds: {
      readonly reach: number;
      readonly tip: number;
      readonly foot: number;
      readonly shift: number;
      readonly settle: number;
    };
  }

  /** What bears on the floor and goes from station to station. */
  export interface IBearer {
    readonly effector: Contact["effector"];
    readonly lift: number;

    /** The bearing point as the play is entered. */
    readonly entered: IAutoMovieMotionFrameTarget;

    /** Thigh lengths it stops short of a station; it goes up to the station when absent. */
    readonly short?: number;

    /**
     * The share of the weight on it while it stands at a station, or while the mover named by
     * `during` is in the air there; what the balance gives it when absent.
     */
    readonly load?: { readonly share: number; readonly during?: string };
  }

  /** What leaves the floor together and comes down together. */
  export interface IMover {
    /** The stem of the published instants. */
    readonly name: string;
    readonly bearers: readonly IBearer[];
  }
}

type Contact = IAutoMovieMotionHumanBase.ISupportContact<string>;
