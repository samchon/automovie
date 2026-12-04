import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSeated,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { prepareHumanFramePoint } from "../../internal/reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { seatedHandsThighs } from "./seatedHandsThighs";

/*
 * The geometry every seat law shares: where on a seat the body's seat socket
 * rests, the root that puts it there under a trunk pitch, whether a seat suits
 * the body, and the hands resting on the thighs.
 *
 * A seat is given as the sitting surface's frame the way an
 * `IAutoMovieAffordance` of kind `seat` states it: a world point at the middle
 * of the front edge, the heading the sitter faces, an optional depth back from
 * the edge and an optional backrest height. Sitting brings the body's `seat`
 * socket (under the ischial tuberosities) onto the seat; everything else
 * follows by inverse kinematics and the trunk's pitch.
 *
 * The socket rests `thigh - 0.05 m` behind the edge, corrected by the socket's
 * own offset from the hip joints, so with a level thigh the knee stands 5 cm
 * ahead of the front edge and the thigh is supported almost to the knee
 * (provisional clearance; seating standards keep the seat shorter than the
 * buttock-to-popliteal length); a shallower seat moves the socket forward to 2
 * cm inside its depth.
 *
 * A seat is sat on with both feet on the floor when its height above the floor
 * under the feet (the ground, or the floor of a prop they stand on, as a
 * boat's) lies within 0.8 to 1.2 of the popliteal height, the ratio the
 * campaign sets: a lower seat needs more trunk flexion and a longer rise
 * (Janssen, Bussmann and Stam 2002, Phys Ther 82:866) and is refused. A higher
 * one is a high seat: a bar stool, a saddle, a wall. The feet leave the floor
 * for its rests or hang, and the body gets onto it by a step up or a swing of a
 * leg. The popliteal height is the knee joint's height less the thigh's radius,
 * where the thigh's underside meets a level seat.
 */
export namespace seated {
  /*
   * What the popliteal height reads of a body.
   */
  export interface IPopliteal {
    /*
     * The ankle height, the shank and the thigh's radius, metres.
     */
    measure: Pick<
      IAutoMovieBodyMeasure,
      "ankleHeight" | "shank" | "thighRadius"
    >;
  }

  /*
   * Seat heights as shares of the popliteal height that are sat on with both
   * feet on the floor. Below the band a seat is refused; above it the seat is a
   * high one (high).
   */
  export const RATIO: readonly [number, number] = [0.8, 1.2];

  /*
   * Whether a seated entry sits on a high seat with a foot off the floor, as a
   * bar stool or a saddle is sat on: the socket stands above the band and a
   * foot is unplanted or its ankle stands more than half the thigh's radius
   * above its standing height over the floor.
   * Parameter body: The body.
   * Returns: From the seated entry, its seat socket (world metres) and the
   * floor's height under the feet (world metres), whether the body is perched,
   * so it gets off rather than rising or edging over its feet.
   */
  export function preparePerched(
    body: IAutoMovieMotionHumanBody,
  ): (
    entry: IAutoMovieMotionHumanEntryState,
    socket: IAutoMovieVector3,
    under: number,
  ) => boolean {
    const height: number = popliteal(body);
    const ankleHeight: number = body.measure.ankleHeight;
    const off: number = OFF_FLOOR * body.measure.thighRadius;
    return (
      entry: IAutoMovieMotionHumanEntryState,
      socket: IAutoMovieVector3,
      under: number,
    ): boolean =>
      (socket.y - under) / height > RATIO[1] &&
      (!entry.feet.left.planted ||
        entry.feet.left.ankle.y > under + ankleHeight + off ||
        !entry.feet.right.planted ||
        entry.feet.right.ankle.y > under + ankleHeight + off);
  }

  /*
   * Whether a seat is a high one for a body: above the band, so the feet cannot
   * stay on the floor and the body gets onto it by a step up or a swing of a
   * leg, then sits with the feet on its rests or hanging, as on a bar stool, a
   * saddle or a wall.
   * Parameter body: The body.
   * Parameter seat: The seat.
   * Parameter under: The floor's height under the feet, world metres; the ground's
   * 0 when absent.
   * Returns: Whether the seat is above the band.
   */
  export function high(
    body: seated.IPopliteal,
    seat: Pick<IAutoMovieMotionHumanSeated.ISeat, "at">,
    under: number = 0,
  ): boolean {
    return ratio(body, seat, under) > RATIO[1];
  }

  /*
   * The seat height's share of the popliteal height, the height measured from
   * the floor the feet stand on (floor).
   * Parameter body: The body.
   * Parameter seat: The seat.
   * Parameter under: The floor's height under the feet, world metres; the ground's
   * 0 when absent.
   * Returns: The ratio.
   */
  export function ratio(
    body: seated.IPopliteal,
    seat: Pick<IAutoMovieMotionHumanSeated.ISeat, "at">,
    under: number = 0,
  ): number {
    return (seat.at.y - under) / popliteal(body);
  }

