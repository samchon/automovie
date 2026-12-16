import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieMotionHumanThrowObjectLever,
  IAutoMovieMotionHumanThrowObjectParams,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanDominance,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanVariation,
} from "../../../primitives/human/authoring";
import { admitHumanEntryBase } from "../../action-entry/admitHumanEntryBase";
import { admitHumanEntryHeld } from "../../action-entry/admitHumanEntryHeld";
import { admitHumanEntryPlanted } from "../../action-entry/admitHumanEntryPlanted";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { readMotionHumanHeld } from "../../compose/readMotionHumanHeld";
import { humanHeldGrip } from "../../held-prop/humanHeldGrip";
import { humanHeldHold } from "../../held-prop/humanHeldHold";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { reportHumanVariations } from "../../seeded-variation/reportHumanVariations";
import { THROW_CUTS } from "../../throwing/THROW_CUTS";
import type { IDelivery } from "../prepare-styled-sport-ball-throw/IDelivery";
import { prepareHumanBaseWithTail } from "../../part-composition/prepareHumanBaseWithTail";
import { OBJECT_DELIVERY } from "./OBJECT_DELIVERY";
import { resolveThrowAttitude } from "./resolveThrowAttitude";

/**
 * Compose a planted one-handed throw from a held implement's working point
 * (such as a sling's pouch or an atlatl's spur).
 *
 * The throwing hand retains custody of the implement throughout the delivery
 * and recovery while the projectile leaves from the implement's working point
 * at the solved ballistic velocity, the hand moving at the rigid-lever speed
 * `v(h) = u + w x (h - s)` about the shoulder.
 */
