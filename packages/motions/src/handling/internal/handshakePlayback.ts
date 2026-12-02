import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrehension,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import type { HumanPrehension } from "./HumanPrehension";

/*
 * Sample the reach, held handshake and withdrawal by their actual events.
 */
export function handshakePlayback(track: ITrack): IHandshakePlaybackResult {
  const {
    body,
    side,
    base,
    reach,
    shake,
    back,
    duration,
    release,
    clasp,
    fingers,
    reference,
    out,
    home,
    shapeAt,
    returnShape,
    amplitude,
    frequency,
  } = track;
  const radiansPerSecond: number = 2 * Math.PI * frequency;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, side);
  /*
   * The hand transport and grip strength at the requested second.
   */
  interface IHandMotion {
    wrist: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    digits: IAutoMovieMotionHumanPosture["joints"];
    /*
     * Absent through contact, when the fully anchored grip owns the arm.
     */
    weight?: number;
  }
  /*
   * One phase evaluates its own transport, not the other phases.
   */
  type HandAt = (t: number) => IHandMotion;
  const reaching: HandAt = (t: number): IHandMotion => ({
    wrist: out.wrist(t),
    rotation: out.turn(t),
    digits: shapeAt(t / reach),
    ...(t >= reach ? {} : { weight: share(t / reach) }),
  });
  const pump: HandAt = (t: number): IHandMotion => {
    const sinceReach: number = t - reach;
    const lift: number =
      amplitude *
      Math.sin(radiansPerSecond * sinceReach) *
      Math.sin((Math.PI * sinceReach) / shake) ** 2;
    return {
      wrist: { ...clasp.point, y: clasp.point.y + lift },
      rotation: clasp.rotation,
      digits: fingers,
    };
  };
  const returning: HandAt = (t: number): IHandMotion => {
    const sinceShake: number = t - reach - shake;
    const weight: number = share(sinceShake / back);
    return {
      wrist: home.wrist(sinceShake),
      rotation: home.turn(sinceShake),
      digits: returnShape(weight),
      weight: Math.max(0, 1 - weight),
    };
  };
  /*
   * Apply a phase on the actual base at the requested instant.
   */
  const write =
    (read: HandAt): IAutoMovieMotionHumanActionPlan["posture"] =>
    (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = base.posture(
        t,
        projection,
        evaluation,
      );
      const { wrist, rotation, digits, weight }: IHandMotion = read(t);
      const arm: IAutoMovieHumanLimbGoal = {
        point: wrist,
        rotation,
        bend: hang(posture),
        ...(weight === undefined
          ? { planted: true, reference: reference }
          : { reference: { ...reference, weight } }),
      };
      return {
        ...posture,
        joints: { ...posture.joints, ...digits },
        limbs:
          side === "left"
            ? { ...posture.limbs, leftArm: arm }
            : { ...posture.limbs, rightArm: arm },
      };
    };
  const approach: IAutoMovieMotionHumanActionPlan["posture"] = write(reaching);
  const shakeAt: IAutoMovieMotionHumanActionPlan["posture"] = write(pump);
  const withdraw: IAutoMovieMotionHumanActionPlan["posture"] = write(returning);
  return {
    posture: (
      time,
      projection,
      evaluation,
    ): IAutoMovieMotionHumanPosture => {
      const t: number = Math.min(duration, Math.max(0, time));
      const read: typeof approach =
        t <= reach ? approach : t <= release ? shakeAt : withdraw;
      return read(t, projection, evaluation);
    },
    phases: [
      {
        start: 0,
        end: reach,
        sample: (...args) => ({ posture: approach(...args) }),
      },
      {
        start: reach,
        end: release,
        sample: (...args) => ({ posture: shakeAt(...args) }),
      },
      {
        start: release,
        end: duration,
        sample: (...args) => ({ posture: withdraw(...args) }),
      },
    ],
  };
}
/*
 * The physical clasp, its three transport windows and the base the hand rides.
 */
interface ITrack {
  body: IAutoMovieMotionHumanBody;
  side: AutoMovieHumanSide;
  base: IAutoMovieMotionHumanActionPlan;
  reach: number;
  shake: number;
  back: number;
  duration: number;
  release: number;
  clasp: IAutoMovieMotionHumanHand.IWrist;
  fingers: IAutoMovieMotionHumanPosture["joints"];
  reference: IAutoMovieHumanLimbReference;
  out: IAutoMovieMotionHumanPrehension.ITransport;
  home: IAutoMovieMotionHumanPrehension.ITransport;
  shapeAt: ReturnType<typeof HumanPrehension.prepareShape>;
  returnShape: ReturnType<typeof HumanPrehension.prepareShape>;
  amplitude: number;
  frequency: number;
}

/*
 * The record of `IHandshakePlaybackResult`'s site.
 */
type IHandshakePlaybackResult = {
  posture: IAutoMovieMotionHumanActionPlan["posture"];
  phases: readonly IAutoMovieMotionHumanPlayback.IPhase[];
};
