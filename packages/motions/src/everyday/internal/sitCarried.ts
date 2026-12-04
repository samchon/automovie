import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSeated,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mapHumanActionPlan } from "../../internal/action-preparation/mapHumanActionPlan";
import { prepareCarryHumanPosture } from "../../internal/body-kinematics/prepareCarryHumanPosture";

/*
 * Carry a low sit in the frame of its moving seat. A high mount has already
 * placed its feet in their material supports before preparing its limb
 * trajectories.
 * Parameter context: The sit's start and props.
 * Parameter seat: The seat, read where its carrier stands at the sit's start.
 * Parameter plan: The sit's prepared plan.
 * Parameter declared: Whether the mount already applied its carrier.
 * Returns: The plan in its displayed frames.
 */
export function sitCarried(
  context: SitCarriedContext,
  seat: IAutoMovieMotionHumanSeated.ISeat,
  plan: IAutoMovieMotionHumanActionPlan,
  declared: boolean = false,
): IAutoMovieMotionHumanActionPlan {
  if (declared || seat.carrier === undefined) return plan;
  const subject: string = seat.carrier;
  return mapHumanActionPlan(plan, (source) => {
    const { legsStill: _legsStill, still: _still, ...motion } = source;
    const finite: boolean = source.contacts.some(
      (contact: IAutoMovieMotionHumanContactWindow): boolean =>
        contact.part === "seat" && contact.material !== undefined,
    );
    const carry: sitCarried.Pose = sitCarried.prepare(
      context,
      seat,
      source.end,
      finite ? source.contacts : undefined,
    );
    function wrap(
      read: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (t, projection, evaluation) =>
        carry(read(t, projection, evaluation), t);
    }
    return {
      ...motion,
      contacts: source.contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow =>
          !finite &&
          (window.part === "seat" ||
            window.part === "leftFoot" ||
            window.part === "rightFoot")
            ? { ...window, support: { kind: "prop", subject } }
            : window,
      ),
      posture: wrap(source.posture.bind(source)),
      preparePosture: (channels) => {
        const read: IAutoMovieMotionHumanActionPlan.Read =
          source.preparePosture?.(channels) ?? source.posture.bind(source);
        return channels.some(
          (channel) =>
            channel === "root" ||
            channel === "leftArm" ||
            channel === "rightArm" ||
            channel === "leftLeg" ||
            channel === "rightLeg",
        )
          ? wrap(read)
          : read;
      },
    };
  });
}

/*
 * Place the seat and the mount's material supports on a common clock.
 */