export function prepareImplementThrow(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrowObjectParams>,
  style: IAutoMovieMotionHumanThrowObjectForm.Style,
  implement: IAutoMovieMotionHumanThrowObjectLever.IImplement,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: IAutoMovieMotionHumanThrowObjectParams = context.params;
  if (context.carrier !== undefined)
    return refuseHumanMotion({
      kind: "base",
      axis: "over",
      value: context.carrier.name,
      reason: "the delivery needs a planted standing base through recovery",
      fix: "place the delivery after a planted stand",
    });
  const entered: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!entered.success) return entered;
  const planted: ReturnType<typeof admitHumanEntryPlanted> =
    admitHumanEntryPlanted(context);
  if (!planted.success) return planted;

  const held: ReturnType<typeof admitHumanEntryHeld> = admitHumanEntryHeld(
    context,
    {
      prop: implement.prop,
      ...(p.hand === undefined ? {} : { side: p.hand }),
      axis: "implement",
    },
  );
  if (!held.success) return held;
  const side: AutoMovieHumanSide =
    held.value ?? AutoMovieMotionHumanDominance.hand(context, p.hand);
  if (AutoMovieMotionHumanEntry.holding(context, implement.prop).length > 1)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "implement",
      value: implement.prop,
      reason: `${implement.prop} enters in both hands; this delivery uses one`,
      fix: `enter with ${implement.prop} held solely in the ${side} hand`,
    });
  const carried: ReturnType<typeof readMotionHumanHeld> = readMotionHumanHeld(
    context,
    side,
    implement.prop,
  );
  if (!carried.success) return carried;

  const implementBinding: ReturnType<typeof readHumanPropBinding> =
    readHumanPropBinding(context, implement.prop);
  if (!implementBinding.success) return implementBinding;
  const workingPoint: IAutoMovieVector3 | undefined = readWorkingPoint(
    implementBinding.value.prop,
    implement.point,
  );
  if (workingPoint === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "implement",
      value: implement.point,
      reason: `${implement.prop} has no working point named ${implement.point}`,
      fix: "name a point or affordance present on the held implement",
    });

  const projectileId: string | undefined = p.prop;
  if (projectileId === undefined || projectileId === implement.prop)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "prop",
      value: projectileId ?? implement.prop,
      reason:
        "throwing from an implement requires naming the separate projectile prop to launch",
      fix: "name the thrown projectile prop (distinct from the held implement)",
    });
  const projectileBinding: ReturnType<typeof readHumanPropBinding> =
    readHumanPropBinding(context, projectileId);
  if (!projectileBinding.success) return projectileBinding;

  const row: IDelivery = OBJECT_DELIVERY[style];
  const elevation: number = p.angle ?? row.elevation;
  const spread: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: row.spread });
  const tilted: ReturnType<typeof AutoMovieMotionHumanVariation.offset> =
    AutoMovieMotionHumanVariation.offset(context, {
      key: `throwBall.${style}.elevation`,
      deviation: spread.value,
      bound: row.bound,
      dimensions: 1,
    });
  if (!tilted.success) return tilted;
  const tilt: IAutoMovieMotionHumanVariation.IOffsetted = tilted.value;
  const deliver: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: row.deliver });
  const arm: number = AutoMovieMotionHumanFrame.distance(context, "arm", 1);
  const accurate: ReturnType<typeof AutoMovieMotionHumanVariation.accuracy> =
    AutoMovieMotionHumanVariation.accuracy(context, {
      distance: arm,
      target: 0,
    });
  if (!accurate.success) return withContactWarnings(accurate, tilted);
  const shifted: ReturnType<typeof AutoMovieMotionHumanVariation.offset> =
    AutoMovieMotionHumanVariation.offset(context, {
      key: `throwBall.${style}.wrist`,
      deviation: accurate.value.scatter,
      bound: 0.1 * arm,
      dimensions: 3,
    });
  if (!shifted.success) return withContactWarnings(shifted, tilted, accurate);
  const shift: IAutoMovieMotionHumanVariation.IOffsetted = shifted.value;

  const wrist: ReturnType<typeof AutoMovieMotionHumanCustody.wristRelease> =
    AutoMovieMotionHumanCustody.wristRelease(context, {
      prop: implement.prop,
      side,
      landmark: {
        x: row.wrist.x + shift.offset[0]! / arm,
        y: row.wrist.y + shift.offset[1]! / arm,
        z: row.wrist.z + shift.offset[2]! / arm,
      },
      point: workingPoint,
    });
  if (!wrist.success)
    return withContactWarnings(wrist, tilted, accurate, shifted);
  const { release, centre }: IAutoMovieMotionHumanCustody.IWristReleaseFrame =
    wrist.value;

  const targetFrame: ReturnType<typeof AutoMovieMotionHumanFrame.of> =
    AutoMovieMotionHumanFrame.of(context, {
      target: p.target,
      facing: "entry",
    });
  if (!targetFrame.success)
    return withContactWarnings(targetFrame, tilted, accurate, shifted, wrist);
  const aimed: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> =
    AutoMovieMotionHumanFrame.prepareAt(context, {
      target: targetFrame.value,
    })(deliver.value);
  if (!aimed.success)
    return withContactWarnings(
      aimed,
      tilted,
      accurate,
      shifted,
      wrist,
      targetFrame,
    );
  const target: IAutoMovieVector3 = aimed.value.position;

  if (
    AutoMovieMotionHumanCustody.prepareElevationAim(elevation - row.bound)(
      centre,
      target,
    ) === undefined
  )
    return withContactWarnings(
      refuseHumanMotion(
        {
          kind: "reach",
          axis: "target",
          value: target,
          reason: `a ${projectileId} released from ${implement.prop}.${implement.point} at ${elevation - row.bound} to ${elevation + row.bound} degrees cannot reach this point`,
          fix: "use a lower aim point ahead of the release, or a higher release angle",
        },
        context.offset + deliver.value,
        target,
      ),
      tilted,
      accurate,
      shifted,
      wrist,
      targetFrame,
      aimed,
    );

  const launchVelocity: IAutoMovieVector3 =
    AutoMovieMotionHumanCustody.prepareElevationAim(
      elevation + tilt.offset[0]!,
    )(centre, target)!;

  const shoulderBone = `${side}UpperArm` as const;
  const shoulder: IAutoMovieVector3 = context.body.poseResolution
    .prepareBones([shoulderBone])
    .map(context.entry.pose)[AutoMovieCoreBoneIndex[shoulderBone]]!
    .worldPosition;

  const resolvedAttitude: ReturnType<typeof resolveThrowAttitude> =
    resolveThrowAttitude(
      p.attitude,
      shoulder,
      centre,
      release.rotation,
      launchVelocity,
      target,
      context.offset + deliver.value,
    );
  if (!resolvedAttitude.success)
    return withContactWarnings(
      resolvedAttitude,
      tilted,
      accurate,
      shifted,
      wrist,
      targetFrame,
      aimed,
    );

  // Rigid-lever hand velocity v(h) = u + w x (h - s) where w = (r x v)/|r|^2
  // carries the working point at `launchVelocity` while the hand moves at the
  // lever's scaled velocity (the implement's mechanical advantage).
  const leverVelocity: IAutoMovieVector3 = computeLeverHandVelocity(
    shoulder,
    centre,
    release.position,
    launchVelocity,
  );
  const handSpeed: number = AutoMovieCoreVector3.length(leverVelocity);
  const handDirection: IAutoMovieVector3 =
    handSpeed > 1e-6
      ? AutoMovieCoreVector3.scale(leverVelocity, 1 / handSpeed)
      : AutoMovieCoreVector3.normalize(launchVelocity);

  type Phase = "deliver" | "release";
  const timed: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<Phase>
  > = AutoMovieMotionHumanPhases.sequenceResult<Phase>(context, {
    phases: [
      { name: "deliver", length: deliver.value, fixed: true, event: false },
      { name: "release", length: row.recover, fixed: true },
    ],
  });
  if (!timed.success)
    return withContactWarnings(
      timed,
      tilted,
      accurate,
      shifted,
      wrist,
      targetFrame,
      aimed,
    );
  const phases: IAutoMovieMotionHumanPhases<Phase | "start" | "end"> =
    timed.value;
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const strikeSpeed: number = Math.max(
    1e-3,
    handSpeed > 1e-6 ? handSpeed : AutoMovieCoreVector3.length(launchVelocity),
  );
  const armPart: ReturnType<
    typeof AutoMovieMotionHumanReach.strike<Phase | "start" | "end">
  > = AutoMovieMotionHumanReach.strike(
    AutoMovieMotionHumanAuthoring.over(context, [base]),
    {
      phases,
      side,
      limb: `${side}Arm`,
      goal: {
        effector: { type: "held", prop: implement.prop },
        target: { type: "world", transform: release },
      },
      drive: {
        type: "speed",
        speed: strikeSpeed,
      },
      impact: 1,
      through: AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.inverse(release.rotation),
        handDirection,
      ),
      follow: row.follow * arm,
      start: "start",
      time: "release",
      end: "end",
    },
  );
  const sphere: IAutoMoviePhysicalShapeSphere | undefined =
    AutoMovieMotionHumanCustody.rigidSphere(projectileBinding.value.prop);
  const useSphere: boolean =
    sphere !== undefined &&
    (resolvedAttitude.value === undefined ||
      resolvedAttitude.value.kind === "fixed");
  const launchPoint: IAutoMovieVector3 = useSphere
    ? AutoMovieCoreVector3.subtract(
        centre,
        AutoMovieCoreQuaternion.rotateVector(
          release.rotation,
          sphere!.transform.position,
        ),
      )
    : centre;
  const launch: IAutoMovieMotionPropLaunch = {
    prop: projectileId,
    time: phases.time("release"),
    point: launchPoint,
    velocity: launchVelocity,
    rotation: release.rotation,
    ...(resolvedAttitude.value === undefined
      ? {}
      : { attitude: resolvedAttitude.value }),
    ...(useSphere
      ? {
          sphere: {
            radius: sphere!.radius,
            centre: sphere!.transform.position,
          },
        }
      : {}),
  };
  const launchPart: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    launches: [launch],
    contacts: [humanHeldGrip(carried.value)],
    holds: [humanHeldHold(context, carried.value)],
  });
  return withContactWarnings(
    prepareHumanBaseWithTail(context, {
      clocks: [phases],
      parts: [base],
      tails: [[
        armPart,
        launchPart,
        reportHumanVariations([
          spread.use,
          tilt.use,
          deliver.use,
          ...accurate.value.uses,
          shift.use,
        ]),
      ]],
      decisive: "release",
      interrupts: THROW_CUTS,
    }),
    carried,
    tilted,
    accurate,
    shifted,
    wrist,
    targetFrame,
    aimed,
  );
}

/** Read a named working point from the implement's points or affordances. */
function readWorkingPoint(
  prop: IAutoMovieMotionHumanProp,
  name: string,
): IAutoMovieVector3 | undefined {
  const entry: IAutoMovieMotionHumanProp.IPointsEntry | undefined =
    prop.points[name];
  if (entry !== undefined) return entry.point;
  const affordance = prop.affordances?.find(({ id }) => id === name);
  return affordance?.frame.translation;
}

/** Rigid-lever velocity of the hand for a working point leaving at `velocity`. */
function computeLeverHandVelocity(
  shoulder: IAutoMovieVector3,
  working: IAutoMovieVector3,
  hand: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
): IAutoMovieVector3 {
  const r: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(working, shoulder);
  const rSq: number = AutoMovieCoreVector3.dot(r, r);
  if (rSq <= 1e-8) return velocity;
  const w: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    AutoMovieCoreVector3.cross(r, velocity),
    1 / rSq,
  );
  const u: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    r,
    AutoMovieCoreVector3.dot(r, velocity) / rSq,
  );
  const h: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(hand, shoulder);
  return AutoMovieCoreVector3.add(u, AutoMovieCoreVector3.cross(w, h));
}
