import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { roundedOutline } from "../device-parts/roundedOutline";
import type { IDeviceEdgeButton } from "./IDeviceEdgeButton";

/**
 * The front view of an upright case about its middle, with rounded corners and
 * the recesses its edge keys need.
 *
 * @param corner Radius of its corners, of the case's width.
 * @param keys The keys in its edges.
 */
export function deviceOutline(
  corner: number,
  keys?: Readonly<
    Partial<Record<"x-min" | "x-max" | "y-max", IDeviceEdgeButton>>
  >,
): readonly IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  Dimension
>[] {
  const width = quantity<Dimension>("width");
  const [upperRight, upperLeft, lowerLeft, lowerRight] = roundedOutline<Dimension>(
    width,
    quantity<Dimension>("height"),
    scaled(corner, width),
  );
  return [
    upperRight!,
    ...(keys?.["y-max"]?.notch ?? []),
    upperLeft!,
    ...(keys?.["x-min"]?.notch ?? []),
    lowerLeft!,
    lowerRight!,
    ...(keys?.["x-max"]?.notch ?? []),
  ];
}

type Dimension = AutoMovieArchetypeDevice.Dimension;
