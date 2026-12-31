import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { UMBRELLA_BUILD } from "../../../internal/handheld-accessories/UMBRELLA_BUILD";
import { UMBRELLA_COLORS } from "../../../internal/handheld-accessories/UMBRELLA_COLORS";
import { UMBRELLA_MODELS } from "../../../internal/handheld-accessories/UMBRELLA_MODELS";
import { UMBRELLA_UNITS } from "../../../internal/handheld-accessories/UMBRELLA_UNITS";
import { createUmbrellaArchetype } from "../../../internal/handheld-accessories/createUmbrellaArchetype";
import { declareUmbrellaPart } from "../../../internal/household-parts/declareUmbrellaPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeUmbrellaRunner } from "./AutoMovieArchetypeUmbrellaRunner";

/** Declares a stick umbrella, open or closed. */
export namespace AutoMovieArchetypeUmbrella {
  /**
   * A stick umbrella, open over the head or closed and carried.
   *
   * It stands along `+Y` from the bottom of its handle at the origin to the
   * ferrule's tip at its closed length. `grip` is the straight handle a hand
   * closes round, taken from `-Z`. Its ribs hang from the notch below the ferrule
   * and carry the cloth between them. The `runner` slides on the shaft and swings
   * them through their stretchers (`AutoMovieArchetypeUmbrellaRunner`), so an act
   * opens and closes it.
   *
   * `open` chooses how it rests: furled, with the runner sliding up to open it, or
   * open, with the runner sliding down to close it. An umbrella that rests open
   * has the site `canopy` at its notch, facing up, where the rain falls. One that
   * rests furled has none, since a site keeps one size while the joints move. A
   * folding umbrella is not made: no maker read gives its shaft's open length.
   *
   * @param params Source location, open state, model or own sizes, build and
   *   handle grip diameter.
   * @param seed The seed that picks the model when omitted.
   * @returns The umbrella declaration.
   */
  export function create(
    params: AutoMovieArchetypeUmbrella.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeUmbrella.Affordance> {
    const { detail, ...physical } = params;
    return dressModel(
      createUmbrellaArchetype(physical, seed),
      detail,
      FITTING_DETAILS.umbrella,
    );
  }

  /** Estimated radius of the shaft, metres. */
  export const SHAFT: number = UMBRELLA_BUILD.shaftRadius;

  /**
   * The handle's length, metres: the 120 mm CCOHS recommends for a tool handle
   * (https://www.ccohs.ca/oshanswers/ergonomics/handtools/tooldesign.html).
   */
  export const HANDLE: number = UMBRELLA_BUILD.handle;

  /** How an umbrella is built that states nothing else. */
  export const BUILD: Readonly<IBuild> = UMBRELLA_BUILD;

  /**
   * What of an umbrella has a color of its own:
   *
   * - `handle`: the handle.
   * - `metal`: the shaft, the ferrule, the runner and the stretchers.
   * - `rib`: the ribs.
   * - `canopy`: the cloth.
   */
  export type Colored = "handle" | "metal" | "rib" | "canopy";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = UMBRELLA_COLORS;

  /**
   * The affordance ids:
   *
   * - `grip`: the handle, taken from `-Z`.
   * - `canopy`: the canopy's top, facing up, on an umbrella that rests open.
   * - `runner`: the runner, sliding along the shaft to open or close it.
   * - `rib<n>`: each rib's hinge at the top notch, following the runner.
   */
  export type Affordance =
    | "grip"
    | "canopy"
    | AutoMovieArchetypeUmbrellaRunner.Affordance;

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: closed, handle to ferrule.
   * - `canopy`: the open canopy's diameter.
   * - `gripDiameter`: the handle's.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "canopy" | "gripDiameter" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = UMBRELLA_UNITS;

  /**
   * The parameters: source location, whether it rests open, its model or its own
   * length, canopy and mass, its build and the authored grip diameter.
   */
  export interface IParams
    extends Partial<Record<Dimension, number>>, AutoMovieArchetypeDetail.IOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Handle grip diameter, metres. */
    gripDiameter: number;

    /** Whether the umbrella rests open; furled otherwise. Its runner moves it. */
    open: boolean;

    /**
     * One of BLUNT's models, or `specimen` for the author's own `length`, `canopy`
     * and `mass`. Absent, the seed draws one of BLUNT's, or the specimen where all
     * three are stated.
     */
    model?: Model;

    /** What differs from {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; `umbrella` when absent. */
    id?: string;
  }