export namespace sitCarried {
  /*
   * Place one authored posture at a local second.
   */
  export type Pose = (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture;

  /*
   * Prepare the frame changes from the seat's initial placement. A floor goal
   * stays in the world. A named footrest carries its foot after landing, with
   * the minimum-jerk approach of Flash and Hogan (1985) taking it from its
   * starting frame to the part's own frame over the free interval.
   * Parameter context: The sit's start and props.
   * Parameter seat: The seat, read where its carrier stands at the sit's start.
   * Parameter duration: The plan's length, seconds.
   * Parameter contacts: The mount's explicit ground and carrier contact windows.
   * Returns: The frame change shared by preparation and the displayed posture.
   */
  export function prepare(
    context: SitCarriedContext,
    seat: IAutoMovieMotionHumanSeated.ISeat,
    duration: number,
    contacts?: readonly IAutoMovieMotionHumanContactWindow[],
  ): Pose {
    if (seat.carrier === undefined) return (posture) => posture;
    const read: IAutoMovieMotionHumanPropReader = context.prop(seat.carrier);
    const origin: IAutoMovieRigidTransform = read.frame(context.offset);
    const carry: ReturnType<typeof prepareCarryHumanPosture> =
      prepareCarryHumanPosture(origin);
    const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      origin.rotation,
    );
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function named(
      id: string,
    ): (
      film: number,
      fallback: IAutoMovieQuaternion,
    ) => IAutoMovieRigidTransform | undefined {
      if (read.prepareSite !== undefined) return read.prepareSite(id);
      const at:
        | ReturnType<NonNullable<IAutoMovieMotionHumanProp["point"]>>
        | undefined = read.prop.point?.(id);
      return (
        film: number,
        fallback: IAutoMovieQuaternion,
      ): IAutoMovieRigidTransform | undefined => {
        const point: IAutoMovieMotionHumanProp.IPlacedPoint | undefined = at?.(
          film,
          read.state?.(film) ?? {},
        );
        return point === undefined
          ? undefined
          : { position: point.point, rotation: point.rotation ?? fallback };
      };
    }
    const seatId: string | undefined = seat.point;
    const seatAt: ReturnType<typeof named> | undefined =
      seatId === undefined ? undefined : named(seatId);
    const began: IAutoMovieVector3 | undefined = seatAt?.(
      context.offset,
      origin.rotation,
    )?.position;
    const seatOffset: IAutoMovieVector3 | undefined =
      began === undefined
        ? undefined
        : AutoMovieEngineVector3.subtract(began, origin.position);
    const feet: readonly IFootSupport[] =
      contacts === undefined
        ? []
        : (["left", "right"] as const).map((side): IFootSupport => {
            const windows = contacts.filter(
              (window) =>
                window.kind === "plant" && window.part === `${side}Foot`,
            );
            const ground = windows.filter(
              (window) => window.support.kind === "ground",
            );
            const window = windows.find(
              (item) =>
                item.support.kind === "prop" &&
                item.support.point !== undefined,
            );
            const id: string | undefined =
              window?.support.kind === "prop"
                ? window.support.point
                : undefined;
            const footAt: ReturnType<typeof named> | undefined =
              id === undefined ? undefined : named(id);
            const frame: IAutoMovieRigidTransform | undefined = footAt?.(
              context.offset,
              origin.rotation,
            );
            const floor: IAutoMovieMotionHumanContactWindow | undefined =
              ground.find((item) => item.start === 0);
            return {
              side,
              grounded: prepareGroundWindows(ground, duration),
              ...(window === undefined ||
              footAt === undefined ||
              frame === undefined
                ? {}
                : {
                    part: {
                      at: footAt,
                      position: frame.position,
                      inverse: AutoMovieEngineQuaternion.inverse(
                        frame.rotation,
                      ),
                      fromFloor: floor !== undefined,
                      release: (floor?.end ?? 0) * duration,
                      bearing: window.start * duration,
                    },
                  }),
            };
          });
    return (source, t) => {
      const clamped: number = Math.min(duration, Math.max(0, t));
      const film: number = context.offset + clamped;
      const now: IAutoMovieRigidTransform = read.frame(film);
      const posture: IAutoMovieMotionHumanPosture = carry(source)(now);
      for (const { side, grounded, part } of feet) {
        const left: boolean = side === "left";
        const raw: IAutoMovieHumanLimbGoal | undefined = left
          ? source.limbs.leftLeg
          : source.limbs.rightLeg;
        const rigid: IAutoMovieHumanLimbGoal | undefined = left
          ? posture.limbs.leftLeg
          : posture.limbs.rightLeg;
        if (raw === undefined || rigid === undefined) continue;
        if (grounded(clamped)) {
          if (left) posture.limbs.leftLeg = raw;
          else posture.limbs.rightLeg = raw;
          continue;
        }
        if (part === undefined || clamped < part.release) continue;
        const target: IAutoMovieRigidTransform | undefined = part.at(
          film,
          now.rotation,
        );
        if (target === undefined) continue;
        const bearing: boolean = clamped >= part.bearing;
        const fromWorld: boolean = part.fromFloor && !bearing;
        const approach: IAutoMovieHumanLimbGoal = fromWorld ? raw : rigid;
        const ratio: number = bearing
          ? 1
          : share((clamped - part.release) / (part.bearing - part.release));
        const delta: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          target.rotation,
          part.inverse,
        );
        const rest: IAutoMovieVector3 = target.position;
        const foothold: IAutoMovieVector3 = part.position;
        const point: IAutoMovieVector3 = placed(
          raw.point,
          rest,
          foothold,
          delta,
        );
        const rotation: IAutoMovieQuaternion | undefined =
          raw.rotation === undefined
            ? undefined
            : AutoMovieEngineQuaternion.multiply(delta, raw.rotation);
        const carriedGoal: IAutoMovieHumanLimbGoal = {
          ...rigid,
          point: bearing
            ? point
            : AutoMovieEngineVector3.prepareLerp(approach.point, point)(ratio),
          bend: bearing
            ? placed(raw.bend, rest, foothold, delta)
            : fromWorld
              ? AutoMovieEngineVector3.prepareLerp(raw.bend, rigid.bend)(ratio)
              : rigid.bend,
          ...(rotation === undefined || approach.rotation === undefined
            ? {}
            : {
                rotation: bearing
                  ? rotation
                  : AutoMovieEngineQuaternion.prepareSlerp(
                      approach.rotation,
                      rotation,
                    )(ratio),
              }),
        };
        if (left) posture.limbs.leftLeg = carriedGoal;
        else posture.limbs.rightLeg = carriedGoal;
      }
      const moved: IAutoMovieVector3 | undefined =
        seatOffset === undefined || seatAt === undefined
          ? undefined
          : seatAt(film, now.rotation)?.position;
      if (seatOffset === undefined || moved === undefined) return posture;
      const carried: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        now.position,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(now.rotation, turned),
          seatOffset,
        ),
      );
      return {
        ...posture,
        root: AutoMovieEngineVector3.add(
          posture.root,
          AutoMovieEngineVector3.subtract(moved, carried),
        ),
      };
    };
  }
}

