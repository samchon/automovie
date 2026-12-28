import { difference } from "../authored-measures/difference";
import type { IObjectPart } from "./IObjectPart";
import { product } from "./product";

/** The volume of an upright tube, or of a rod whose inner radius is 0. */
export function tubeVolume(
  outer: IObjectPart.Measure,
  inner: IObjectPart.Measure,
  height: IObjectPart.Measure,
): IObjectPart.Measure {
  return product<string>(
    Math.PI,
    height,
    difference<string>(product<string>(outer, outer), product<string>(inner, inner)),
  );
}
