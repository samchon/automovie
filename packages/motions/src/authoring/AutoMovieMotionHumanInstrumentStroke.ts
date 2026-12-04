import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law";
import { AutoMovieMotionHumanObject } from "../perform";
import { AutoMovieMotionHumanEntry } from "./AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";

/** Prepares geometry and clocks for metered, bowed and struck instrument strokes. */
export namespace AutoMovieMotionHumanInstrumentStroke {
  /** One beat's tip position in shares of the figure's half size. */
  export interface IIctus {
    /** Offset toward the performer's midline. */
    inward: number;

    /** Offset up from the figure's centre. */
    up: number;
  }

  /** A bar's ordered ictuses and the clock on which they repeat. */
  export interface IBeatFigure {
    /** Subject of a baton with a `tip` site held in one hand at entry. */
    baton: string;

    /** The ictus positions for one bar, in beat order. */
    ictuses: readonly [IIctus, IIctus, ...IIctus[]];

    /** The holding hand, inferred from custody when absent. */
    hand?: AutoMovieHumanSide;

    /** Positive whole number of bars. Defaults to two. */
    bars?: number;

    /** Beats per minute when unlocked. Defaults to 120. */
    bpm?: number;

    /** Optional cue track in place of tempo. Defaults to regularized mode. */
    lock?: IAutoMovieMotionHumanDance.IParams["lock"];
  }

  /** A phase clock and the corresponding tip course in the root frame. */
  export interface IBeatFigurePlan {
    /** Fixed action clock naming each beat, the first and the last. */
    phases: IAutoMovieMotionHumanPhases<string>;

    /** The single hand found holding the baton. */
    side: AutoMovieHumanSide;

    /** The baton tip's root-local positions in metres. */
    path: IAutoMovieMotionHumanTracePolyline;

    /** Each point's share of the full action clock. */
    ratios: readonly number[];
  }

