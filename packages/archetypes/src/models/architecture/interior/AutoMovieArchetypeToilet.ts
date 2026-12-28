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
import { declareToiletPart } from "../../../internal/part-templates/interior/declareToiletPart";
import { SANITARY_BANDS } from "../../../internal/plumbing-fixtures/SANITARY_BANDS";
import { SANITARY_COLORS } from "../../../internal/plumbing-fixtures/SANITARY_COLORS";
import { SANITARY_UNITS } from "../../../internal/plumbing-fixtures/SANITARY_UNITS";
import type { SanitaryDimension } from "../../../internal/plumbing-fixtures/SanitaryDimension";
import { TOILET_FLUSH } from "../../../internal/plumbing-fixtures/TOILET_FLUSH";
import { createToiletArchetype } from "../../../internal/plumbing-fixtures/createToiletArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A close-coupled toilet against a wall, whose lid and seat ring turn up. */
export namespace AutoMovieArchetypeToilet {
  /**
   * A wall-backed toilet with a hollow bowl, a forward-facing seat ring to lift,
   * a lid to lower and a flush lever on the front of its tank.
   *
   * The open lid moves on its existing hinge to the seat. The seat offer keeps
   * the recorded front edge at the drawn height. The fixture is centred on X,
   * with its back at Z = 0 and its front towards +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The fixture declaration.
   */
  export function create(
    params: AutoMovieArchetypeToilet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeToilet.Affordance,
    SanitaryDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createToiletArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.sanitary,
    );
  }

  /**
   * The affordance ids. The toilet stands against the wall at `Z = 0` and faces
   * `+Z`:
   *
   * - `seat`: the seat ring's front edge at the `seat` height, an unrotated seat
   *   frame facing `+Z`, the toilet's `width` wide and `seatDepth` deep back
   *   from that edge.
   * - `lid`: the lid's hinge at the back of the ring, `seatDepth` behind the
   *   seat's front edge at seat height, its `+Y` axis along `X`. The lid stands
   *   open at rest, and a travel of up to `open` degrees lowers it forward onto
   *   the ring.
   * - `ring`: the seat ring's hinge on the same line. The ring lies on the bowl at
   *   rest, and a travel of up to `open` degrees turns it up against the open lid.
   *   Together with the lid's travel it makes at most that turn. `seat` rides it.
   * - `flush`: the lever's hinge on the tank's front, at the left as one faces the
   *   toilet. A positive travel presses its free end down by up to `flush.turn`.
   * - `flushGrip`: the lever as a bar along `X` that a hand takes or presses from
   *   above; it rides `flush`.
   */
  export type Affordance = "lid" | "ring" | "seat" | "flush" | "flushGrip";

  /** The flush lever, metres unless stated. */
  export interface IFlush {
    /** Its pivot from the tank's side and under the tank's top. */
    aside: number;
    below: number;

    /** How far the lever stands out from the tank's front. */
    stand: number;

    /** From its pivot to its free end, and its thickness. */
    length: number;
    thick: number;

    /** How far it goes down, degrees. */
    turn: number;
  }

  /** The flush lever of a toilet whose author states none. */
  export const FLUSH: Readonly<IFlush> = TOILET_FLUSH;

  /** The dimensions of the published toilet, which only a specimen states. */
  export type Published =
    | "length"
    | "seat"
    | "seatDepth"
    | "tankDepth"
    | "tankTop"
    | "tankWidth"
    | "wallGap";

  /** The dimensions no sheet gives, which the author always states. */
  export type Authored =
    | "floorDepth"
    | "floorWidth"
    | "footDepth"
    | "footWidth"
    | "lid"
    | "mass"
    | "openingDepth"
    | "openingWidth"
    | "ring"
    | "wellDepth"
    | "width";

  /** The dimensions, metres and kilograms. */
  export type Dimension = Published | Authored;

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SANITARY_UNITS;

  /** The published figures and ranges of a close-coupled toilet. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = SANITARY_BANDS.toilet;

  /** What has a color of its own. */
  export type Colored = "body" | "ring" | "lid" | "flush";

  /** The authored colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: SANITARY_COLORS.body,
    ring: SANITARY_COLORS.ring,
    lid: SANITARY_COLORS.lid,
    flush: SANITARY_COLORS.flush,
  };

  /** The author's measures and an optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Published, number>>,
      Record<Authored, number> {
    location?: IAutoMovieCompilerLocation;
    /**
     * `published`, when absent, is the toilet of the read sheet. `specimen` is
     * one the author measured, who then states every dimension.
     */
    source?: "published" | "specimen";
    /**
     * How far the open lid stands from the ring, degrees; 90, upright, when
     * absent.
     */
    open?: number;
    /** What differs from {@link FLUSH}. */
    flush?: Readonly<Partial<IFlush>>;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }

  /** Reference installation measurements in metres and kilograms. */
  export const REFERENCE = {
    width: 0.37,
    mass: 38,
    ring: 0.025,
    lid: 0.02,
    openingWidth: 0.22,
    openingDepth: 0.29,
    wellDepth: 0.2,
    floorWidth: 0.12,
    floorDepth: 0.16,
    footWidth: 0.24,
    footDepth: 0.34,
  } as const;

  /** What a toilet part is made to: any size over {@link REFERENCE} and {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<Dimension, "mass" | "floorDepth" | "floorWidth" | "footDepth">,
          IAutoMovieModelDeclaration.IBind<number, string>
        >
      >
    > {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** How far the lid and the ring turn up, degrees; 90, upright, when absent. */
    readonly open?: number;

    /** What differs from {@link FLUSH}. */
    readonly flush?: Readonly<Partial<IFlush>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a toilet as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor in the middle of its back edge.
   *
   * The `lid` counts from shut on the ring, 0, up to `open`, where it stands at rest.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareToiletPart(params);
  }
}
