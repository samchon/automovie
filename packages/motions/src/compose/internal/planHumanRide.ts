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
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import type { IHumanPlan } from "../prepared/IHumanPlan";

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
  const scope: IAutoMovieMotionEntityReader.IScope = humanFrameScope(context);
  const carrier: (film: number) => IAutoMovieRigidTransform = rideFrame(
    context,
    scope,
    props,
  );
  const site: IAutoMovieRigidTransform = carrier(context.start);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  // The root's frame in the site's frame at the start: site⁻¹ · root.
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    site.rotation,
  );
  const offset: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.relative(site, {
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
  const h: number = AutoMovieEngineMotionFrame.STEP;
  return {
    duration: props.phases.duration,
    events: [],
    contacts: rideContacts(context, props),
    ...(leaned === undefined ? {} : { defaults: [leaned.use] }),
    posture: (seconds: number): IAutoMovieMotionHumanPosture => {
      // The carrying frame's motion by central differences of the pure
      // frame read, so an averaged or two-footed site differentiates alike.
      const film: number = context.start + seconds;
      const before: IAutoMovieRigidTransform = carrier(film - h);
      const now: IAutoMovieRigidTransform = carrier(film);
      const after: IAutoMovieRigidTransform = carrier(film + h);
      const sample: IAutoMovieMotionFrameSample = {
        transform: now,
        velocity: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(after.position, before.position),
          1 / (2 * h),
        ),
        angularVelocity: { x: 0, y: 0, z: 0 },
        acceleration: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.subtract(after.position, now.position),
            AutoMovieEngineVector3.subtract(before.position, now.position),
          ),
          1 / (h * h),
        ),
      };
      const carried: IAutoMovieMotionRide.IResult =
        AutoMovieEngineMotionRide.base({
          site: sample,
          offset,
          share,
          gravity: AutoMovieEngineGravity.STANDARD,
        });
      // The seat response: the share of the site's tilt since the start the
      // body leans back against, the tilt being the turn of the world's up.
      const tilt: IAutoMovieQuaternion =
        props.attitude === undefined || props.attitude === 0
          ? IDENTITY_TURN
          : AutoMovieEngineQuaternion.slerp(
              IDENTITY_TURN,
              AutoMovieEngineQuaternion.inverse(
                upTilt(
                  AutoMovieEngineQuaternion.multiply(now.rotation, inverse),
                ),
              ),
              props.attitude,
            );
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

/*
 * The world frame a carried base rides at a film second: the site, the
 * midpoint frame of two foot sites, or either averaged over one period of the
 * carrier's cycle centred on the second. The average is a fixed eight-point
 * midpoint rule over the period, positions arithmetically and rotations by
 * the normalised sum on one hemisphere, so it is a pure function of the
 * second.
 */
function rideFrame(
  context: IAutoMovieMotionHumanActionContext,
  scope: IAutoMovieMotionEntityReader.IScope,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): (film: number) => IAutoMovieRigidTransform {
  function raw(film: number): IAutoMovieRigidTransform {
    if (props.feet === undefined)
      return AutoMovieEngineMotionFrame.transform(scope, props.site, film);
    return mean([
      AutoMovieEngineMotionFrame.transform(scope, props.feet.left, film),
      AutoMovieEngineMotionFrame.transform(scope, props.feet.right, film),
    ]);
  }
  if (props.average !== true) return raw;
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
  const SAMPLES: number = 8;
  return (film: number): IAutoMovieRigidTransform => {
    const period: number = cycle.period(film);
    // A carrier at rest has an infinite period: nothing to average over.
    if (period === Infinity) return raw(film);
    const frames: IAutoMovieRigidTransform[] = [];
    for (let i: number = 0; i < SAMPLES; i++)
      frames.push(raw(film + period * ((i + 0.5) / SAMPLES - 0.5)));
    return mean(frames);
  };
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
  return AutoMovieEngineQuaternion.fromAxisAngle(
    axis,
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
    return { part, kind, from: 0, to: 1, support: on(site) };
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
