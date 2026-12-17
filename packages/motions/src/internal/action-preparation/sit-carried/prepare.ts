import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSeated,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCarryHumanPosture } from "../../body-kinematics/prepareCarryHumanPosture";
import { readSupportObservation } from "../../carrier-support/readSupportObservation";
import type { IFootSupport } from "./IFootSupport";
import type { Pose as SitCarriedPose } from "./Pose";
import type { SitCarriedContext } from "./SitCarriedContext";
import { prepareCarriedSite } from "./prepareCarriedSite";
import { prepareGroundWindows } from "./prepareGroundWindows";

/**
 * Prepare the frame changes from the seat's initial placement. A floor goal
 * stays in the world. A named footrest carries its foot after landing, with
 * the minimum-jerk approach of Flash and Hogan (1985) taking it from its
 * starting frame to the part's own frame over the free interval.
 * Parameter context: The sit's start and props.
 * Parameter seat: The seat, read where its carrier stands at the sit's start.
 * Parameter duration: The plan's length, seconds.
 * Parameter contacts: The mount's explicit ground and carrier contact windows.
 * Parameter anchored: A fixed seated key whose caller places the pelvis
 * directly on the live seat after carrying the feet.
 * Returns: The frame change shared by preparation and the displayed posture.
 */
export function prepare(
  context: SitCarriedContext,
  seat: IAutoMovieMotionHumanSeated.ISeat,
  duration: number,
  contacts?: readonly IAutoMovieMotionHumanContactWindow[],
  anchored?: IAutoMovieMotionHumanPosture,
): SitCarriedPose {
  if (seat.carrier === undefined) return (posture) => posture;
  const read: IAutoMovieMotionHumanPropReader = context.prop(seat.carrier);
  const origin: IAutoMovieRigidTransform = read.frame(context.offset);
  const carry: ReturnType<typeof prepareCarryHumanPosture> =
    prepareCarryHumanPosture(origin);
  const held: ReturnType<typeof carry> | undefined =
    anchored === undefined ? undefined : carry(anchored);
  const turned: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    origin.rotation,
  );
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  function named(
    id: string,
  ): (
    film: number,
    carrier: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform | undefined {
    const site: ReturnType<typeof prepareCarriedSite> = prepareCarriedSite(
      read,
      id,
    );
    if (site !== undefined)
      return (
        film: number,
        carrier: IAutoMovieRigidTransform,
      ): IAutoMovieRigidTransform | undefined =>
        readSupportObservation(context, site(film, carrier)) ?? undefined;
    const at:
      | ReturnType<NonNullable<IAutoMovieMotionHumanProp["point"]>>
      | undefined = read.prop.point?.(id);
    return (
      film: number,
      carrier: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform | undefined => {
      const point: IAutoMovieMotionHumanProp.IPlacedPoint | undefined = at?.(
        film,
        read.state?.(film) ?? {},
      );
      return point === undefined
        ? undefined
        : {
            position: point.point,
            rotation: point.rotation ?? carrier.rotation,
          };
    };
  }
  const seatId: string | undefined = seat.point;
  const seatAt: ReturnType<typeof named> | undefined =
    seatId === undefined ? undefined : named(seatId);
  const began: IAutoMovieVector3 | undefined = seatAt?.(
    context.offset,
    origin,
  )?.position;
  const seatOffset: IAutoMovieVector3 | undefined =
    began === undefined
      ? undefined
      : AutoMovieCoreVector3.subtract(began, origin.position);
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
            origin,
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
                    inverse: AutoMovieCoreQuaternion.inverse(
                      frame.rotation,
                    ),
                    fromFloor: floor !== undefined,
                    release: (floor?.end ?? 0) * duration,
                    bearing: window.start * duration,
                  },
                }),
          };
        });
  return (source, t, sample) => {
    const clamped: number = Math.min(duration, Math.max(0, t));
    const film: number = context.offset + clamped;
    const now: IAutoMovieRigidTransform = sample === undefined
      ? read.frame(film)
      : (sample.frame ??= read.frame(film));
    const posture: IAutoMovieMotionHumanPosture =
      source === anchored && held !== undefined
        ? held(now)
        : carry(source)(now);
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
      const target: IAutoMovieRigidTransform | undefined = part.at(film, now);
      if (target === undefined) continue;
      const bearing: boolean = clamped >= part.bearing;
      const fromWorld: boolean = part.fromFloor && !bearing;
      const approach: IAutoMovieHumanLimbGoal = fromWorld ? raw : rigid;
      const ratio: number = bearing
        ? 1
        : share((clamped - part.release) / (part.bearing - part.release));
      const delta: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        target.rotation,
        part.inverse,
      );
      const foothold: IAutoMovieVector3 = part.position;
      // The foothold's offset turned by the change of the support's turn and
      // set on the support's place: one rigid placement.
      const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
        AutoMovieCoreRigidTransform.preparePoint({
          position: target.position,
          rotation: delta,
        });
      const point: IAutoMovieVector3 = place(
        AutoMovieCoreVector3.subtract(raw.point, foothold),
      );
      const rotation: IAutoMovieQuaternion | undefined =
        raw.rotation === undefined
          ? undefined
          : AutoMovieCoreQuaternion.multiply(delta, raw.rotation);
      const carriedGoal: IAutoMovieHumanLimbGoal = {
        ...rigid,
        point: bearing
          ? point
          : AutoMovieCoreVector3.prepareLerp(approach.point, point)(ratio),
        bend: bearing
          ? place(AutoMovieCoreVector3.subtract(raw.bend, foothold))
          : fromWorld
            ? AutoMovieCoreVector3.prepareLerp(raw.bend, rigid.bend)(ratio)
            : rigid.bend,
        ...(rotation === undefined || approach.rotation === undefined
          ? {}
          : {
              rotation: bearing
                ? rotation
                : AutoMovieCoreQuaternion.prepareSlerp(
                    approach.rotation,
                    rotation,
                  )(ratio),
            }),
      };
      if (left) posture.limbs.leftLeg = carriedGoal;
      else posture.limbs.rightLeg = carriedGoal;
    }
    // The seat anchor replaces the whole root frame. The rigid root above
    // remains its fallback when the live site has no displayed frame.
    if (source === anchored) return posture;
    const moved: IAutoMovieVector3 | undefined =
      seatOffset === undefined || seatAt === undefined
        ? undefined
        : seatAt(film, now)?.position;
    if (seatOffset === undefined || moved === undefined) return posture;
    const carried: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      now.position,
      AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.multiply(now.rotation, turned),
        seatOffset,
      ),
    );
    return {
      ...posture,
      root: AutoMovieCoreVector3.add(
        posture.root,
        AutoMovieCoreVector3.subtract(moved, carried),
      ),
    };
  };
}
