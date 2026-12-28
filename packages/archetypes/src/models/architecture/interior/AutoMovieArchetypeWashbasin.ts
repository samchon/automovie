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
import { declareWashbasinPart } from "../../../internal/part-templates/interior/declareWashbasinPart";
import { SANITARY_BANDS } from "../../../internal/plumbing-fixtures/SANITARY_BANDS";
import { SANITARY_COLORS } from "../../../internal/plumbing-fixtures/SANITARY_COLORS";
import { SANITARY_UNITS } from "../../../internal/plumbing-fixtures/SANITARY_UNITS";
import type { SanitaryDimension } from "../../../internal/plumbing-fixtures/SanitaryDimension";
import { createWashbasinArchetype } from "../../../internal/plumbing-fixtures/createWashbasinArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePourVessel } from "../../props/container/AutoMovieArchetypePourVessel";
import type { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";

/** A washbasin on a wall with a mixer tap. */
export namespace AutoMovieArchetypeWashbasin {
  /**
   * A wall-backed washbasin with a rim, tap lever and spout contact.
   *
   * The mixer's turn and lift share one lever, the lift riding the turn. The
   * fixture is centred on X, with its back at Z = 0 and its front towards +Z.
   *
   * With a `stream` stated, the channel `pouring`, a share of its flow and 0 at rest, lets
   * water out of the spout. It does not follow the lever by itself.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The fixture declaration.
   */
  export function create(
    params: AutoMovieArchetypeWashbasin.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWashbasin.Affordance,
    SanitaryDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createWashbasinArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.sanitary,
    );
  }

  /**
   * The affordance ids. The basin stands against the wall at `Z = 0` and faces
   * `+Z`:
   *
   * - `edge`: the basin top's front edge at the `edge` height, a ledge the basin's
   *   `width` long with `+Y` up and `+X` along it, where hands rest or a person
   *   leans.
   * - `bowl`: the opening over the basin at rim height, an unrotated surface
   *   frame at the basin's middle, `bowlWidth` along `X` by `bowlDepth` along
   *   `Z`, where hands wash.
   * - `tap`: the mixer's lever on top of its body on the deck behind the bowl, a
   *   knob a fingertip turns in a precision grip about its vertical `+Y` axis,
   *   50 degrees toward `+X` and as far the other way.
   * - `lift`: the lever's lift about a level axis across the mixer's back edge, a
   *   hinge whose `+Y` runs along `-X`, raising the lever up to 39 degrees from
   *   closed to full flow. It rides `tap`, so a turned lever lifts in its turned
   *   plane.
   * - `mouth`: the mixer's mouth, `tapReach` in front of its body at the outlet
   *   height, a socket whose `+Y` points down where the water leaves.
   */
  export type Affordance = "bowl" | "lift" | "edge" | "mouth" | "tap";

  /** The dimensions of the published basin and mixer. */
  export type Published =
    | "basinDepth"
    | "bowlDepth"
    | "bowlWidth"
    | "depth"
    | "tapHeight"
    | "tapOutlet"
    | "tapReach"
    | "width";

  /** The dimensions no sheet gives, which the author always states. */
  export type Authored =
    | "floorThickness"
    | "leverDepth"
    | "leverHeight"
    | "leverWidth"
    | "mass"
    | "rim"
    | "spoutDiameter"
    | "tapDiameter";

  /** The dimensions, metres, degrees and kilograms. */
  export type Dimension = Published | Authored | "leverLift" | "leverTurn";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SANITARY_UNITS;

  /** The published figures and ranges of a washbasin. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = SANITARY_BANDS.washbasin;

  /** What has a color of its own. */
  export type Colored = "body" | "fittings" | "lever";

  /** The authored colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: SANITARY_COLORS.body,
    fittings: SANITARY_COLORS.fittings,
    lever: SANITARY_COLORS.lever,
  };

  /** The water that leaves the spout. */
  export interface IStream extends AutoMovieArchetypePourVessel.IStream {
    /** Its color, as `#rrggbb`. */
    color: string;
  }

  /** The author's measures and an optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Published, number>>,
      Record<Authored, number> {
    location?: IAutoMovieCompilerLocation;
    /**
     * `published`, when absent, is the basin and the mixer of the read sheets.
     * `specimen` is one the author measured, who then states every dimension.
     */
    source?: "published" | "specimen";
    /** The lever's turn to either side, degrees; 50 when absent. */
    leverTurn?: number;
    /** The lever's lift from closed to full flow, degrees; 39 when absent. */
    leverLift?: number;
    /** The water that leaves the spout. Absent, nothing pours. */
    stream?: IStream;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }

  /** Reference installation measurements in metres and kilograms. */
  export const REFERENCE = {
    mass: 16,
    rim: 0.865,
    floorThickness: 0.015,
    tapDiameter: 0.04,
    spoutDiameter: 0.02,
    leverWidth: 0.015,
    leverHeight: 0.012,
    leverDepth: 0.09,
  } as const;

  /** What a washbasin part is made to: any size over {@link REFERENCE} and {@link BANDS}. */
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
   * Declare a washbasin as a part whose controls, ports and sites carry the names of
   * {@link Affordance}, with the site `leverGrip` on the lever. Its `base` port is on the wall at
   * the height of the floor.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWashbasinPart(params);
  }
}