  /**
   * Lay out a baton tip's metered figure in the performer's frontal plane.
   *
   * Each ictus lies on `beat.1` onward. `strokeStart` and `strokeEnd`
   * name the first and last ictuses. The path starts and ends at the
   * entry tip. At fixed tempo the preparation and recovery each last
   * one beat. A cue track must leave a positive opening, and its last
   * interval times recovery. Figure size and rebound are provisional.
   *
   * @throws {AutoMovieMotionHumanRefusal} For a missing or shared grip, a
   *   missing tip, invalid bars or beats, or a nonpositive opening.
   * @see https://github.com/cuthbertLab/music21/blob/40e95ae567fe8b8e35317447dc74d5cdbb2fb83d/music21/tempo.py#L791-L810 for quarter-note timing.
   */
  export function beatFigure(
    context: IAutoMovieMotionHumanActionContext,
    { baton, ictuses, hand, bars = 2, bpm = 120, lock }: IBeatFigure,
  ): IBeatFigurePlan {
    const side: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
      prop: baton,
      axis: "baton",
      ...(hand === undefined ? {} : { side: hand }),
    });
    AutoMovieMotionHumanRefusal.Bound.within(
      "baton holders",
      AutoMovieMotionHumanEntry.holding(context, baton).length,
      1,
      1,
      "hands",
    );
    AutoMovieMotionHumanRefusal.unwrap(
      AutoMovieMotionHumanObject.check(context, { prop: baton, sites: ["tip"] }),
      "baton",
    );
    const meter: number = ictuses.length;
    const count: number =
      AutoMovieMotionHumanRefusal.Bound.integer("bars", bars) * meter;
    const { beats, spans }: IAutoMovieMotionHumanPhasesBeats =
      AutoMovieMotionHumanPhases.beats(context, {
        source:
          lock === undefined
            ? { type: "tempo", bpm, offset: 60 / bpm }
            : {
                type: "cues",
                entity: lock.of,
                mode: lock.mode ?? "regularized",
                ...(lock.event === undefined ? {} : { event: lock.event }),
              },
        count,
        meter,
      });
    const first: number = AutoMovieMotionHumanRefusal.Bound.above(
      "first beat",
      beats[0]!,
      0,
      "s",
    );
    const period: number = spans.at(-1)!;
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "prepare", length: first, event: false, fixed: true },
          ...beats.map(
            (_: number, i: number): IAutoMovieMotionHumanPhases.IPhase => ({
              name: `beat.${i + 1}`,
              length: spans[i] ?? period,
              fixed: true,
            }),
          ),
        ],
        names: {
          "beat.1": "strokeStart",
          [`beat.${beats.length}`]: "strokeEnd",
        },
      });
    const frame: IAutoMovieMotionFrameTargetRoot = { type: "root" };
    const tip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareRelative(
      context,
      { target: { type: "site", entity: baton, site: "tip" }, in: frame },
    )(0).position;
    const { shoulderHalfWidth, shoulderHeight, forearm, upperArm } =
      context.body.measure;
    const inward: number = side === "right" ? 1 : -1;
    const center: IAutoMovieVector3 = {
      x: (-inward * shoulderHalfWidth) / 2,
      y: shoulderHeight - 0.1,
      z: forearm + 0.6 * upperArm,
    };
    const positions: readonly IAutoMovieVector3[] = ictuses.map(
      (key: IIctus): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(center, {
          x: inward * key.inward * FIGURE_HALF,
          y: key.up * FIGURE_HALF,
          z: 0,
        }),
    );
    const points: IAutoMovieVector3[] = [
      tip,
      AutoMovieEngineVector3.add(center, { x: 0, y: FIGURE_HALF, z: 0 }),
    ];
    const ratios: number[] = [0, first / 4 / phases.end];
    for (const [i, time] of beats.entries()) {
      const position: IAutoMovieVector3 = positions[i % meter]!;
      points.push(position);
      ratios.push(time / phases.end);
      const next: number | undefined = beats[i + 1];
      if (next === undefined) continue;
      points.push(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.prepareLerp(
            position,
            positions[(i + 1) % meter]!,
          )(0.5),
          REBOUND,
        ),
      );
      ratios.push(AutoMovieEngineMath.midpoint(time, next) / phases.end);
    }
    points.push(tip);
    ratios.push(1);
    return { phases, side, path: { type: "polyline", points }, ratios };
  }

  /** A stroke in the string's frame with the length of bow hair measured at entry. */
  export interface IBowHair {
    /** Subject of the entered bow, with `hairFrog` and `hairTip` sites. */
    bow: string;

    /** A bar site whose +X follows the string and +Y faces out. */
    string: IAutoMovieMotionFrameTargetSite & { entity: string };

    /** Local X rotation in degrees, turning the hair's +Z across the string. */
    tilt: number;

    /** Sounding point as a signed share of string length from its centre. */
    sounding: number;

    /** Opening and closing shares of hair length measured from the frog. */
    travel: readonly [from: number, to: number];

    /** Approach and lift clearance along the string's +Y in metres. */
    clearance: number;
  }

  /** Frames and path for approaching and drawing the hair over the string. */
  export interface IBowHairPlan {
    /** Opening frame clear of the string. */
    ready: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite>;

    /** Opening sounding frame. */
    contact: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite>;

    /** Entry-to-ready travel, metres. */
    approach: number;

    /** The frog's start, finish and lift positions in the string's frame. */
    path: IAutoMovieMotionHumanTracePolyline;
  }

  /**
   * Place a straight bow stroke so the hair crosses one sounding point.
   *
   * The frog frame's +Z must point toward the tip. Both contact keys place
   * the corresponding share of hair at the same point on the string. The
   * prepared path slides between those keys before lifting clear along +Y.
   * Compose the returned geometry with a reach and `Trace.along`.
   *
   * @throws {AutoMovieMotionHumanRefusal} For missing sites or nonpositive
   *   lengths, a share outside its material span, or unusable travel or clearance.
   * @see https://doi.org/10.3813/AAA.918314
   */
  export function bowHair(
    context: IAutoMovieMotionHumanActionContext,
    { bow, string, tilt, sounding, travel, clearance }: IBowHair,
  ): IBowHairPlan {
    AutoMovieMotionHumanRefusal.unwrap(
      AutoMovieMotionHumanObject.check(context, {
        prop: bow,
        sites: ["hairFrog", "hairTip"],
      }),
      "bow",
    );
    const bar: IAutoMovieAffordance = AutoMovieMotionHumanObject.site(context, {
      prop: string.entity,
      site: string.site,
      kinds: ["bar"],
      axis: "string",
    });
    const length: number = AutoMovieMotionHumanRefusal.Bound.above(
      "string.length",
      bar.length ?? 0,
      0,
      "m",
    );
    const frog: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", entity: bow, site: "hairFrog" },
    })(0).position;
    const tip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", entity: bow, site: "hairTip" },
    })(0).position;
    const hair: number = AutoMovieMotionHumanRefusal.Bound.above(
      "bow.hairLength",
      AutoMovieEngineVector3.distance(frog, tip),
      0,
      "m",
    );
    const at: number = AutoMovieMotionHumanRefusal.Bound.within(
      "sounding",
      sounding,
      -0.5,
      0.5,
      "",
    );
    const from: number = AutoMovieMotionHumanRefusal.Bound.within(
      "travel.from",
      travel[0],
      0,
      1,
      "",
    );
    const to: number = AutoMovieMotionHumanRefusal.Bound.within(
      "travel.to",
      travel[1],
      0,
      1,
      "",
    );
    AutoMovieMotionHumanRefusal.Bound.above(
      "travel",
      Math.abs(to - from),
      0,
      "",
    );
    const lift: IAutoMovieVector3 = {
      x: 0,
      y: AutoMovieMotionHumanRefusal.Bound.above("clearance", clearance, 0, "m"),
      z: 0,
    };
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
      { x: 1, y: 0, z: 0 },
    )(tilt);
    const hairAxis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      turn,
      { x: 0, y: 0, z: 1 },
    );
    const point: IAutoMovieVector3 = { x: at * length, y: 0, z: 0 };
    const opening: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      point,
      hairAxis,
      -from * hair,
    );
    const finish: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      point,
      hairAxis,
      -to * hair,
    );
    const ready: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite> =
      {
        type: "offset",
        of: string,
        transform: {
          position: AutoMovieEngineVector3.add(opening, lift),
          rotation: turn,
        },
      };
    const raised: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: ready,
    })(0).position;
    return {
      ready,
      contact: {
        type: "offset",
        of: string,
        transform: { position: opening, rotation: turn },
      },
      approach: AutoMovieEngineVector3.distance(frog, raised),
      path: {
        type: "polyline",
        points: [opening, finish, AutoMovieEngineVector3.add(finish, lift)],
      },
    };
  }

  /** A stick with an entered grip and a fixed surface to strike. */
  export interface IStickStroke {
    /** The holding hand. */
    hand: AutoMovieHumanSide;

    /** Subject of a held stick with `grip` and `face` sites. */
    stick: string;

    /** Subject of the fixed struck prop. */
    prop: string;

    /** The struck prop's upward-facing surface site. */
    site: string;

    /** The struck prop's input name in refusals. */
    axis: string;

    /** Draw for the raised face's height above the surface, in metres. */
    height: IAutoMovieMotionHumanVariation.IRange;
  }

  /** One raised, contact, rebound and return stroke. */
  export interface IStickStrokePlan {
    /** The stroke's action clock, including the height draw's provenance. */
    phases: IAutoMovieMotionHumanPhases<
      "start" | "raise" | "ready" | "contact1" | "recover" | "end"
    >;

    /** The prepared holding-arm track. Compose it with custody. */
    arm: IAutoMovieMotionHumanPreparedPart;
  }

  /**
   * Prepare a stick to meet a level surface and return to its entry pose.
   *
   * The stick's face reaches the raised frame at `ready`, meets the surface
   * with a material touch at `contact1`, and revisits the raised frame at
   * `recover`. Each paired leg uses the same measured travel for its phase
   * length.
   *
   * @throws {AutoMovieMotionHumanRefusal} For a missing grip or site, a
   *   portable or nonlevel surface, nonpositive height, or an infeasible arm key.
   * @see https://ae.vicfirth.com/wp-content/uploads/FA-Drumset-Lessons-1-2.pdf
   */
  export function stickStroke(
    context: IAutoMovieMotionHumanActionContext,
    { hand, stick, prop, site, axis, height: range }: IStickStroke,
  ): IStickStrokePlan {
    AutoMovieMotionHumanEntry.held(context, {
      prop: stick,
      side: hand,
      axis: "stick",
    });
    AutoMovieMotionHumanRefusal.unwrap(
      AutoMovieMotionHumanObject.check(context, {
        prop: stick,
        sites: ["grip", "face"],
      }),
      "stick",
    );
    AutoMovieMotionHumanRefusal.unwrap(
      AutoMovieMotionHumanObject.check(context, { prop, kind: "fixture" }),
      axis,
    );
    AutoMovieMotionHumanObject.site(context, {
      prop,
      site,
      axis,
      kinds: ["surface"],
    });
    const surface: IAutoMovieMotionFrameTargetWorld = {
      type: "world",
      transform: AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "site", entity: prop, site },
      })(0),
    };
    if (!AutoMovieMotionHumanFrame.prepareLevel(context, { target: surface })(0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis,
        value: prop,
        reason: `the ${site} must face up at the start of the stroke`,
        fix: `stage the ${axis} with its ${site} level`,
      });
    const height: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range });
    const clearance: number = AutoMovieMotionHumanRefusal.Bound.above(
      "height",
      height.value,
      0,
      "m",
    );
    const raised: IAutoMovieMotionFrameTargetOffset = {
      type: "offset",
      of: surface,
      transform: {
        position: { x: 0, y: clearance, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    };
    const face: IAutoMovieMotionHumanEffectorHeld = {
      type: "held",
      prop: stick,
      site: "face",
    };
    const travel: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: hand === "left" ? "leftArm" : "rightArm",
      side: hand,
      target: raised,
      effector: face,
    })(0).travel;
    const phases: IStickStrokePlan["phases"] =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "raise",
            length: { type: "transport", reach: travel },
            event: false,
          },
          { name: "ready", length: { type: "transport", reach: clearance } },
          { name: "contact1", length: { type: "transport", reach: clearance } },
          { name: "recover", length: { type: "transport", reach: travel } },
        ],
      });
    return {
      phases: { ...phases, uses: [height.use, ...(phases.uses ?? [])] },
      arm: AutoMovieMotionHumanReach.arm(context, {
        phases,
        side: hand,
        stages: [
          {
            type: "goal",
            start: "ready",
            goal: { effector: face, target: raised, align: "contact" },
          },
          {
            type: "goal",
            start: "contact1",
            touch: true,
            goal: { effector: face, target: surface, align: "contact" },
          },
          {
            type: "goal",
            start: "recover",
            goal: { effector: face, target: raised, align: "contact" },
          },
        ],
        back: "end",
      }),
    };
  }
}

/** Provisional half height and width of the conductor's figure, metres. */
const FIGURE_HALF: number = 0.18;

/** Provisional tip rebound above a chord between ictuses, metres. */
const REBOUND: IAutoMovieVector3 = { x: 0, y: 0.6 * FIGURE_HALF, z: 0 };
