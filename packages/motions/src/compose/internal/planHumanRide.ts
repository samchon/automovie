import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionFrame,
  AutoMovieEngineMotionRide,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionRide,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { prepareHumanFrameScope } from "../../internal/reference-frames/prepareHumanFrameScope";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";

/*
 * A carried base's plan: the entry's root in the carrying site's frame, leaning
 * with the site's acceleration and back against its tilt.
 */
export function planHumanRide(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): IHumanPlan {
  if (props.feet !== undefined && props.posture !== "stand")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "feet",
      value: props.posture,
      reason: `two foot sites carry a standing body, not a ${props.posture} one`,
      fix: "use posture stand with feet, or ride one site without feet",
    });
  const { offset: start } = context;
  const carrier: (t: number) => IAutoMovieRigidTransform = prepareRideFrame(
    context,
    prepareHumanFrameScope(context)(),
    props,
  );
  const site: IAutoMovieRigidTransform = carrier(start);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  // The root's frame in the site's frame at the start: site⁻¹ · root.
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    site.rotation,
  );
  const offset: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(site)({
      position: entry.root,
      rotation: humanPostureHeading(entry),
    });
  // The lean share the law states, or the defaults table's, its use reported.
  const leaned: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.share === undefined
      ? AutoMovieMotionHumanDefaults.number(context, {
          key: "ride.leanShare",
        })
      : undefined;
  const share: number = props.share ?? leaned!.value;
  const carry: (
    site: IAutoMovieMotionFrameSample,
  ) => IAutoMovieMotionRide.IResult = AutoMovieEngineMotionRide.prepareBase({
    offset,
    share,
    gravity: AutoMovieEngineGravity.STANDARD,
  });
  const sample: (time: number) => IAutoMovieMotionFrameSample =
    prepareRideSample(carrier, share);
  const attitude: number = props.attitude ?? 0;
  return {
    end: props.phases.end,
    events: [],
    contacts: rideContacts(context, props),
    ...(leaned === undefined ? {} : { defaults: [leaned.use] }),
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const site: IAutoMovieMotionFrameSample = sample(start + t);
      const now: IAutoMovieRigidTransform = site.transform;
      const carried: IAutoMovieMotionRide.IResult = carry(site);
      // The seat response: the share of the site's tilt since the start the
      // body leans back against, the tilt being the turn of the world's up.
      const tilt: IAutoMovieQuaternion =
        attitude === 0
          ? IDENTITY_TURN
          : AutoMovieEngineQuaternion.prepareSlerp(
              IDENTITY_TURN,
              AutoMovieEngineQuaternion.inverse(
                upTilt(
                  AutoMovieEngineQuaternion.multiply(now.rotation, inverse),
                ),
              ),
            )(attitude);
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        tilt,
        carried.lean,
      );
      // The lean and the response pivot the body about the site's point.
      const pivot: IAutoMovieVector3 = now.position;
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(carried.root.position, pivot),
        ),
      );
      return {
        ...entry,
        root,
        ...humanPostureHeadingAngles(
          AutoMovieEngineQuaternion.multiply(turn, carried.root.rotation),
        ),
      };
    },
  };
}

/*
 * The turn that leaves every direction where it is.
 */
const IDENTITY_TURN: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const ZERO_RATE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Prepare the carrier inputs the ride kernel uses.
 *
 * Balance needs horizontal acceleration only when it has a nonzero share.
 * Differentiate the prepared frame, including averaged and two-foot sites,
 * in chronological order with the current transform shared by placement.
 */
function prepareRideSample(
  carrier: (time: number) => IAutoMovieRigidTransform,
  share: number,
): (time: number) => IAutoMovieMotionFrameSample {
  if (share === 0)
    return (time: number): IAutoMovieMotionFrameSample => ({
      transform: carrier(time),
      velocity: ZERO_RATE,
      angularVelocity: ZERO_RATE,
      acceleration: ZERO_RATE,
    });

  const h: number = AutoMovieEngineMotionFrame.STEP;
  const perAcceleration: number = 1 / (h * h);
  return (time: number): IAutoMovieMotionFrameSample => {
    const before: IAutoMovieRigidTransform = carrier(time - h);
    const now: IAutoMovieRigidTransform = carrier(time);
    const after: IAutoMovieRigidTransform = carrier(time + h);
    const { x, z }: IAutoMovieVector3 = now.position;
    return {
      transform: now,
      velocity: ZERO_RATE,
      angularVelocity: ZERO_RATE,
      acceleration: {
        x: (after.position.x - x + (before.position.x - x)) * perAcceleration,
        y: 0,
        z: (after.position.z - z + (before.position.z - z)) * perAcceleration,
      },
    };
  };
}

/*
 * Prepare the world frame a carried base rides at a film second: the site, the
 * midpoint frame of two foot sites, or either averaged over one period of the
 * carrier's cycle centred on the second. The average is a fixed eight-point
 * midpoint rule over the period, positions arithmetically and rotations by
 * the normalised sum on one hemisphere, so it is a pure function of the
 * second.
 */
