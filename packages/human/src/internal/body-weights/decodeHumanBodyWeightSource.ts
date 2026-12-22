import { decodeHumanTableBytes } from "../table-bytes/decodeHumanTableBytes";
import type { IHumanBodyWeightRows } from "./IHumanBodyWeightRows";
import type { IHumanBodyWeightSource } from "./IHumanBodyWeightSource";
import type { IHumanBodyWeightTemplate } from "./IHumanBodyWeightTemplate";
import { foldHumanBodyWeightRows } from "./foldHumanBodyWeightRows";

/** Decode a base64-encoded body weight source. */
export function decodeHumanBodyWeightSource(
  source: IHumanBodyWeightSource,
): IHumanBodyWeightTemplate {
  const joints: IHumanBodyWeightRows = {
    starts: new Uint32Array(decodeHumanTableBytes(source.starts).buffer),
    slots: decodeHumanTableBytes(source.slots),
    weights: new Float32Array(decodeHumanTableBytes(source.weights).buffer),
  };
  return {
    positions: new Float32Array(decodeHumanTableBytes(source.positions).buffer),
    indices: Array.from(
      new Uint16Array(decodeHumanTableBytes(source.indices).buffer),
    ),
    joints,
    ...foldHumanBodyWeightRows(
      joints,
      source.joints.map((joint: IHumanBodyWeightSource.IJoint): number =>
        source.palette.indexOf(joint.carrier),
      ),
    ),
  };
}
