import type { IDetailForm } from "./IDetailForm";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";

/** A round solid whose two rims are rounded by a share of its radius, less than half its height. */
export function easedRound(rim: number): IDetailForm.Dress {
  const center = difference<never>(1, rim);
  return {
    type: "finish",
    unit: "x",
    bodies: [{
      form: {
        type: "turned",
        axis: "y",
        meridian: [
          { center: [center, [0, rim]], radius: rim, from: -90, to: 0 },
          { center: [center, [1, scaled<never>(-1, rim)]], radius: rim, from: 0, to: 90 },
        ],
      },
    }],
  };
}
