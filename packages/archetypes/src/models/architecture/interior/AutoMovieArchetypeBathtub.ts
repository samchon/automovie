import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareBathtubPart } from "../../../internal/part-templates/interior/declareBathtubPart";
import { SANITARY_BANDS } from "../../../internal/plumbing-fixtures/SANITARY_BANDS";
import { SANITARY_COLORS } from "../../../internal/plumbing-fixtures/SANITARY_COLORS";
import { SANITARY_UNITS } from "../../../internal/plumbing-fixtures/SANITARY_UNITS";
import type { SanitaryDimension } from "../../../internal/plumbing-fixtures/SanitaryDimension";
import { createBathtubArchetype } from "../../../internal/plumbing-fixtures/createBathtubArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A bath built in between walls, with an apron and a well to sit in. */
export namespace AutoMovieArchetypeBathtub {
  /**
   * A wall-backed bathtub with a front rim and a well floor.
   *
   * The well's floor and front rim retain their measured support locations. A
   * separate room control supplies the plumbing action. The fixture is centred
   * on X, with its back at Z = 0 and its front towards +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The fixture declaration.
   */
  export function create(
    params: AutoMovieArchetypeBathtub.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBathtub.Affordance,
    SanitaryDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createBathtubArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.sanitary,
    );
  }

  /**
   * The affordance ids. The bath stands against the wall at `Z = 0`, its length
   * along `X` and its apron, the front wall, on `+Z`:
   *
   * - `edge`: the apron top's outer edge at the `edge` height, a ledge the bath's
   *   `length` long with `+Y` up and `+X` along it, where a hand steadies the
   *   bather and which a step in or out clears.
   * - `top`: the apron's top face at rim height, an unrotated surface frame at
   *   its middle, the bath's `length` along `X` by the apron's thickness along
   *   `Z`, where a bather sits to swing the legs over.
   * - `bottom`: the well's floor at its centre, `waterDepth` below the rim, an
   *   unrotated surface frame `wellLength` along `X` by `wellWidth` along `Z`,
   *   where the bather stands.
   * - `seat`: the bather's seat on the well's floor, the back against the `-X`
   *   end wall and facing `+X`, its front edge at the well's middle. It is the
   *   well's width wide and half its length deep, and its back rises to the
   *   rim.
   * - `backrest`: the inner face of the `-X` end wall from the floor to the rim,
   *   a surface whose `+Y` points out along `+X`, framed halfway up, the well's
   *   width across, where the bather leans back.
   */
  export type Affordance =
    | "bottom"
    | "edge"
    | "top"
    | "seat"
    | "backrest";

  /** The dimensions, metres and kilograms. */
  export type Dimension =
    | "length"
    | "mass"
    | "rim"
    | "waterDepth"
    | "wellDepth"
    | "wellLength"
    | "wellWidth"
    | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SANITARY_UNITS;

  /** The published figures of a recessed bath. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = SANITARY_BANDS.bathtub;

  /** What has a color of its own. */
  export type Colored = "body";

  /** The authored colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: SANITARY_COLORS.body,
  };

  /** The numeric overrides and optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    /**
     * `published`, when absent, is the bath of the read sheet. `specimen` is one
     * the author measured, who then states every dimension.
     */
    source?: "published" | "specimen";
    /** Rim to well floor, including freeboard above the overflow. */
    wellDepth: number;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }

  /** Reference well depth in metres. */
  export const REFERENCE = { wellDepth: 0.28 } as const;

  /** What a bath part is made to: any size over {@link REFERENCE} and the middle of {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<Dimension, "mass" | "waterDepth">,
          IAutoMovieModelDeclaration.IBind<number, string>
        >
      >
    > {
    /** Its mass when empty, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a bath as a part whose ports and sites carry the names of {@link Affordance}. Its
   * `base` port is on the floor in the middle of its back edge.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBathtubPart(params);
  }
}