  /** How an umbrella is made, in metres unless stated. */
  export interface IBuild {
    /** Length of the handle. */
    handle: number;

    /** Radius of the shaft. */
    shaftRadius: number;

    /** How far the shaft's tip stands above the notch; 0 for none. */
    ferrule: number;

    /** Radius of that tip. */
    ferruleRadius: number;

    /** Height of the runner. */
    runner: number;

    /** Radius of the runner, and of the ring on which the ribs are hinged. */
    runnerRadius: number;

    /** How many ribs carry the cloth, 3 or more. */
    ribs: number;

    /** Side of a rib's square section. */
    ribThickness: number;

    /** How far an open rib stands from hanging, degrees. */
    opening: number;

    /** Where a stretcher meets its rib, as a share of the rib from the notch. */
    stretcherAt: number;

    /** Length of a stretcher, as a share of the rib's. */
    stretcher: number;

    /** Radius of a stretcher. */
    stretcherRadius: number;
  }

  /** A model's read figures, by dimension. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * BLUNT's stick umbrellas read, and the author's own:
   *
   * - `classic`: the Classic, 84 cm long with a 120 cm canopy, 660 g.
   * - `exec`: the Exec, 95.5 cm long with a 138 cm canopy, 910 g.
   * - `specimen`: any other, whose length, canopy and mass the author states.
   */
  export type Model = keyof typeof UMBRELLA_MODELS | "specimen";

  /**
   * Each read model whole: closed length, open canopy and mass,
   * the Classic's 84 cm, 120 cm and 660 g and the Exec's 95.5 cm, 138 cm and
   * 910 g (BLUNT model comparison,
   * https://bluntumbrellas.com/pages/compare-model).
   */
  export const MODELS: Readonly<Record<Exclude<Model, "specimen">, Figures>> =
    UMBRELLA_MODELS;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Exclude<Model, "specimen">>({
      classic: true,
      exec: true,
    }),
  } as const;

  /**
   * Reference handle grip diameter and resting state, for display and for
   * callers without a measured umbrella handle.
   */
  export const REFERENCE: Readonly<Pick<IParams, "gripDiameter" | "open">> = {
    gripDiameter: 0.035,
    open: false,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, resting state, build, sizes and mass of an umbrella. */
  export interface IPartParams {
    /** Which of {@link MODELS} it is; `classic` when absent. */
    readonly model?: Exclude<Model, "specimen">;

    /** Whether it rests open; furled when absent. */
    readonly open?: boolean;

    /** From the handle's bottom to the ferrule's tip, metres. */
    readonly length?: PartMeasure;

    /** Diameter of the open canopy, metres. */
    readonly canopy?: number;

    /** Diameter of the handle, metres. */
    readonly gripDiameter?: PartMeasure;

    /** What differs from {@link BUILD}. Its ribs open by less than 90 degrees. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, a whole one of {@link MODELS} has its own and any other one weighs by its materials, without its cloth. */
    readonly kg?: number;
  }

  /**
   * Declare a stick umbrella upright on its handle, furled or open.
   *
   * `runner` slides along the shaft, up to open a furled umbrella and down to close an open
   * one. Each `rib<n>` follows it through its stretcher, and the cloth follows the ribs. The
   * `grip` is the handle, taken from `-Z`. One that rests open has the site `canopy` on its
   * top, where the rain falls.
   *
   * @param params The model, how it rests and what differs from its sizes and build.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareUmbrellaPart(params, MODELS, REFERENCE, BUILD);
  }
}