/*
 * A point of the seat's initial frame carried to the footrest's frame: the
 * footrest's place plus the turn of the footrest since the start applied to its
 * offset from the starting foothold.
 */
function placed(
  value: IAutoMovieVector3,
  rest: IAutoMovieVector3,
  foothold: IAutoMovieVector3,
  delta: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    rest,
    AutoMovieEngineQuaternion.rotateVector(
      delta,
      AutoMovieEngineVector3.subtract(value, foothold),
    ),
  );
}

/*
 * Prepare a foot's floor windows on the action clock, each holding its start
 * and not its end; a window that reaches the action's end holds the last
 * instant, which the reader reaches by its clamp. Once starts are ordered, a
 * window whose end does not advance is covered by an earlier one.
 */
function prepareGroundWindows(
  windows: readonly IAutoMovieMotionHumanContactWindow[],
  duration: number,
): (t: number) => boolean {
  const ordered: IGroundWindow[] = windows
    .map(
      (window: IAutoMovieMotionHumanContactWindow): IGroundWindow => ({
        start: window.start * duration,
        end: window.end * duration >= duration ? Infinity : window.end * duration,
      }),
    )
    .filter((window: IGroundWindow): boolean => window.start < window.end)
    .sort((a: IGroundWindow, b: IGroundWindow): number => a.start - b.start);
  const reaching: IGroundWindow[] = [];
  for (const window of ordered) {
    const last: IGroundWindow | undefined = reaching[reaching.length - 1];
    if (last === undefined || window.end > last.end) reaching.push(window);
  }
  if (reaching.length <= 1) {
    const only: IGroundWindow | undefined = reaching[0];
    return (t: number): boolean =>
      only !== undefined && t >= only.start && t < only.end;
  }
  function endAt(index: number): number {
    return reaching[index]!.end;
  }
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(reaching.length, endAt);
  return (t: number): boolean => {
    const window: IGroundWindow | undefined = reaching[firstAfter(t)];
    return window !== undefined && t >= window.start;
  };
}

interface IGroundWindow {
  start: number;
  end: number;
}

/*
 * The context of the seat's carrier and film clock.
 */
type SitCarriedContext = Pick<
  IAutoMovieMotionHumanActionContext,
  "prop" | "offset"
>;

/*
 * A foot's ground windows and its optional part-relative approach and rest.
 */
interface IFootSupport {
  /*
   * The side of the leg the support holds.
   */
  side: AutoMovieHumanSide;

  /*
   * Windows in which the leg keeps its original world goal on the floor.
   */
  grounded: (t: number) => boolean;

  /*
   * The moving footrest, when the seat names one that supplies a frame.
   */
  part?: IFootSupport.IPart;
}

/** Named shapes of `IFootSupport`. */
namespace IFootSupport {
  export interface IPart {
    /*
     * The reader of the prop's affordance, at a film second and the rotation
     * that stands for a frame without one.
     */
    at: (
      film: number,
      fallback: IAutoMovieQuaternion,
    ) => IAutoMovieRigidTransform | undefined;

    /*
     * The foothold where the mount starts, world metres.
     */
    position: IAutoMovieVector3;

    /*
     * The inverse rotation of the starting foothold.
     */
    inverse: IAutoMovieQuaternion;

    /*
     * Whether the free approach starts in a world floor plant.
     */
    fromFloor: boolean;

    /*
     * The second the foot leaves its starting support.
     */
    release: number;

    /*
     * The second the foot lands on the foothold.
     */
    bearing: number;
  }
}
