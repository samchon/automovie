import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForehand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanWeapon,
} from "../../../authoring/index";
import { AutoMovieMotionHumanRefusal } from "../../../law/index";
import { FOREHAND_PEAK } from "./FOREHAND_PEAK";
import { FOREHAND_TIMING } from "./FOREHAND_TIMING";

/**
 * Plan a one-handed forehand return of a live ball: the held racket's face is
 * driven through the back of the ball along the return's level line at the
 * authored contact second (`AutoMovieMotionHumanWeapon.strike`), and the ball
 * leaves with the authored velocity when one is given
 * (`AutoMovieMotionHumanCustody.strike`).
 *
 * The contact frame is computed once here: the ball's surface point behind its
 * live centre along the level line from the centre at the contact second to
 * the target (the heading when none), its outward normal pointing back along
 * that line and its roll laying the racket level across the line, the handle
 * toward the body.
 */
export function planForehand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanForehand.IParams>,
): Parameters<typeof AutoMovieMotionHumanAuthoring.prepare>[1] {
  const p: IAutoMovieMotionHumanForehand.IParams = context.params;
  if (!(p.impact > FOREHAND_TIMING.swing))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "impact",
      value: p.impact,
      feasible: {
        kind: "range",
        minimum: FOREHAND_TIMING.swing,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `a forehand's forward swing takes ${FOREHAND_TIMING.swing} s before the contact`,
      fix: `give the contact's second above ${FOREHAND_TIMING.swing}`,
    });
  if (!(p.recovery > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "recovery",
      value: p.recovery,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: "a forehand's return lasts a positive time",
      fix: "give recovery in seconds above 0",
    });
  if (p.speed !== undefined && !(p.speed > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "speed",
      value: p.speed,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "m/s",
        open: "minimum",
      },
      reason: "a returned ball leaves at a positive speed",
      fix: "give a speed above 0, or omit it for a contact-only stroke",
    });
  if (p.lift !== undefined && (!(p.lift >= 0) || p.speed === undefined))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "lift",
      value: p.lift,
      reason:
        p.speed === undefined
          ? "a lift is read only with the launch speed"
          : "a returned ball's lift is not negative",
      fix:
        p.speed === undefined
          ? "give the launch speed with the lift, or omit the lift"
          : "give a lift of 0 or more",
    });
  // The hand that holds the racket, or the named hand, which must hold it.
  const side: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
    prop: p.tool,
    ...(p.hand === undefined ? {} : { side: p.hand }),
    axis: "tool",
  });
  const reader: IAutoMovieMotionHumanPropReader = context.prop(p.ball);
  const shape: IAutoMoviePhysicalShape | undefined = reader.prop.shapes?.[0];
  if (shape?.kind !== "sphere")
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ball",
      value: p.ball,
      reason: "a returned ball needs a spherical collider",
      fix: "return a ball prop whose first shape is its sphere",
    });

  // The ball's centre, read live, and the level line it is returned along,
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
  })(p.impact).position;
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
    })(p.impact).position;
    const level: IAutoMovieVector3 = {
      x: aim.x - ball.x,
      y: 0,
      z: aim.z - ball.z,
    };
    if (AutoMovieEngineVector3.length(level) < shape.radius)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "target",
        value: p.target,
        reason: "the target stands over the ball, so the return has no direction",
        fix: "aim the return at a point away from the ball",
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
  // The roll guide: a level world frame whose +Z points across the line toward
  // the body, the side away from the racket hand (+X is the performer's left
  // when the line runs along +Z). The face's +Z runs from the head toward the
  // handle, so the racket lies level across the line, its head out on the
  // racket side.
  const across: IAutoMovieVector3 =
    side === "right"
      ? { x: line.z, y: 0, z: -line.x }
      : { x: -line.z, y: 0, z: line.x };
  const turn: number = Math.atan2(across.x, across.z) / 2;
  const level: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: Math.sin(turn), z: 0, w: Math.cos(turn) },
    },
  };
  // The back of the ball at its centre's height, its +Y pointing back along
  // the line, so the strike drives the face through it along the line.
  const contact: IAutoMovieMotionFrameTarget = {
    type: "aimed",
    at: behind(shape.radius),
    toward: behind(2 * shape.radius),
    roll: level,
  };

  // The contact second is the ball's: the backswing fills the time before the
  // measured swing, and neither is retimed.
  const phases: IAutoMovieMotionHumanPhases<
    | "backswing"
    | "strokeStart"
    | "stroke"
    | "strokeEnd"
    | "start"
    | "end"
    | "ready"
    | "relax"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "backswing",
        length: p.impact - FOREHAND_TIMING.swing,
        fixed: true,
        event: false,
      },
      { name: "strokeStart", length: FOREHAND_TIMING.swing, fixed: true },
      { name: "stroke", length: FOREHAND_TIMING.follow, fixed: true },
      { name: "strokeEnd", length: p.recovery },
    ],
    names: { start: "ready", end: "relax" },
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const effector = { type: "held", prop: p.tool, site: "face" } as const;
  const parts: IAutoMovieMotionHumanPreparedPart[] = [
    AutoMovieMotionHumanWeapon.strike(context, {
      phases,
      limb: `${side}Arm`,
      effector,
      target: contact,
      outcome: { type: "land" },
      peak: FOREHAND_PEAK,
      impact: FOREHAND_TIMING.impact,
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
