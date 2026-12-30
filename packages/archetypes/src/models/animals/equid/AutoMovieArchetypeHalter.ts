import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { HALTER_BUILD } from "../../../internal/tack/HALTER_BUILD";
import { HALTER_COLORS } from "../../../internal/tack/HALTER_COLORS";
import { declareHalter } from "../../../internal/tack/declareHalter";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareHalterPart } from "../../../internal/animal-parts/declareHalterPart";

/** A halter fitted to one equid's head. */
export namespace AutoMovieArchetypeHalter {
  /**
   * A halter: a crown loop behind the poll, a noseband loop round the nose and
   * a cheek strap down each side between them.
   *
   * The halter stands in its head's own frame, the frame its `seat` names: the
   * origin at the poll, `+Y` along the head from the poll to the nose, `+X` to
   * the animal's left. Each loop is four flat straps round a square that just
   * clears the head's radius. A halter is sized to its horse: Schockemöhle's
   * Fremont lists an 11.5 in noseband and 27 in crown for a full horse, a cob's
   * smaller. `grip` is the crown's top, where a hand carries the halter. `open`
   * unbuckles the crown on the animal's left and turns its top strap back, so the
   * halter goes on over the nose. Its own sizes are `build`. High `detail` folds the
   * edges of its rigid straps and frames the buckle.
   *
   * @param head The head it is fitted to: the head capsule's length from poll
   *   to nose and its radius, metres, with the optional model id.
   * @param params Source location and optional model id.
   * @returns The head-sized halter declaration.
   */
  /** Fit a halter from a single combined head-and-options record. */
  export function create(
    fit: AutoMovieArchetypeHalter.IHead & AutoMovieArchetypeHalter.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHalter.Affordance,
    AutoMovieArchetypeHalter.Dimension
  >;

  /** Fit a halter from a separately supplied head record and options. */
  export function create(
    head: AutoMovieArchetypeHalter.IHead,
    params: AutoMovieArchetypeHalter.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHalter.Affordance,
    AutoMovieArchetypeHalter.Dimension
  >;

  export function create(
    head: AutoMovieArchetypeHalter.IHead & AutoMovieArchetypeHalter.IParams,
    params?: AutoMovieArchetypeHalter.IParams | number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHalter.Affordance,
    AutoMovieArchetypeHalter.Dimension
  > {
    return declareHalter(
      head,
      typeof params === "object" && params !== null ? params : head,
    );
  }

  /**
   * The contacts: `grip`, the crown's top a hand carries it by; `seat`, the
   * halter's own head frame, laid on the horse's `headgear`; `open`, the crown's
   * top strap on its hinge, in degrees from buckled.
   */
  export type Affordance = "grip" | "seat" | "open";

  /** What the halter is made of. */
  export interface IBuild {
    /** A strap's width and thickness, metres. */
    width: number;
    thickness: number;
    /** The noseband's place from the poll, a share of the head's length. */
    noseband: number;
    /** The buckle on the crown, metres along, across and out of its strap. */
    buckle: { length: number; width: number; thickness: number };
    /** How far the unbuckled crown turns back, degrees. */
    open: number;
    /** Kilograms. */
    mass: number;
  }

  /** The stock sizes. They are estimates that an author can state over. */
  export const BUILD: Readonly<IBuild> = HALTER_BUILD;

  /** The parts that have a color of their own: all straps, and the crown's buckle. */
  export type Colored = "strap" | "buckle";

  /** The authored colors of a halter whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = HALTER_COLORS;

  /** The measures a halter is fitted to, metres. */
  export type Dimension = keyof IHead | "width" | "loopLength" | "halfWidth";

  /** The head a halter is fitted to. */
  export interface IHead {
    /** The head capsule's length from poll to nose, metres. */
    length: number;

    /** The head capsule's radius, metres. */
    radius: number;
  }

  /** The model's scene id and its own sizes. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    readonly location?: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `halter` when absent. */
    id?: string;

    /** Sizes in place of those of `BUILD`. */
    build?: Partial<IBuild>;

    /** Measured leather or webbing of the straps; rigid when absent. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Reference horse head measurements in metres. */
  export const REFERENCE = { length: 0.55, radius: 0.11 } as const;

  /** Parameters for the pure declarative halter part template. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly radius?: PartMeasure;
    readonly strapWidth?: PartMeasure;
    readonly strapThickness?: PartMeasure;
    readonly openAngle?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable equid halter assembly with hinged unbuckling crown (`open`). */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHalterPart(params);
  }
}
