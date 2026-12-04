import { AutoMovieEngineAir, AutoMovieEngineGravity, AutoMovieEngineQuaternion, AutoMovieEngineRigidTransform, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionFrameSample, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFlight, IAutoMovieMotionHumanPosture, IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { prepareJumpLanding } from "./prepareJumpLanding";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import type { ISeatedLeap } from "./ISeatedLeap";
import type { ISeatedLeapCarry } from "./ISeatedLeapCarry";

/**
 * Adapt AutoMovie eb9a001caed3a263b994c92a27c0cd49d8ac988f,
 * lexicon/internal/HumanUnseat.ts and HumanUnseatFlight.ts: release at the
 * carried point's speed and solve its next descending root-plane crossing.
 */
export function prepareSeatedLeap(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureLeap,
): ISeatedLeap {
  const { seat, time, push }: IAutoMovieMotionHumanFlight.IMeasureLeap = props;
  const first: number = Math.max(0, context.entry.time - context.offset);
  AutoMovieMotionHumanRefusal.Bound.least("time", time, first, "s");
  const support = context.entry.supports.find(
    (item) => item.part === "seat" && item.kind === "seat",
  );
  if (context.entry.base.kind !== "seated" || seat.entity === undefined ||
      support?.support.kind !== "prop" || support.support.subject !== seat.entity || support.support.point !== seat.site)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base", axis: "seat", value: seat,
      reason: "the displayed entry does not bear on this carrying seat",
      fix: "enter from a seated action that names this exact prop site",
    });
  const sample: IAutoMovieMotionFrameSample = AutoMovieMotionHumanFrame.prepareSample(context, { target: seat })(
    time,
  );
  const basis: IAutoMovieRigidTransform = sample.transform;
  const beneath: (t: number) => IAutoMovieMotionHumanPosture = prepareHumanBeneath(
    context,
  );
  let entry: IAutoMovieMotionHumanPosture = beneath(time);
  let carry: ISeatedLeapCarry | undefined;
  if (time !== first && (context.beneath?.length ?? 0) === 0) {
    const frameAt: (t: number) => IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
      context,
      { target: seat },
    );
    const place: (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture = prepareCarriage(
      entry,
      frameAt(first),
    );
    carry = {
      start: first,
      read: (t: number): IAutoMovieMotionHumanPosture => place(frameAt(t)),
      support: support.support,
    };
    entry = place(basis);
  }
  const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    entry.root,
    basis.position,
  );
  const carried: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    sample.velocity,
    AutoMovieEngineVector3.cross(sample.angularVelocity, arm),
  );
  const velocity: IAutoMovieVector3 = push === undefined
    ? carried
    : AutoMovieEngineVector3.add(
        carried,
        AutoMovieEngineQuaternion.rotateVector(basis.rotation, push),
      );
  const geometry: ISeatedLeap["geometry"] = prepareJumpLanding(context.body, ZERO, entry.yaw, 0, context.body.upright.lean, false)(
    0,
  );
  const drop: number = entry.root.y - geometry.touched.y;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const discriminant: number = velocity.y ** 2 + 2 * g * drop;
  if (drop < 0 || discriminant <= 0) throw noFlight(drop);
  const descending: number = Math.sqrt(discriminant);
  const duration: number = velocity.y < 0
    ? (2 * drop) / (descending - velocity.y)
    : (velocity.y + descending) / g;
  if (duration <= 0) throw noFlight(drop);
  const flight: ISeatedLeap["flight"] = AutoMovieEngineAir.prepareProjectile({
    origin: entry.root,
    velocity,
    gravity: { x: 0, y: -g, z: 0 },
  });
  const arrived: IAutoMovieVector3 = flight(duration).position;
  const landing: IAutoMovieVector3 = {
    x: arrived.x - geometry.touched.x,
    y: 0,
    z: arrived.z - geometry.touched.z,
  };
  return {
    measure: { success: true, duration, velocity, landing },
    entry,
    geometry,
    flight,
    ...(carry === undefined ? {} : { carry }),
    approach: {
      ...entry,
      pitch: 0,
      roll: 0,
      joints: { ...entry.joints, hips: [0, 0, 0] },
    },
  };
}

/** Hold the displayed root and attitude in the seat site's frame. */
function prepareCarriage(
  entry: IAutoMovieMotionHumanPosture,
  initial: IAutoMovieRigidTransform,
): (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture {
  const relative: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(initial)(
    entry.root,
  );
  const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(initial.rotation),
    humanPostureHeading(entry),
  );
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanPosture => ({
    ...entry,
    ...humanPostureHeadingAngles(AutoMovieEngineQuaternion.multiply(frame.rotation, heading)),
    root: AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, relative),
    ),
  });
}

function noFlight(height: number): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "seat",
    value: height,
    reason: "the seat release does not produce a descending flight to the world floor",
    fix: "stage the seated root above its touchdown height or give it an upward push from the floor",
  });
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
