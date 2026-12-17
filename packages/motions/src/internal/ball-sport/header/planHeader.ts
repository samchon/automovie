import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanHeader,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartCustodyStrike,
  IAutoMovieMotionHumanPartTrunkHead,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { UPRIGHT } from "../kick-ball/UPRIGHT";
import { readBallStrikeDirection } from "../readBallStrikeDirection";
import type { HeaderPhase } from "./HeaderPhase";
import { prepareHeader } from "./prepareHeader";
import { prepareHeaderLaunch } from "./prepareHeaderLaunch";

/**
 * Plan a football header: the forehead is driven through the back of the
 * ball, read where it is at the contact second, along the level line toward
 * the target (`AutoMovieMotionHumanTrunk.head`), and the ball
 * leaves with the authored velocity when one is given
 * (`AutoMovieMotionHumanCustody.strike`).
 *
 * The contact point is computed once here: the ball's surface point behind its
 * centre at the contact second along the level line from that centre to the
 * target (the heading when none), its outward normal pointing back along that
 * line. The head strike reads the ball live through the contact.
 */
export function planHeader(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeader.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: IAutoMovieMotionHumanHeader.IParams = context.params;
  for (const axis of ["impact", "recovery", "speed"] as const) {
    const value: number | undefined = p[axis];
    if (value === undefined) continue;
    const bound: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      value,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: axis === "speed" ? "m/s" : "s",
      },
    );
    if (!bound.success) return bound;
  }
  if (p.lift !== undefined && (!(p.lift >= 0) || p.speed === undefined))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "lift",
      value: p.lift,
      reason:
        p.speed === undefined
          ? "a lift is read only with the launch speed"
          : "a headed ball's lift is not negative",
      fix:
        p.speed === undefined
          ? "give the launch speed with the lift, or omit the lift"
          : "give a lift of 0 or more",
    }, context.entry.time);
  const read: ReturnType<typeof readHumanPropBinding> =
    readHumanPropBinding(context, p.ball);
  if (!read.success) return read;
  const reader: IAutoMovieMotionHumanPropReader = read.value;
  const shape: IAutoMoviePhysicalShape | undefined = reader.prop.shapes?.[0];
  if (shape?.kind !== "sphere")
    return refuseHumanMotion({
      kind: "affordance",
      axis: "ball",
      value: p.ball,
      reason: "a headed ball needs a spherical collider",
      fix: "head a ball prop whose first shape is its sphere",
    }, context.entry.time);

  const clock: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    "lean" | "contact" | "stroke" | "start" | "end" | "ready" | "relax"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        { name: "lean", length: p.impact, event: false },
        { name: "contact", length: 0 },
        { name: "stroke", length: p.recovery },
      ],
      names: { start: "ready", end: "relax" },
    },
  );
  if (!clock.success) return withContactWarnings(clock, read);
  const phases: typeof clock.value = clock.value;
  const contactSecond: number = phases.time("stroke");

  // The ball's centre, read live, and the level line it is headed along,
  // read at the contact second.
  const centre: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: { type: "root", entity: p.ball },
    transform: {
      position: shape.transform.position,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const direction: ReturnType<typeof readBallStrikeDirection> = readBallStrikeDirection(
    context,
    centre,
    p.target,
    contactSecond,
    shape.radius,
    "header",
  );
  if (!direction.success) return withContactWarnings(direction, read, clock);
  const line: IAutoMovieVector3 = direction.value;
  const behind: (distance: number) => IAutoMovieMotionFrameTarget = (
    distance: number,
  ): IAutoMovieMotionFrameTarget => ({
    type: "offset",
    of: centre,
    transform: {
      position: AutoMovieCoreVector3.scale(line, -distance),
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    axes: "world",
  });
  // The back of the ball at its centre's height, its +Y pointing back along
  // the line, so the head strike drives the forehead through it.
  const contact: IAutoMovieMotionFrameTarget = {
    type: "aimed",
    at: behind(shape.radius),
    toward: behind(2 * shape.radius),
    roll: UPRIGHT,
  };
  const effector: IAutoMovieMotionHumanEffector = {
    type: "head",
    point: "forehead",
  };
  type HeaderInstant = HeaderPhase | "ready" | "relax" | "start" | "end";
  // Each operand is read only when the composition reaches it.
  const operands: IAutoMovieMotionHumanOperand<HeaderInstant>[] = [
    {
      type: "trunkHead",
      get props(): IAutoMovieMotionHumanPartTrunkHead<HeaderInstant>["props"] {
        return {
          goal: { effector, target: contact, track: "live" },
          lean: true,
          recourse: ["lower"],
          start: "start",
          time: "stroke",
          end: "end",
        };
      },
    } satisfies IAutoMovieMotionHumanPartTrunkHead<HeaderInstant>,
  ];
  const { speed }: IAutoMovieMotionHumanHeader.IParams = p;
  if (speed !== undefined)
    operands.push({
      type: "custodyStrike",
      // The ball leaves the forehead only after an admitted head strike.
      get props(): IAutoMovieMotionHumanPartCustodyStrike<HeaderInstant>["props"] {
        return {
          prop: p.ball,
          effector,
          time: "stroke",
          aim: {
            type: "velocity",
            velocity: {
              x: line.x * speed,
              y: p.lift ?? 0,
              z: line.z * speed,
            },
          },
        };
      },
    } satisfies IAutoMovieMotionHumanPartCustodyStrike<HeaderInstant>);
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = (
    speed === undefined ? prepareHeader : prepareHeaderLaunch
  )(context, {
    clocks: [phases],
    operands,
  });
  return withContactWarnings(prepared, read, clock, direction);
}
