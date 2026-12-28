import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "./IObjectPart";

type Measure = IObjectPart.Measure;

/**
 * The outline of a rectangle about its own middle with its corners cut off, for an extrusion.
 *
 * @param across Half its width, metres.
 * @param up Half its height, metres.
 * @param corner How much each cut takes of both sides, metres.
 */
export function cutCorners(
  across: Measure,
  up: Measure,
  corner: Measure,
): readonly { readonly x: Measure; readonly y: Measure }[] {
  const [near, low]: readonly [Measure, Measure] = [
    difference<string>(across, corner),
    difference<string>(up, corner),
  ];
  return ([
    [-1, near, -1, up],
    [1, near, -1, up],
    [1, across, -1, low],
    [1, across, 1, low],
    [1, near, 1, up],
    [-1, near, 1, up],
    [-1, across, 1, low],
    [-1, across, -1, low],
  ] as const).map(([right, x, over, y]) => ({
    x: scaled<string>(right, x),
    y: scaled<string>(over, y),
  }));
}