  /*
   * Refuse a seat too low to sit on from standing, naming the least height. A
   * fixed working seat is judged by physical reach; its sitting surface must
   * stand above the feet's floor. An ordinary seat uses the height band.
   * Parameter body: The body.
   * Parameter seat: The seat.
   * Parameter under: The floor's height under the feet, world metres; the ground's
   * 0 when absent.
   * When the seat lies below its appropriate height
   * range.
   */
  export function check(
    body: IPopliteal,
    seat: IAutoMovieMotionHumanSeated.ISeat,
    under: number = 0,
  ): void {
    const r: number = ratio(body, seat, under);
    const working: boolean = seat.workingSeat === true;
    const least: number = working ? under : under + RATIO[0] * popliteal(body);
    if (working ? seat.at.y <= least : seat.at.y < least)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "seat",
        value: seat.at.y,
        feasible: {
          kind: "range",
          minimum: least,
          maximum: null,
          unit: "m",
        },
        reason: working
          ? "The working seat must be above the floor that supports the feet"
          : `A seat ${(seat.at.y - under).toFixed(3)} m high is ${r.toFixed(2)} of this body's popliteal height; seats from ${(least - under).toFixed(3)} m up suit it`,
        fix: working
          ? "put the working seat above its floor"
          : "use a seat whose height suits this body",
      });
  }

  /*
   * Where the seat socket goes when seated, world metres: back from the front
   * edge as the class comment states, and raised above the surface by however
   * far the thighs' undersides hang below the socket at rest, since a seated
   * body bears on whichever is lower, the ischial tuberosities or the backs of
   * the thighs, and neither may sink into the seat.
   * Parameter body: The body.
   * Parameter seat: The seat.
   * Returns: The socket's seated point.
   */
  export function point(
    body: IRest & {
      measure: Pick<
        IAutoMovieMotionHumanBody["measure"],
        "thigh" | "thighRadius"
      >;
    },
    seat: IAutoMovieMotionHumanSeated.ISeat,
  ): IAutoMovieVector3 {
    const socket: IAutoMovieVector3 = offset(body);
    const hipJoint: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
    let back: number = body.measure.thigh - KNEE_CLEAR + hipJoint.z - socket.z;
    if (seat.depth !== undefined)
      back = Math.min(back, seat.depth - DEPTH_CLEAR);
    const lift: number = Math.max(
      0,
      socket.y - (hipJoint.y - body.measure.thighRadius),
    );
    // On a tipped or tilted seat, as a saddle on a grade, the place lies along the surface.
    if (seat.pitch !== undefined || seat.roll !== undefined)
      return AutoMovieEngineVector3.add(
        seat.at,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading({
            yaw: seat.yaw,
            pitch: seat.pitch ?? 0,
            roll: seat.roll ?? 0,
          }),
          { x: 0, y: lift, z: -back },
        ),
      );
    return prepareHumanFramePoint({ origin: seat.at, yaw: seat.yaw })({
      x: 0,
      y: lift,
      z: -back,
    });
  }

  /*
   * The seat socket's offset from the root at rest, metres.
   * Parameter body: The body.
   * Returns: The offset.
   */
  export function offset(body: IRest): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      body.rest[AutoMovieEngineBoneIndex.hips]!,
      body.surfaces.sockets.seat.point,
    );
  }

  /*
   * The root that puts the seat socket on a point under a heading and pitch.
   * Parameter body: The body.
   * Returns: From where the socket goes (world metres) and the heading (yaw,
   * pitch and roll, degrees), the root.
   */
  export function prepareRoot(
    body: IRest,
  ): (
    at: IAutoMovieVector3,
    heading: Pick<IAutoMovieMotionHumanPosture, RootHeading>,
  ) => IAutoMovieVector3 {
    const socket: IAutoMovieVector3 = offset(body);
    return (
      at: IAutoMovieVector3,
      heading: Pick<IAutoMovieMotionHumanPosture, RootHeading>,
    ): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(
        at,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(heading),
          socket,
        ),
      );
  }

  /*
   * The world seat socket of a posture.
   * Parameter body: The body.
   * Returns: From the posture, the socket in world metres.
   */
  export function prepareSocket(
    body: IRest,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
    const socket: IAutoMovieVector3 = offset(body);
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(posture),
          socket,
        ),
      );
  }

  /*
   * How far a palm lying on its thigh lies slid along it, metres
   * (`seatedHandsThighs.prepareEntered`): the rest a previous action left, as the
   * action that bears on it reads it.
   * Parameter body: The body.
   * Parameter pose: The resolved pose.
   * Returns: From the hand, the slide.
   */
  export function prepareEntered(
    body: IAutoMovieMotionHumanBody,
    pose: IAutoMoviePose,
  ): (side: AutoMovieHumanSide) => number {
    const bones: IAutoMovieResolvedBones = preparePoseBones(body)(pose);
    const left: ReturnType<typeof seatedHandsThighs.prepareEntered> =
      seatedHandsThighs.prepareEntered(body, "left");
    const right: ReturnType<typeof seatedHandsThighs.prepareEntered> =
      seatedHandsThighs.prepareEntered(body, "right");
    return (side: AutoMovieHumanSide): number =>
      (side === "left" ? left : right)(bones);
  }

  /*
   * The popliteal height at rest, metres: the floor to the underside of the
   * thigh just behind the knee, the knee joint's height less the thigh's
   * radius, the height a seat is measured against (seated anthropometry,
   * ANSI/HFES 100-2007).
   * Parameter body: The body.
   * Returns: Metres.
   */
  export function popliteal(body: seated.IPopliteal): number {
    return (
      body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius
    );
  }

  /*
   * How far the knee stands ahead of the front edge with a level thigh, metres
   * (provisional clearance, as the namespace states).
   */
  const KNEE_CLEAR: number = 0.05;

  /*
   * How far inside a shallow seat's depth the socket stays, metres
   * (provisional, as the namespace states).
   */
  const DEPTH_CLEAR: number = 0.02;

  /*
   * How far above its standing height an ankle stands off the floor: half the
   * thigh's radius, as a share of it (provisional).
   */
  const OFF_FLOOR: number = 0.5;
}

/*
 * The alternatives of `RootHeading`'s site.
 */
type RootHeading = "yaw" | "pitch" | "roll";

/*
 * What the seat socket's place reads of a body: its rest and its surfaces.
 */
type IRest = Pick<IAutoMovieMotionHumanBody, "rest" | "surfaces">;
