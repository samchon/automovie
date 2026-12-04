import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import { admitHumanLimbSpeed } from "./admitHumanLimbSpeed";
import { keyHumanLimbPoint } from "../../internal/prepared-tracks/keyHumanLimbPoint";
import { prepareFitHumanLimbKey } from "../../internal/prepared-tracks/prepareFitHumanLimbKey";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanTrackBase } from "../../internal/prepared-tracks/prepareHumanTrackBase";
import { radiansHumanCurve } from "../../internal/prepared-tracks/radiansHumanCurve";

/*
 * A hand's or foot's goals at keys as a limb track: its place and rotation in
 * the world or a live input's frame, and the swivel and twist the limb takes
 * there, so the evaluator closes the limb on the goal's live frame at each
 * sample (fitting.md, "Limbs"; ozz-animation 744eb9d,
 * `include/ozz/animation/runtime/ik_two_bone_job.h`, whose pole and twist the
 * evaluator reads from these curves).
 *
 * Each key is fitted once, from its own pose and goal and never from another
 * key's solution (fitting.md), by the posture package's limb fit
 * (`fitHumanLimb`), whose swivel comes from the goal's pole (`bend`). The
 * swivel and twist are its seed's, the swivel about the limb's root-to-end
 * line in the fit's seed frame (`AutoMovieEngineHingedArmSwivel`), radians.
 * Material contact keys also keep the fitted wrist when the fit re-aimed
 * the wrist to preserve contact through a change in its turn.
 *
 * Swivels are unwrapped along the keys the short way round, as angular key
 * curves are, so the limb turns through the smaller arc between keys. A
 * velocity key declares the place's rate; the rotation, the swivel and the
 * twist pass through it. A prescribed position curve supplies the place
 * between keys.
 *
 * A law with a pace of its own has the track refused where the hand moves
 * faster (`admitHumanLimbSpeed`).
 */
export function prepareHumanLimbTrack(
  props: IHumanLimbTrackKeys,
): IAutoMovieMotionHumanPreparedLimb {
  const fit: ReturnType<typeof prepareFitHumanLimbKey> =
    prepareFitHumanLimbKey(props);
  const fitted: readonly IFitted[] = props.keys.map(
    (key: IHumanLimbKey, index: number): IFitted => {
      const seed: ReturnType<typeof fit> = fit(key, index);
      const laid: IHumanLimbKey =
        seed.wrist === undefined
          ? key
          : {
              ...key,
              goal: {
                ...key.goal,
                point: seed.wrist.position,
                rotation: seed.wrist.rotation,
              },
            };
      return {
        key: laid,
        type: key.type === "stop" ? "stop" : "pass",
        time: key.time,
        rotation: laid.goal.rotation,
        swivel: seed.swivel,
        twist: seed.twist ?? 0,
        ...(seed.wristAngles === undefined ? {} : { wristAngles: seed.wristAngles }),
      };
    },
  );
  const track: IAutoMovieMotionHumanPreparedLimb = {
    type: "limb",
    ...prepareHumanTrackBase(props),
    limb: props.limb,
    ...(props.input === undefined ? {} : { input: props.input }),
    position:
      props.position?.(props.keys) ??
      prepareHumanCurve({
        type: "vector",
        keys: fitted.map(({ key }: IFitted) => keyHumanLimbPoint(key)),
      }),
    rotation: prepareHumanCurve({
      type: "rotation",
      keys: fitted.map(
        ({
          type,
          time,
          rotation,
        }: IFitted): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type,
          time,
          value: rotation,
        }),
      ),
    }),
    ...(fitted.every(({ wristAngles }: IFitted): boolean => wristAngles !== undefined)
      ? {
          wrist: prepareHumanCurve({
            type: "vector",
            keys: fitted.map(({ type, time, wristAngles }: IFitted): AutoMovieEngineMotionKeyCurve.IVectorKey =>
              ({ type, time, value: wristAngles! }),
            ),
          }),
        }
      : {}),
    swivel: radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        angle: true,
        keys: fitted.map(
          ({
            type,
            time,
            swivel,
          }: IFitted): AutoMovieEngineMotionKeyCurve.IKey => ({
            type,
            time,
            value: swivel,
          }),
        ),
      }),
    ),
    twist: radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        keys: fitted.map(
          ({
            type,
            time,
            twist,
          }: IFitted): AutoMovieEngineMotionKeyCurve.IKey => ({
            type,
            time,
            value: twist,
          }),
        ),
      }),
    ),
  };
  if (props.pace !== undefined) admitHumanLimbSpeed(track, props.pace);
  return track;
}

/*
 * A key as the rotation, the swivel and the twist pass through it.
 */
interface IFitted {
  /* The position key, with its fitted wrist when it holds a material point. */
  key: IHumanLimbKey;

  /* Whether they rest there or pass through. */
  type: "stop" | "pass";

  /* Action seconds. */
  time: number;

  /* The hand's or foot's rotation. */
  rotation: IHumanLimbKey["goal"]["rotation"];

  /* The fit's swivel, degrees. */
  swivel: number;

  /* The fit's twist, degrees. */
  twist: number;

  /* Fitted clinical wrist angles, degrees. */
  wristAngles?: IAutoMovieVector3;
}
