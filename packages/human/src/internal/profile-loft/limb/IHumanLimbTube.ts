import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbRest } from "./IHumanLimbRest";

/** Skin of one person's trunk or limb in the space of the joints, in millimetres. */
export interface IHumanLimbTube {
  readonly reach: IHumanLimbForm.IReach;
  /** Mean radius of the skin where the limb joins the trunk, which sizes the join. */
  readonly girdle: number;
  /** Mean radius of the skin at the upper tip end when it differs from `girdle` (e.g. neck on trunk). */
  readonly tipGirdle?: number;
  /** Section at a place in bones. */
  frame(place: number): IHumanRigFrame;
  /** Skin at a place, in a direction in degrees. */
  at(place: number, direction: number): AutoMovieVector3Tuple;
  /** Breadth of a trunk over its ribs at a place, without the breasts and the muscles beside them. */
  readonly ribs?: (place: number) => number;
  /** How far the breasts stand out of the ribs at a place, in a direction in degrees. */
  readonly bust?: (place: number, direction: number) => number;
  /** Places of the sections whose tapes lie square to the bone, upwards from the first end. */
  readonly tapes?: readonly number[];
  /** Where the fit of its sections came to rest. */
  readonly rest?: IHumanLimbRest;
  /** Place whose section holds a point, or null beyond the ends. */
  placeOf(point: AutoMovieVector3Tuple): number | null;
  /** Direction of a point round the bones at its place, in degrees, and its unit way out from them. */
  bearing(
    point: AutoMovieVector3Tuple,
    place: number,
  ): { readonly direction: number; readonly out: AutoMovieVector3Tuple };
  /** Signed radial gap. A carried section can also read the surface and the centre of the measured ray. */
  over(point: AutoMovieVector3Tuple, place: number, contact?: (skin: AutoMovieVector3Tuple, middle?: AutoMovieVector3Tuple) => void): number;
}
