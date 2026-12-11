import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeader,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanWeapon } from "../../../authoring/AutoMovieMotionHumanWeapon";
import { UPRIGHT } from "../kick-ball/UPRIGHT";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../../human-refusal-diagnostics/HumanMotionBound";

/**
 * Plan a football header: the forehead is driven through the back of the
 * ball, read where it is at the contact second, along the level line toward
 * the target (`AutoMovieMotionHumanWeapon.strike`'s head strike), and the ball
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
): Parameters<typeof AutoMovieMotionHumanAuthoring.prepare>[1] {
  const p: IAutoMovieMotionHumanHeader.IParams = context.params;
  for (const axis of ["impact", "recovery"] as const)
    HumanMotionBound.within(
      axis,
      p[axis],
      0,
      Number.POSITIVE_INFINITY,
      "s",
      "minimum",
    );
  if (p.speed !== undefined)
    HumanMotionBound.within(
      "speed",
      p.speed,
      0,
      Number.POSITIVE_INFINITY,
      "m/s",
      "minimum",
    );
  if (p.lift !== undefined && (!(p.lift >= 0) || p.speed === undefined))
    throw createHumanMotionAbort({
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
    });
  const reader: IAutoMovieMotionHumanPropReader = context.prop(p.ball);
  const shape: IAutoMoviePhysicalShape | undefined = reader.prop.shapes?.[0];
  if (shape?.kind !== "sphere")
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "ball",
      value: p.ball,
      reason: "a headed ball needs a spherical collider",
      fix: "head a ball prop whose first shape is its sphere",
    });

  const phases: IAutoMovieMotionHumanPhases<
    "lean" | "stroke" | "start" | "end" | "ready" | "relax"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    ...(p.manner === undefined ? {} : { manner: p.manner }),
    phases: [
      { name: "lean", length: p.impact, event: false },
      { name: "stroke", length: p.recovery },
    ],
    names: { start: "ready", end: "relax" },
  });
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
  const ball: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: centre,
  })(contactSecond).position;
  const line: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
    if (p.target === undefined) {
      const heading: number =
        (AutoMovieMotionHumanFrame.heading(
          AutoMovieMotionHumanFrame.prepareAt(context, {
            target: { type: "root" },
          })(0).rotation,
        ) *
          Math.PI) /
        180;
      return { x: Math.sin(heading), y: 0, z: Math.cos(heading) };
    }
    const aim: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: AutoMovieMotionHumanFrame.of(context, {
        target: p.target,
        facing: "entry",
      }),
    })(contactSecond).position;
    const level: IAutoMovieVector3 = {
      x: aim.x - ball.x,
      y: 0,
      z: aim.z - ball.z,
    };
    if (AutoMovieEngineVector3.length(level) < shape.radius)
      throw createHumanMotionAbort({
        kind: "parameter",
        axis: "target",
        value: p.target,
        reason: "the target stands over the ball, so the header has no direction",
        fix: "aim the header at a point away from the ball",
      });
    return AutoMovieEngineVector3.normalize(level);
  })();
  const behind = (distance: number): IAutoMovieMotionFrameTarget => ({
    type: "offset",
    of: centre,
    transform: {
      position: AutoMovieEngineVector3.scale(line, -distance),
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
  const effector = { type: "head", point: "forehead" } as const;
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const parts: IAutoMovieMotionHumanPreparedPart[] = [
    AutoMovieMotionHumanWeapon.strike(context, {
      phases,
      effector,
      target: contact,
      outcome: { type: "land" },
      start: "start",
      time: "stroke",
      end: "end",
    }),
    ...(p.speed === undefined
      ? []
      : [
          AutoMovieMotionHumanCustody.strike(context, {
            phases,
            prop: p.ball,
            effector,
            time: "stroke",
            aim: {
              type: "velocity",
              velocity: {
                x: line.x * p.speed,
                y: p.lift ?? 0,
                z: line.z * p.speed,
              },
            },
          }),
        ]),
  ];
  return {
    phases,
    base,
    parts,
    decisive: "stroke",
    interrupts: {},
  };
}
