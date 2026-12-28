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
import { declareKitchenSinkPart } from "../../../internal/part-templates/interior/declareKitchenSinkPart";
import { SANITARY_BANDS } from "../../../internal/plumbing-fixtures/SANITARY_BANDS";
import { SANITARY_COLORS } from "../../../internal/plumbing-fixtures/SANITARY_COLORS";
import { SANITARY_UNITS } from "../../../internal/plumbing-fixtures/SANITARY_UNITS";
import type { SanitaryDimension } from "../../../internal/plumbing-fixtures/SanitaryDimension";
import { createKitchenSinkArchetype } from "../../../internal/plumbing-fixtures/createKitchenSinkArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";
import type { AutoMovieArchetypeWashbasin } from "./AutoMovieArchetypeWashbasin";

/** A kitchen sink: a worktop on its cabinet, a bowl hung in it and a mixer tap. */
export namespace AutoMovieArchetypeKitchenSink {
  /**
   * A single bowl flush in a worktop on a cabinet, with a mixer on the deck behind
   * it.
   *
   * It stands on the floor about the origin, its back at `Z = -depth / 2`, as a
   * counter of `AutoMovieArchetypeTable` does, so the two stand side by side. The
   * mixer is the washbasin's, and so is the `stream` with its channel `pouring`.
   *
   * @param params The scene identifier and any dimensions to fix.
   * @param seed Resolves unspecified values.
   * @returns The fixture declaration.
   */
  export function create(
    params: AutoMovieArchetypeKitchenSink.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKitchenSink.Affordance,
    SanitaryDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createKitchenSinkArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.sanitary,
    );
  }

  /**
   * The affordance ids:
   *
   * - `edge`: the worktop's front edge, a ledge as long as the worktop with `+Y` up,
   *   where hands rest or a person leans.
   * - `bowl`: the opening of the bowl at the worktop's height, an unrotated surface
   *   frame at its middle, where hands and dishes are washed.
   * - `tap`, `lift`, `mouth`: the mixer's lever turned and lifted and its mouth, as
   *   `AutoMovieArchetypeWashbasin` names them.
   */
  export type Affordance = AutoMovieArchetypeWashbasin.Affordance;

  /** The dimensions of the published bowl, worktop and mixer. */
  export type Published = AutoMovieArchetypeWashbasin.Published | "rim";

  /** The dimensions no sheet gives, which the author always states. */
  export type Authored =
    | Exclude<AutoMovieArchetypeWashbasin.Authored, "rim">
    | "knee"
    | "panel"
    | "worktop";

  /** The dimensions, metres, degrees and kilograms. */
  export type Dimension = Published | Authored | "leverLift" | "leverTurn";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SANITARY_UNITS;

  /** The published figures and ranges of a kitchen sink. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = SANITARY_BANDS.kitchenSink;

  /** What has a color of its own. */
  export type Colored = "bowl" | "cabinet" | "fittings" | "lever" | "worktop";

  /** The authored colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    bowl: SANITARY_COLORS.bowl,
    cabinet: SANITARY_COLORS.cabinet,
    fittings: SANITARY_COLORS.fittings,
    lever: SANITARY_COLORS.lever,
    worktop: SANITARY_COLORS.worktop,
  };

  /** The author's measures and an optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Published, number>>,
      Record<Authored, number> {
    location?: IAutoMovieCompilerLocation;
    /**
     * `published`, when absent, is the sink, the worktop and the mixer of the read
     * sheets. `specimen` is one the author measured, who then states every dimension.
     */
    source?: "published" | "specimen";
    /** The lever's turn to either side, degrees; 50 when absent. */
    leverTurn?: number;
    /** The lever's lift from closed to full flow, degrees; 39 when absent. */
    leverLift?: number;
    /** The water that leaves the spout. Absent, nothing pours. */
    stream?: AutoMovieArchetypeWashbasin.IStream;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** A unique scene identifier; `sink` when absent. */
    id?: string;
  }

  /** Reference installation measurements in metres and kilograms. */
  export const REFERENCE = {
    mass: 45,
    floorThickness: 0.0015,
    worktop: 0.04,
    panel: 0.018,
    knee: 0.05,
    tapDiameter: 0.04,
    spoutDiameter: 0.02,
    leverWidth: 0.015,
    leverHeight: 0.012,
    leverDepth: 0.09,
  } as const;

  /** What a kitchen sink part is made to: any size over {@link REFERENCE} and {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Its mass when empty, kilograms. */
    readonly mass?: number;

    /** The water that leaves the spout. Absent, nothing pours and there is no `pouring`. */
    readonly stream?: AutoMovieArchetypeMixer.IStream;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a kitchen sink as a part whose controls, ports and sites carry the names of
   * {@link Affordance}, with the site `leverGrip` on the lever. Its `base` port is on the floor
   * under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKitchenSinkPart(params);
  }
}
