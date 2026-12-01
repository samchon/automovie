import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFrame } from "../../posture/internal/HumanFrame";
import { AutoMovieMotionHumanLeg } from "./AutoMovieMotionHumanLeg";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";

/*
 * The fighting stance (`AutoMovieMotionHumanGuard.take`), measured on the
 * body (IBA coaching manual pp. 34 to 39 and the kickboxing and Muay Thai
 * guides):
 *
 * - the stance's length along its line 1.2 shoulder widths (guides 1.0 to
 *   1.3), each foot on its own hip's track;
 * - the body turned 30 degrees from the line, lead shoulder forward, the lead
 *   toe 15 degrees toward that turn and the rear toe 45 degrees out;
 * - the root sunk until both knees flex 32 degrees (the 25 to 45 degree band);
 * - the chin tucked 12 degrees and the head turned back by half the body's
 *   turn from the line, so the eyes stay on the line ("tuck your chin down and
 *   look forward", IABA, A Beginner's Guide);
 * - held, the root bounces a third of its sink twice a second (provisional
 *   readings of coaching footage; missing: a measured bounce height and rate).
 *
 * The feet step in turn, the rear first so the lead foot stays a support (a
 * foot the entry leaves in the air first), each lifted by the clearance; a
 * foot already within 1 cm of its place stays planted.
 */
export namespace motionHumanStance {
  /*
   * The stance's length along its line, in shoulder widths.
   */
  export const LENGTH: number = 1.2;

  /*
   * The body's turn from the line, the lead toe's and the rear toe's turns,
   * the knees' flexion and the chin's tuck, degrees.
   */
  export const TURN: number = 30;
  export const LEAD_TOE: number = 15;
  export const REAR_TOE: number = 45;
  export const KNEE: number = 32;
  export const TUCK: number = 12;

  /*
   * The bounce: its height as a share of the sink, and its rate, per second.
   */
  export const BOUNCE: number = 1 / 3;
  export const RATE: number = 2;

  /*
   * How near its place a foot may stand and stay planted, metres.
   */
  export const STAY: number = 0.01;

  /*
   * What a stance is taken from and to.
   */
  export interface IProps {
    /*
     * The leading side.
     */
    lead: AutoMovieHumanSide;

    /*
     * The line's heading, degrees about +Y.
     */
    line: number;

    /*
     * The stance's middle on the floor, world metres.
     */
    centre: IAutoMovieVector3;

    /*
     * Seconds since the action's start: the stance forms over `[from, to]`
     * and is held, bouncing when asked, to `until`.
     */
    from: number;
    to: number;
    until: number;
    bounce: boolean;

    /*
     * The ankles' greatest rise while stepping, metres.
     */
    clearance: number;
  }

  /*
   * The stance's writers: each moving leg's primitive, the root's carry and
   * the neck's tuck as modifiers, and the feet's plants.
   */
  export interface IResult {
    primitives: IAutoMovieMotionHumanPrimitive[];
    modifiers: IAutoMovieMotionHumanModifier[];
    contacts: IAutoMovieMotionHumanContactWindow[];
  }

