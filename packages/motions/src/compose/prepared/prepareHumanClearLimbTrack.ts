import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readPreparedRotation } from "../../perform/internal/readPreparedRotation";
import { readPreparedVector } from "../../perform/internal/readPreparedVector";
import { HUMAN_KEY_FINEST } from "./HUMAN_KEY_FINEST";
import type { IHumanBeneathLimbKey } from "./IHumanBeneathLimbKey";
import type { IHumanClearLimbKeys } from "./IHumanClearLimbKeys";
import { certifyHumanLimb } from "./certifyHumanLimb";
import { prepareHumanBeneathLimbTrack } from "./prepareHumanBeneathLimbTrack";

/*
 * A limb track over the body beneath that is certified clear of that body
 * between its keys, never only at them. Where the certificate fails, a key is
 * placed on the path at that second and fitted there, which takes the nearest
 * clear swivel; a failure closer to a key than a key's finest span is refused
 * (evaluation.md, "Curves between keys").
 */
export function prepareHumanClearLimbTrack(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanClearLimbKeys,
): IAutoMovieMotionHumanPreparedLimb {
  if (props.weight !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "weight",
      value: props.weight,
      reason: "a limb blended by a weight is on no path a certificate can bound",
      fix: "key the limb from where the body beneath holds it, and drop the weight",
    });
  const keys: IHumanBeneathLimbKey[] = [...props.keys];
  for (;;) {
    const track: IAutoMovieMotionHumanPreparedLimb =
      prepareHumanBeneathLimbTrack(context, { ...props, keys });
    const seconds: number | undefined = certifyHumanLimb(context, {
      track,
      ...(props.input === undefined ? {} : { input: props.input }),
      speeds: props.speeds ?? [],
      touches: props.touches ?? [],
      from: keys[0]!.time,
      to: keys[keys.length - 1]!.time,
    });
    if (seconds === undefined) return track;
    const after: number = keys.findIndex(
      (key: IHumanBeneathLimbKey): boolean => key.time > seconds,
    );
    if (
      seconds - keys[after - 1]!.time < HUMAN_KEY_FINEST ||
      keys[after]!.time - seconds < HUMAN_KEY_FINEST
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: `keys[${props.keys.findIndex((key: IHumanBeneathLimbKey): boolean => key.time > seconds)}]`,
        value: seconds,
        feasible: {
          kind: "range",
          minimum: HUMAN_KEY_FINEST,
          maximum: null,
          unit: "s",
        },
        reason: `the ${props.limb} is not certified clear of the body at ${seconds.toFixed(3)} s, with no room for a key there`,
        fix: "pass a key farther from the body, take the limb more slowly, or name the bones it touches",
      });
    keys.splice(after, 0, {
      type: "pass",
      time: seconds,
      point: readPreparedVector(track.position, seconds),
      rotation: readPreparedRotation(track.rotation, seconds),
    });
  }
}
