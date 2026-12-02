import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { seated } from "./seated";
import { prepareSeatedLumbarTransfer } from "./seatedLumbarTransfer";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { prepareHumanTrunkPoseIncline } from "../../compose/internal/humanTrunkPoseIncline";
import { prepareHumanTrunkPosePelvisLimit } from "../../compose/internal/humanTrunkPosePelvisLimit";

/*
 * Prepare a sit's descent: the seat socket travels back on the caller's
 * balanced share and down from `down` to `contact`, the heading turns over
 * `across`, and the trunk flexes to its peak by `flexed` and holds it until the
 * seat takes the weight at `contact`, then settles with the seated back's joint
 * additions by `descent` (Kralj, Jaeger and Munih 1990). The root follows from
 * the socket and the trunk's pitch, and the planted legs lower it where they
 * cannot reach their feet.
 * Parameter props: The body, the socket's start and goal, the timing in seconds and
 * the leg writer.
 * Returns: A posture reader at a second and a back share, optionally borrowing
 * one synchronous FK source for the hip reading of its lowering.
 */
export function prepareSitLowering(
  props: IProps,
): (
  t: number,
  back: number,
) => IAutoMovieMotionHumanPosture {
  const {
    body,
    descent,
    contact,
    across,
    down,
    flexed,
    peak,
    start,
    goal,
    final,
    feet,
  }: IProps = props;
  // Each bone the final back adds to, with the angles the standing posture
  // gives it and the angles added, all fixed.
  const finish: IFinish[] = (
    Object.entries(final.joints) as [
      AutoMovieHumanoidBone,
      readonly [number, number, number],
    ][]
  ).map(
    ([bone, added]: [
      AutoMovieHumanoidBone,
      readonly [number, number, number],
    ]): IFinish => ({
      bone,
      was: props.joints[bone] ?? [0, 0, 0],
      added,
    }),
  );
  const delta: IAutoMovieVector3 = {
    x: goal.x - start.x,
    y: goal.y - start.y,
    z: goal.z - start.z,
  };
  const downDuration: number = contact - down;
  const settleDuration: number = descent - contact;
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const pelvisLimit: ReturnType<typeof prepareHumanTrunkPosePelvisLimit> =
    prepareHumanTrunkPosePelvisLimit(body);
  const lumbar: ReturnType<typeof prepareSeatedLumbarTransfer> =
    prepareSeatedLumbarTransfer(body);
  const rootOf: ReturnType<typeof seated.prepareRoot> =
    seated.prepareRoot(body);
  // The posture at a time and a back share, the chest giving `transfer` of
  // flexion back to the spine as the thighs come under the leaning trunk.
  function posed(
    t: number,
    back: number,
    transfer: number,
  ): IAutoMovieMotionHumanPosture {
    const turned: number = share(t / across);
    const lowered: number = share((t - down) / downDuration);
    const socket: IAutoMovieVector3 = {
      x: start.x + delta.x * back,
      y: start.y + delta.y * lowered,
      z: start.z + delta.z * back,
    };

    // The trunk flexes to its peak and holds it until the seat takes the
    // weight, then settles into the seated back (Kralj, Jaeger and Munih 1990).
    const settle: number = share((t - contact) / settleDuration);
    const pitch: number =
      t < contact
        ? peak * share(t / flexed)
        : peak + (final.pitch - peak) * settle;
    const yaw: number = props.yaw + props.turn * turned;
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...props.joints };
    for (const { bone, was, added } of finish)
      joints[bone] = [
        was[0] + added[0] * settle,
        was[1] + added[1] * settle,
        was[2] + added[2] * settle,
      ];
    const tilt: ReturnType<ReturnType<typeof prepareHumanTrunkPoseIncline>> =
      incline(
        joints,
        pitch,
        pelvisLimit(rootOf(socket, { yaw, pitch: 0, roll: 0 }), yaw, feet),
      );
    const root: IAutoMovieVector3 = rootOf(socket, {
      yaw,
      pitch: tilt.pitch,
      roll: 0,
    });
    // On approach the thighs come under the leaning trunk. The chest
    // takes only their impending overlap, giving the flexion back as the
    // seated back settles. This leaves the pelvis and both supports fixed.
    const moved: number = transfer * lowered * (1 - settle);
    if (moved > 0) {
      const spine: NonNullable<typeof joints.spine> = tilt.joints.spine ?? [
        0, 0, 0,
      ];
      const chest: NonNullable<typeof joints.chest> = tilt.joints.chest ?? [
        0, 0, 0,
      ];
      tilt.joints.spine = [spine[0] - moved, spine[1], spine[2]];
      tilt.joints.chest = [chest[0] + moved, chest[1], chest[2]];
    }
    return lower(
      {
        root,
        yaw,
        pitch: tilt.pitch,
        roll: 0,
        joints: tilt.joints,
        limbs: props.legs(root, yaw, t),
      },
    );
  }
  // The transfer is read off the posture at contact, before any is given.
  const transfer: number = lumbar(posed(contact, 1, 0));
  return (t: number, back: number): IAutoMovieMotionHumanPosture =>
    posed(t, back, transfer);
}

/*
 * One bone the final back adds to.
 */
interface IFinish {
  bone: AutoMovieHumanoidBone;
  was: readonly [number, number, number];
  added: readonly [number, number, number];
}

/*
 * The record of `IPropsFinal`'s site.
 */
type IPropsFinal = {
  pitch: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
};

/*
 * The sitting law's unchanged entry, target and descent geometry.
 */
interface IProps {
  /*
   * The body whose socket and planted legs are read.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * Initial heading, degrees about world +Y.
   */
  yaw: number;

  /*
   * The sitting law's admitted heading change, degrees.
   */
  turn: number;

  /*
   * Seconds the descent takes, when the back has settled.
   */
  descent: number;

  /*
   * Time when the seat starts bearing, seconds; the back settles from it to
   * `descent`.
   */
  contact: number;

  /*
   * Seconds over which the socket travels back and the heading turns.
   */
  across: number;

  /*
   * Time when the socket starts down, seconds; it reaches the seat at
   * `contact`.
   */
  down: number;

  /*
   * Time when the trunk reaches its peak flexion, seconds.
   */
  flexed: number;

  /*
   * Peak trunk inclination, degrees.
   */
  peak: number;

  /*
   * Initial seat-socket point, world metres.
   */
  start: IAutoMovieVector3;

  /*
   * Final seat-socket point, world metres.
   */
  goal: IAutoMovieVector3;

  /*
   * Direct standing angles before the final-back additions.
   */
  joints: IAutoMovieMotionHumanPosture["joints"];

  /*
   * Final back inclination and additive clinical joint angles, degrees.
   */
  final: IPropsFinal;

  /*
   * Both original planted ankle points used by the pelvis limit, world metres.
   */
  feet: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /*
   * Actual current leg goals, including the sitting law's crossed-foot trajectory.
   */
  legs(
    root: IAutoMovieVector3,
    yaw: number,
    t: number,
  ): IAutoMovieMotionHumanPosture["limbs"];
}