function prepareRideFrame(
  context: IAutoMovieMotionHumanActionContext,
  scope: IAutoMovieMotionEntityReader.IScope,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): (t: number) => IAutoMovieRigidTransform {
  if (props.average !== true) return prepareRideSite(scope, props);
  const entity: string = props.site.entity ?? context.subject;
  const cycle: IAutoMovieMotionCycle | undefined = context
    .entity?.(entity)
    ?.cycle("stride");
  if (cycle === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "average",
      value: "stride",
      reason: `${entity} publishes no stride cycle to average over`,
      fix: "name a cycle the carrier's plan publishes, or ride the site as it moves",
    });
  const site: (t: number) => IAutoMovieRigidTransform = prepareRideSite(
    scope,
    props,
  );
  const SAMPLES: number = 8;
  const ratios: readonly number[] = Array.from(
    { length: SAMPLES },
    (_: unknown, i: number): number => (i + 0.5) / SAMPLES - 0.5,
  );
  return (t: number): IAutoMovieRigidTransform => {
    const period: number = cycle.period(t);
    // A carrier at rest has an infinite period: nothing to average over.
    if (period === Infinity) return site(t);
    return mean(
      ratios.map((ratio: number): IAutoMovieRigidTransform =>
        site(t + period * ratio),
      ),
    );
  };
}

/*
 * Prepare the world frame of the ridden site, or the midpoint frame of two foot
 * sites, at a film second.
 */
function prepareRideSite(
  scope: IAutoMovieMotionEntityReader.IScope,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): (t: number) => IAutoMovieRigidTransform {
  if (props.feet === undefined)
    return AutoMovieEngineMotionFrame.prepareTransform(
      scope,
      props.site,
    )(props.site);
  const left: (t: number) => IAutoMovieRigidTransform =
    AutoMovieEngineMotionFrame.prepareTransform(
      scope,
      props.feet.left,
    )(props.feet.left);
  const right: (t: number) => IAutoMovieRigidTransform =
    AutoMovieEngineMotionFrame.prepareTransform(
      scope,
      props.feet.right,
    )(props.feet.right);
  return (t: number): IAutoMovieRigidTransform => mean([left(t), right(t)]);
}

/*
 * The mean of rigid frames: positions averaged, rotations summed on the first
 * one's hemisphere and normalised (adequate for frames within a quarter turn
 * of each other, as a stride's sway is).
 */
function mean(
  frames: readonly IAutoMovieRigidTransform[],
): IAutoMovieRigidTransform {
  const first: IAutoMovieQuaternion = frames[0]!.rotation;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  let w: number = 0;
  let position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const frame of frames) {
    position = AutoMovieEngineVector3.add(position, frame.position);
    const q: IAutoMovieQuaternion = frame.rotation;
    const sign: number =
      q.x * first.x + q.y * first.y + q.z * first.z + q.w * first.w < 0
        ? -1
        : 1;
    x += sign * q.x;
    y += sign * q.y;
    z += sign * q.z;
    w += sign * q.w;
  }
  return {
    position: AutoMovieEngineVector3.scale(position, 1 / frames.length),
    rotation: AutoMovieEngineQuaternion.normalize({ x, y, z, w }),
  };
}

/*
 * The tilt part of a turn: the shortest rotation carrying the world's up to
 * where the turn takes it, its heading left out.
 */
function upTilt(turn: IAutoMovieQuaternion): IAutoMovieQuaternion {
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(turn, {
    x: 0,
    y: 1,
    z: 0,
  });
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    { x: 0, y: 1, z: 0 },
    up,
  );
  const sine: number = AutoMovieEngineVector3.length(axis);
  if (sine === 0) return IDENTITY_TURN;
  return AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
    (Math.atan2(sine, up.y) * 180) / Math.PI,
  );
}

/*
 * A carried base's contact windows over the whole act: the seat, the seat and
 * both thighs, both feet on the site or each on its own, or none.
 */
function rideContacts(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): IAutoMovieMotionHumanContactWindow[] {
  function on(
    site: IAutoMovieMotionFrameTargetSite,
  ): IAutoMovieMotionHumanContactWindow.ISupport {
    return {
      kind: "prop",
      subject: site.entity ?? context.subject,
      point: site.site,
      carries: false,
    };
  }
  function window(
    part: IAutoMovieMotionHumanContactWindow["part"],
    kind: IAutoMovieMotionHumanContactWindow["kind"],
    site: IAutoMovieMotionFrameTargetSite,
  ): IAutoMovieMotionHumanContactWindow {
    return { part, kind, start: 0, end: 1, support: on(site) };
  }
  switch (props.posture) {
    case "seat":
      return [window("seat", "seat", props.site)];
    case "astride":
      return [
        window("seat", "seat", props.site),
        window("leftUpperLeg", "bear", props.site),
        window("rightUpperLeg", "bear", props.site),
      ];
    case "stand":
      return [
        window("leftFoot", "plant", props.feet?.left ?? props.site),
        window("rightFoot", "plant", props.feet?.right ?? props.site),
      ];
    case "hang":
      return [];
  }
}
