import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../../authoring";
import { AutoMovieMotionHumanRefusal } from "../../law";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Compose a standing instep kick: the kicking leg's strike through the back of
 * the ball at its centre's height and, with a speed, the ball's launch.
 */
export function prepareFootballKick(
  context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanKickBall.IParams, "foot">>,
  foot: AutoMovieHumanSide,
): IAutoMovieMotionHumanPrepared {
  const { ball, target, footSpeed, launch } = context.params;
  const sphere: IAutoMoviePhysicalShapeSphere | undefined =
    AutoMovieMotionHumanCustody.rigidSphere(context.prop(ball).prop);
  if (sphere === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "a kick meets one loose rigid sphere",
      fix: "name a loose spherical ball",
    });
  AutoMovieMotionHumanRefusal.Bound.above("footSpeed", footSpeed, 0, "m/s");
  if (launch !== undefined) {
    AutoMovieMotionHumanRefusal.Bound.above("launch.speed", launch.speed, 0, "m/s");
    AutoMovieMotionHumanRefusal.Bound.least("launch.lift", launch.lift, 0, "m/s");
  }

  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: { type: "root", entity: ball } },
  )(0);
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.transform.position),
  );
  const root: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: { type: "root" } },
  )(0);
  const heading: IAutoMovieVector3 = level(
    AutoMovieEngineQuaternion.rotateVector(root.rotation, { x: 0, y: 0, z: 1 }),
  ) ?? { x: 0, y: 0, z: 1 };
  const direction: IAutoMovieVector3 =
    (target === undefined
      ? undefined
      : level(
          AutoMovieEngineVector3.subtract(
            AutoMovieMotionHumanFrame.prepareAt(context, {
              target: AutoMovieMotionHumanFrame.of(context, { target, facing: "entry" }),
            })(0).position,
            centre,
          ),
        )) ?? heading;

  // The instep's outward normal faces along the kick, the foot pointing down
  // and a little forward, plantarflexed as an instep kick meets the ball (Lees
  // and Nolan 1998, J Sports Sci 16:211).
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(UP, -1),
      AutoMovieEngineVector3.scale(direction, 0.4),
    ),
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      direction,
      AutoMovieEngineVector3.scale(along, AutoMovieEngineVector3.dot(direction, along)),
    ),
  );
  const rotation: IAutoMovieQuaternion = AutoMovieEngineMath.quaternionFromBasis(
    AutoMovieEngineVector3.cross(normal, along),
    normal,
    along,
  );

  // Provisional seconds for a standing instep kick, scaled by the manner:
  // each name opens its phase, so the backswing runs to `ready`.
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "backswing" | "ready" | "strokeStart" | "stroke" | "strokeEnd" | "end" | "relax"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "backswing", length: 0.35, event: false },
      { name: "ready", length: 0 },
      { name: "strokeStart", length: 0.1 },
      { name: "stroke", length: 0.15 },
      { name: "strokeEnd", length: 0.45 },
    ],
    names: { end: "relax" },
  });

  const effector: IAutoMovieMotionHumanEffector = {
    type: "foot",
    side: foot,
    point: "instep",
  };
  const kick: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.strike(
    context,
    {
      phases,
      limb: `${foot}Leg`,
      side: foot,
      goal: {
        effector,
        target: {
          type: "world",
          transform: {
            position: AutoMovieEngineVector3.subtract(
              centre,
              AutoMovieEngineVector3.scale(direction, sphere.radius),
            ),
            rotation,
          },
        },
        align: "frame",
      },
      drive: { type: "speed", speed: footSpeed },
      through: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(rotation),
        direction,
      ),
      follow: context.body.measure.shank * 0.5,
      start: "start",
      time: "stroke",
      end: "end",
    },
  );
  const parts: IAutoMovieMotionHumanPreparedPart[] = [kick];
  if (launch !== undefined) {
    parts.push(
      AutoMovieMotionHumanCustody.strike(context, {
        phases,
        prop: ball,
        effector,
        time: "stroke",
        aim: {
          type: "velocity",
          velocity: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(direction, launch.speed),
            AutoMovieEngineVector3.scale(UP, launch.lift),
          ),
        },
      }),
    );
  }
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
    decisive: "stroke",
  });
}

/** The horizontal unit of a vector, or `undefined` when it has none. */
function level(vector: IAutoMovieVector3): IAutoMovieVector3 | undefined {
  const flat: IAutoMovieVector3 = { x: vector.x, y: 0, z: vector.z };
  const length: number = AutoMovieEngineVector3.length(flat);
  return length < 1e-9 ? undefined : AutoMovieEngineVector3.scale(flat, 1 / length);
}