  /*
   * Takes and holds the stance.
   * Parameter context: The occurrence's context, whose entry stands the feet.
   * Parameter props: The stance and its window.
   * Returns: The writers.
   */
  export function take(
    context: IAutoMovieMotionHumanActionContext,
    props: IProps,
  ): IResult {
    const body: IAutoMovieMotionHumanBody = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const to: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> = feet(
      body,
      props.lead,
      props.line,
      props.centre,
    );
    const heading: number = props.line + (props.lead === "left" ? -TURN : TURN);
    const rootY: number = sink(body, props.centre, heading, {
      left: to.left.ankle,
      right: to.right.ankle,
    });
    const rear: AutoMovieHumanSide = props.lead === "left" ? "right" : "left";
    const airborne: AutoMovieHumanSide | undefined = (["left", "right"] as const).find(
      (side: AutoMovieHumanSide): boolean => !context.entry.feet[side].planted,
    );
    const first: AutoMovieHumanSide = airborne ?? rear;
    const middle: number = (props.from + props.to) / 2;
    const windows: Record<AutoMovieHumanSide, readonly [number, number]> =
      first === "left"
        ? { left: [props.from, middle], right: [middle, props.to] }
        : { left: [middle, props.to], right: [props.from, middle] };
    const moving: Record<AutoMovieHumanSide, boolean> = {
      left: !context.entry.feet.left.planted ||
        AutoMovieEngineVector3.distance(context.entry.feet.left.ankle, to.left.ankle) > STAY,
      right: !context.entry.feet.right.planted ||
        AutoMovieEngineVector3.distance(context.entry.feet.right.ankle, to.right.ankle) > STAY,
    };
    const primitives: IAutoMovieMotionHumanPrimitive[] = (["left", "right"] as const)
      .filter((side: AutoMovieHumanSide): boolean => moving[side])
      .map((side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive => {
        const window: readonly [number, number] = windows[side];
        const arc: (progress: number) => IAutoMovieMotionHumanFoot.IPlacement =
          AutoMovieMotionHumanLeg.prepareArc(context.entry.feet[side], to[side], props.clearance);
        const primitive: IAutoMovieMotionHumanPrimitive = AutoMovieMotionHumanLeg.place({
          body,
          side,
          from: props.from,
          to: props.until,
          placement: (_: IAutoMovieMotionHumanPosture, seconds: number): IAutoMovieMotionHumanFoot.IPlacement =>
            arc(progress(window, seconds)),
          planted: (seconds: number): boolean => seconds <= window[0] || seconds >= window[1],
        });
        return { ...primitive, reads: ["root", `${side}Leg`] };
      });
    const ground = { kind: "ground" } as const;
    const duration: number = props.until;
    const contacts: IAutoMovieMotionHumanContactWindow[] = (["left", "right"] as const)
      .filter((side: AutoMovieHumanSide): boolean => moving[side])
      .flatMap((side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] => [
        ...(side === airborne || windows[side][0] <= 0
          ? []
          : [{ part: `${side}Foot` as const, kind: "plant" as const, from: 0, to: windows[side][0] / duration, support: ground }]),
        { part: `${side}Foot`, kind: "plant", from: windows[side][1] / duration, to: 1, support: ground },
      ]);
    // The root over the stance's middle, sunk and turned as the stance forms,
    // then bouncing; the neck tucked and the head turned back to the line.
    const turn: number = AutoMovieEngineMath.wrapDegrees(heading - entry.yaw);
    const facing: number = Math.max(-60, Math.min(60, 0.5 * AutoMovieEngineMath.wrapDegrees(heading - props.line)));
    const sunk: number = Math.abs(Math.min(0, rootY - entry.root.y));
    const root: IAutoMovieMotionHumanModifier = {
      name: "stance.root",
      stage: "warp",
      channels: ["root", "head"],
      influence: { from: props.from, to: props.until, rise: 0, fall: 0, peak: 1 },
      write: (write: IAutoMovieMotionHumanModifier.IWrite): IAutoMovieMotionHumanPosture => {
        const s: number = progress([props.from, props.to], write.seconds);
        const bounce: number =
          props.bounce && write.seconds > props.to
            ? BOUNCE * sunk * 0.5 * (1 - Math.cos(2 * Math.PI * RATE * (write.seconds - props.to)))
            : 0;
        const neck: readonly [number, number, number] = write.posture.joints.neck ?? [0, 0, 0];
        const head: readonly [number, number, number] = write.posture.joints.head ?? [0, 0, 0];
        return {
          ...write.posture,
          root: {
            x: write.posture.root.x + (props.centre.x - entry.root.x) * s,
            y: write.posture.root.y + (rootY - entry.root.y) * s - bounce,
            z: write.posture.root.z + (props.centre.z - entry.root.z) * s,
          },
          yaw: write.posture.yaw + turn * s,
          joints: {
            ...write.posture.joints,
            neck: [neck[0] + (TUCK - neck[0]) * s, neck[1], neck[2] + facing * s],
            head: [head[0], head[1], head[2] + facing * s],
          },
        };
      },
    };
    return { primitives, modifiers: [root], contacts };
  }

  /*
   * The stance's feet about its middle on the floor: each on its hip's track,
   * the lead half the stance's length ahead along the line and the rear half
   * behind, the lead toe turned toward the body's turn and the rear toe out.
   * Parameter body: The body.
   * Parameter lead: The leading side.
   * Parameter line: The line's heading, degrees.
   * Parameter centre: The stance's middle on the floor, world metres.
   * Returns: Each foot's placement, flat on the floor.
   */
  export function feet(
    body: IAutoMovieMotionHumanBody,
    lead: AutoMovieHumanSide,
    line: number,
    centre: IAutoMovieVector3,
  ): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
    const half: number = LENGTH * body.measure.shoulderHalfWidth;
    function place(side: AutoMovieHumanSide): IAutoMovieMotionHumanFoot.IPlacement {
      const leading: boolean = side === lead;
      const outward: number = side === "left" ? 1 : -1;
      return {
        ankle: HumanFrame.point(
          { origin: { x: centre.x, y: 0, z: centre.z }, yaw: line },
          { x: outward * body.measure.hipHalfWidth, y: body.measure.ankleHeight, z: leading ? half : -half },
        ),
        rotation: HumanFootRotation(
          line + (leading ? (lead === "left" ? -LEAD_TOE : LEAD_TOE) : outward * REAR_TOE),
          0,
        ),
      };
    }
    return { left: place("left"), right: place("right") };
  }

  /*
   * The root's height that flexes both knees `KNEE` degrees over the feet:
   * each leg's hip-to-ankle span at that flexion by the law of cosines on the
   * thigh and the shank, its vertical part over the foot's horizontal offset
   * from the hip, and the lower of the two legs.
   * Parameter body: The body.
   * Parameter root: The root's floor position, world metres.
   * Parameter yaw: The body's heading, degrees.
   * Parameter ankles: The ankles, world metres.
   * Returns: The root's height, metres.
   */
  export function sink(
    body: IAutoMovieMotionHumanBody,
    root: IAutoMovieVector3,
    yaw: number,
    ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  ): number {
    const t: number = body.measure.thigh;
    const k: number = body.measure.shank;
    const span: number = Math.sqrt(t * t + k * k + 2 * t * k * Math.cos((KNEE * Math.PI) / 180));
    let lowest: number = Number.POSITIVE_INFINITY;
    for (const side of ["left", "right"] as const) {
      const hip: IAutoMovieVector3 = HumanFrame.point(
        { origin: { x: root.x, y: 0, z: root.z }, yaw },
        body.rest.get(`${side}UpperLeg`)!,
      );
      const dx: number = hip.x - ankles[side].x;
      const dz: number = hip.z - ankles[side].z;
      const vertical: number = Math.sqrt(Math.max(0, span * span - dx * dx - dz * dz));
      lowest = Math.min(lowest, ankles[side].y + vertical - hip.y);
    }
    return lowest;
  }
}

/*
 * The minimum-jerk progress over a window at a second, held at both ends.
 */
function progress(window: readonly [number, number], seconds: number): number {
  if (!(window[1] > window[0])) return seconds >= window[1] ? 1 : 0;
  return AutoMovieEngineMotionSampling.minimumJerkShare(
    Math.min(1, Math.max(0, (seconds - window[0]) / (window[1] - window[0]))),
  );
}
