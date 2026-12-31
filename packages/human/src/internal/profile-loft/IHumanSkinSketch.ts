import type { AutoMovieVector3Tuple } from "@automovie/interface";
import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import type { IHumanLimbTube } from "./limb/IHumanLimbTube";

/**
 * A sketched part of a person's skin, in millimetres: left, up and forward. A
 * paired part is drawn as a left one. The right one of a person whose sides differ
 * has a name that ends in `.right`, and is drawn in the mirror.
 */
export interface IHumanSkinSketch extends AutoMovieGeometryLoftAssembly.ISketch {
  /** Ordered left-half bearings in degrees, from the back to the front. */
  readonly bearings?: readonly number[];
  /** Measured arm stations on the upper joint and outer deltoid. */
  readonly deltoid?: readonly [acromion: number, crest: number];
  /** Bearings of the arm columns at the fitted wrist, in degrees. */
  readonly wristBearings?: readonly number[];
  /** Last exposed forearm station before the projected palm, in arm coordinates. */
  readonly wristEnd?: number;
  /** Palm tapes in the continuous coordinates of the combined arm and hand rows. */
  readonly palmStations?: { readonly wrist: number; readonly knuckle: number };
  /** Fitted leg places indexed by the form's original stations, including the tibial tuberosity. */
  readonly legStations?: Readonly<Record<number, number>>;
  /** Inferior patellar pole where it lies between the knee tape and the tibial tuberosity. */
  readonly lowerPatella?: number;
  /** Centre on the fitted host and angular half width, in left-source degrees before reflection. */
  readonly relief?: { readonly place: number; readonly bearing: number; readonly width: number };
  /** Inner and outer strip limits per lid ray in fractional source columns. */
  readonly lidJoin?: readonly { readonly inner: number; readonly outer: number }[];
  /** Measured eye joint in the drawing frame, independent of socket wall edits. */
  readonly socketCentre?: AutoMovieVector3Tuple;
  /** Source ear bearing of the helix crest at each longitudinal station. */
  readonly helixTurns?: readonly number[];
  /** Unburied fit and transported neck frame during construction. */
  readonly profile?: Pick<IHumanLimbTube, "at" | "reach" | "tapes"> &
    Partial<Pick<IHumanLimbTube, "frame" | "placeOf" | "mound">> & {
      /** Fitted trunk meridians at both ends of the upright tape, in bones and degrees. */
      readonly bustTape?: {
        readonly place: number;
        readonly turn: number;
        readonly side: { readonly place: number; readonly turn: number };
      };
      /** Palm at a combined arm station and fractional sketch column, in millimetres. */
      readonly palmAt?: (place: number, column: number) => AutoMovieVector3Tuple;
    };
  /** Interphalangeal joints and the measured girth ring in digit stations. */
  readonly digitStations?: { readonly joints: readonly number[]; readonly girth?: number };
  /** Nail bank and plate addresses in the digit's longitudinal and angular coordinates. */
  readonly nail?: {
    readonly places: readonly number[];
    readonly turns: readonly (readonly number[])[];
  };
  /** Measured place of the sternal notch in bones, before the assembly gives the turn its shared address. */
  readonly suprasternale?: number;
  /** Centre of the fitted neck rays at a trunk station, in millimetres, before shoulder seating. */
  readonly neckCentre?: (place: number) => AutoMovieVector3Tuple;
  /** Half the breadth of the part where it joins its neighbour. A part without it gives no measure to a join. */
  readonly half?: number;
}
