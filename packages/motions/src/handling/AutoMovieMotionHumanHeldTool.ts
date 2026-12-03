import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWrite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanTrace,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/** Action templates for writing and working a tool already in hand. */
export namespace AutoMovieMotionHumanHeldTool {
  /**
   * Write one stroke with a pen already held in its writing grip.
   *
   * Enter with the tip at `ready`, above the paper. The tip lands at
   * `strokeStart`, traces the XZ plane of the paper through the authored
   * vertices and lifts from the final vertex at `strokeEnd`. One trace joins
   * the approach, stroke and lift in the paper's frame. Each segment has its
   * own authored length in seconds. The tool keeps its entry turn relative
   * to the paper and the hand keeps the grip through the cut at `end`.
   *
   * The path stages the pen tip. Ink and pressure belong to the medium.
   * Skill and seed preserve the authored points and times.
   *
   * @param context The entered grip, writing surface and timed stroke.
   * @returns The prepared stroke, decisive at `strokeStart`.
   * @throws {AutoMovieMotionHumanRefusal} For an unheld pen, missing tip,
   *   nonpositive `ready.y`, `lifted.y`, `approach` or `lift`, nonadvancing
   *   segment times, coincident waypoints, a course on the pen itself, or a
   *   point beyond the holding arm's fit.
   * @see https://doi.org/10.1016/0167-9457(91)90003-G
   * @see https://github.com/mrdoob/three.js/blob/55ac1a2b1c21705e768cac2d0542f48d7e69bd32/src/extras/core/Curve.js#L153-L250 for the MIT-licensed distance clock underlying the trace command.
   * @mechanics delegated
   */
  export function write(
    context: IAutoMovieMotionHumanActionContext<IWrite>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      tool,
      tip,
      side,
      surface,
      ready,
      first,
      segments,
      lifted,
      approach,
      lift,
    } = context.params;
    AutoMovieMotionHumanRefusal.Bound.above("ready.y", ready.y, 0, "m");
    AutoMovieMotionHumanRefusal.Bound.above("lifted.y", lifted.y, 0, "m");
    const stroke: readonly IAutoMovieMotionHumanPhases.IPhase[] = segments.map(
      (
        { seconds }: IWriteSegment,
        i: number,
      ): IAutoMovieMotionHumanPhases.IPhase => ({
        name: i === 0 ? "strokeStart" : `strokeVertex${i}`,
        length: seconds,
        fixed: true,
        event: i === 0,
      }),
    );
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "approach",
            length: AutoMovieMotionHumanRefusal.Bound.above(
              "approach",
              approach,
              0,
              "s",
            ),
            fixed: true,
            event: false,
          },
          ...stroke,
          {
            name: "strokeEnd",
            length: AutoMovieMotionHumanRefusal.Bound.above(
              "lift",
              lift,
              0,
              "s",
            ),
            fixed: true,
          },
        ],
      });
    const ratio: (seconds: number) => number = phases.linear("start", "end");
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: tool,
          sides: [side],
          start: "start",
          end: "end",
        }),
        AutoMovieMotionHumanTrace.along(context, {
          phases,
          start: "start",
          end: "end",
          frame: surface,
          effector: { type: "held", prop: tool, site: tip },
          path: {
            type: "polyline",
            points: [
              ready,
              { ...first, y: 0 },
              ...segments.map(({ point }: IWriteSegment): IAutoMovieVector3 => ({
                ...point,
                y: 0,
              })),
              lifted,
            ],
          },
          ratios: [
            0,
            ...stroke.map(
              ({ name }: IAutoMovieMotionHumanPhases.IPhase): number =>
                ratio(phases.time(name)),
            ),
            ratio(phases.time("strokeEnd")),
            1,
          ],
        }),
      ],
      family: "write",
      decisive: "strokeStart",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "write", window: { start: 1, end: 1 }, keep: ["grip"] },
        ],
      }),
    });
  }

  /**
   * Squeeze, hold and return one joint of a held tool, such as a spring lever.
   *
   * Stage the digit pad on the moving site in the entry grip. The pad follows
   * the joint from `squeeze` to its full travel at `actuated`, holds through
   * `release` and follows it back to the entry value at `end`. An authored
   * position brings the tool within arm's reach by `squeeze` and holds it
   * there for the cycle. The placement can recruit the body and name when
   * it returns. The grip continues through the cut at `end`.
   * Skill and seed preserve the authored times and joint travel.
   *
   * @param context The held tool, working digit, timing and optional pose.
   * @returns The prepared tool cycle, decisive at `actuated`.
   * @throws {AutoMovieMotionHumanRefusal} For an unheld tool, a site riding
   *   no joint with declared travel, nonpositive squeeze or return times,
   *   a negative dwell, nonpositive `position.seconds`, or an infeasible
   *   digit or arm goal.
   * @mechanics delegated
   */
  export function workHeld(
    context: IAutoMovieMotionHumanActionContext<IWorkHeld>,
  ): IAutoMovieMotionHumanPrepared {
    const { tool, side, by, position, squeeze, dwell, release } =
      context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "squeeze" | "actuated" | "release" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: position === undefined
            ? 0
            : AutoMovieMotionHumanRefusal.Bound.above(
                "position.seconds",
                position.seconds,
                0,
                "s",
              ),
          fixed: true,
          event: false,
        },
        { name: "squeeze", length: squeeze, fixed: true },
        { name: "actuated", length: dwell, fixed: true },
        { name: "release", length: release, fixed: true },
      ],
    });
    const custody: IAutoMovieMotionHumanPreparedPart =
      position === undefined
        ? AutoMovieMotionHumanCustody.carry(context, {
            phases,
            prop: tool,
            sides: [side],
            start: "start",
            end: "end",
          })
        : AutoMovieMotionHumanCustody.move(context, {
            phases,
            prop: tool,
            lead: side,
            frame: position.frame,
            path: [{ time: "squeeze", pose: position.pose }],
            ...(position.recourse === undefined ? {} : { recourse: position.recourse }),
            ...(position.upright === undefined ? {} : { upright: position.upright }),
          });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        custody,
        AutoMovieMotionHumanHand.driveHeld(context, {
          phases,
          prop: tool,
          side,
          by,
          start: "squeeze",
          time: "actuated",
          holdEnd: "release",
          end: "end",
        }),
      ],
      family: "workHeld",
      decisive: "actuated",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "workHeld",
            window: { start: 1, end: 1 },
            keep: ["grip"],
          },
        ],
      }),
    });
  }

  /** One timed pen stroke on the XZ plane of a paper site. */
  export interface IWrite {
    /** The pen held at entry by `side` alone. */
    tool: string;
    /** The pen's material tip site. */
    tip: string;
    /** The hand holding the pen. */
    side: AutoMovieHumanSide;
    /** The paper's site, with +Y pointing out of the paper. */
    surface: Required<IAutoMovieMotionFrameTargetSite>;
    /** The entry tip point in the site's frame, with positive Y. */
    ready: IAutoMovieVector3;
    /** The first mark in the site's XZ plane, metres. */
    first: IAutoMovieMotionHumanWrite.IVertex;
    /** The segments of the mark in drawing order. */
    segments: readonly [IWriteSegment, ...IWriteSegment[]];
    /** The last tip point in the site's frame, with positive Y. */
    lifted: IAutoMovieVector3;
    /** Seconds from entry to the first mark, positive. */
    approach: number;
    /** Seconds from the last mark to `lifted`, positive. */
    lift: number;
  }

  /** One pen-down segment with its time from the previous vertex. */
  export interface IWriteSegment {
    /** The segment's last point in the site's XZ plane, metres. */
    point: IAutoMovieMotionHumanWrite.IVertex;
    /** The segment's duration, positive seconds. */
    seconds: number;
  }

  /** A held tool's return cycle, with an optional pose before actuation. */
  export interface IWorkHeld {
    /** The tool held at entry. */
    tool: string;
    /** The hand holding and operating the tool. */
    side: AutoMovieHumanSide;
    /** The digit and its contact site on the driven hinge or slider. */
    by: IAutoMovieMotionHumanHeldWork.IDigit;
    /** An approach to the working pose. Omit to operate in the entry pose. */
    position?: IWorkPosition;
    /** Seconds from the entry travel to full travel, positive. */
    squeeze: number;
    /** Seconds at full travel, zero or greater. */
    dwell: number;
    /** Seconds to return to the entry travel, positive. */
    release: number;
  }

  /** The held tool's pose during actuation. */
  export interface IWorkPosition {
    /** A frame independent of the operating hand and tool. */
    frame: IAutoMovieMotionFrameTarget;
    /** The tool's reachable pose in that frame. */
    pose: IAutoMovieRigidTransform;
    /** Seconds to place the tool at the working pose, positive. */
    seconds: number;
    /** Body recourse in order. An empty list admits only arm reach. */
    recourse?: readonly IAutoMovieMotionHumanDefault.Recourse[];
    /** When recruited body joints return to entry. Defaults to `squeeze`. */
    upright?: "squeeze" | "actuated" | "release" | "end";
  }
}
