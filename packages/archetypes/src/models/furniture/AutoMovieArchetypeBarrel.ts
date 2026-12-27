import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { MATERIAL_DENSITIES } from "../../internal/authored-measures/MATERIAL_DENSITIES";
import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../internal/fixture-detail/FIXTURE_DETAILS";
import { BARREL_BANDS } from "../../internal/furniture-geometry/BARREL_BANDS";
import { BARREL_DRUMS } from "../../internal/furniture-geometry/BARREL_DRUMS";
import { BARREL_UNITS } from "../../internal/furniture-geometry/BARREL_UNITS";
import { BARREL_WALLS } from "../../internal/furniture-geometry/BARREL_WALLS";
import { createBarrelArchetype } from "../../internal/furniture-geometry/createBarrelArchetype";
import { declareBarrelPart } from "../../internal/part-templates/furniture/declareBarrelPart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Constructs an upright steel drum or beer keg, empty or filled, with two rim grips. */
export namespace AutoMovieArchetypeBarrel {
  /**
   * Build an upright closed barrel with its axis along model `+Y`, a thin wall
   * under two heads.
   *
   * The steel drum is 22.5 inches across and its chosen drawing supplies height
   * and mass together. The keg uses measured tare and drawing tolerances.
   *
   * @param params Kind, optional drum model, scene ID and applicable fixed
   *   values. The ID defaults to `barrel`.
   * @param seed Selects a drawing or samples the keg tolerances.
   * @returns A barrel declaration.
   */
  export function create(
    params: AutoMovieArchetypeBarrel.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBarrel.Affordance,
    AutoMovieArchetypeBarrel.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createBarrelArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.barrel,
    );
  }

  /**
   * The kinds of barrel:
   *
   * - `steelDrum`: a 55 gallon steel drum.
   * - `keg`: a 50 litre keg.
   */
  export type Kind = "steelDrum" | "keg";

  /** Barrel kinds accepted by `create`. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    steelDrum: true,
    keg: true,
  });

  /**
   * `leftGrip` and `rightGrip` lie on the top rim at `+X` and `-X` with outward grip
   * normals. `top` is the upward stacking surface.
   */
  export type Affordance = "leftGrip" | "rightGrip" | "top";

  /**
   * Outside diameter and height in metres, the empty `mass` and the contents'
   * `load` in kilograms.
   */
  export type Dimension = "diameter" | "height" | "mass" | "load";

  /** Metres for diameter and height, kilograms for both masses. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BARREL_UNITS;

  /** Pipeline Packaging drawing IDs for the tight-head and open-head drums. */
  export type Drum = keyof typeof BARREL_DRUMS.steelDrum;

  /**
   * Paired heights and masses from DWG20459 and DWG20443.
   */
  export const DRUMS: Readonly<
    Partial<
      Record<
        Kind,
        Readonly<Record<Drum, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = BARREL_DRUMS;

  /**
   * Barrel kind, optional scene ID, steel drum model and applicable finite
   * dimensions.
   */
  export type IParams = AutoMovieArchetypeDetail.IOptions & {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    diameter?: number;
    height?: number;

    /**
     * `published`, the read drawings, when absent; a `specimen` is a barrel whose
     * `diameter`, `height` and empty `mass` the author states.
     */
    sizes?: "published" | "specimen";

    /** Thickness of the wall and heads, metres; that of `WALLS` when absent. */
    wall?: number;

    /** Colour of the barrel, as `#rrggbb`; its kind's when absent. */
    color?: string;

    /** What the barrel holds; empty when absent. */
    contents?: IContents;
  } & (
    | { kind: "steelDrum"; model?: Drum; mass?: number }
    | { kind: "keg"; model?: never; mass: number }
  );

  /**
   * What stands in a barrel. It stays level however the barrel tilts, and the channel
   * `filling` adds to it, from -1 to 1, as a share of the hollow. Its weight goes with it, so
   * the model's own mass is that of the empty barrel.
   */
  export interface IContents {
    /** Its mass, kilograms. */
    mass: number;

    /** How high it stands over the lower head, metres; the whole inside when absent. */
    depth?: number;

    /** Its colour, as `#rrggbb`, where a cut shows it; that of the barrel when absent. */
    color?: string;
  }

  /** Wall thickness by kind where the author states none, metres. */
  export const WALLS: Readonly<Record<Kind, number>> = BARREL_WALLS;

  /**
   * The steel drum's fixed diameter and the keg's diameter and height
   * ranges.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = BARREL_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in kilograms. */
  export const REFERENCE = {
    steelDrum: {},
    keg: { mass: 12 },
  } as const;

  /** What a barrel part is made to: a listed barrel and any size over its published one. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<"diameter" | "height" | "wall", IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Default `steelDrum`. */
    readonly kind?: Kind;

    /** The listed drum, which gives a steel drum its height and mass. Default `DWG20459`. */
    readonly model?: Drum;

    /** Mass of the empty barrel, kilograms. */
    readonly mass?: number;

    /** What stands in it, fixed to it; empty when absent. */
    readonly contents?: IPartContents;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** What stands in a barrel part. */
  export interface IPartContents {
    /** Its mass, kilograms, beside that of the barrel. */
    readonly mass: number;

    /** How high it stands over the lower head, metres; the whole inside when absent. */
    readonly depth?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** What it is made of. Default `polyethylene`. */
    readonly material?: keyof typeof MATERIAL_DENSITIES;
  }

  /**
   * Declare a barrel as a part whose ports and sites carry the names of {@link Affordance}.
   * Its `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBarrelPart(params);
  }
}
