import type { Joints } from "./Joints";
import { FLAT } from "./FLAT";

/** The upper arms flared out by `abduction`, the hands laid flat. */
export function flared(abduction: number): Joints {
  return {
    ...FLAT,
    leftUpperArm: { abduction },
    rightUpperArm: { abduction },
  };
}
