import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { OVERHEAD_BIN_BUILD } from "../../../internal/overhead-bin/OVERHEAD_BIN_BUILD";
import { OVERHEAD_BIN_COLORS } from "../../../internal/overhead-bin/OVERHEAD_BIN_COLORS";
import { OVERHEAD_BIN_REFERENCE } from "../../../internal/overhead-bin/OVERHEAD_BIN_REFERENCE";
import { OVERHEAD_BIN_UNITS } from "../../../internal/overhead-bin/OVERHEAD_BIN_UNITS";
import { createOverheadBinArchetype } from "../../../internal/overhead-bin/createOverheadBinArchetype";
import { declareOverheadBinPart } from "../../../internal/part-templates/interior/declareOverheadBinPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares an overhead luggage bin with a lifting door. */
export namespace AutoMovieArchetypeOverheadBin {
  /**
   * Declare a bin over the floor origin, its open front toward `+Z` and its
   * underside `mountHeight` up.
   *
   * The shell is round at its two rear corners. The door bulges forward from the
   * shell's open front, hangs from the top's front edge and lifts up and out. Its
   * push latch stands on the door's foremost line, halfway up.
   *
   * @param params Source location, optional scene ID and every dimension.
   * @param seed Compiler seed, unused: every dimension is stated.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeOverheadBin.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeOverheadBin.Affordance,
    AutoMovieArchetypeOverheadBin.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createOverheadBinArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.overheadBin,
    );
  }

  /**
   * - `doorHinge`: the door's hinge along `-X` at its top edge, `doorTravel` up
   *   and out.
   * - `latch`: the push button on the door face, pressed along `-Y` of its
   *   frame. It holds the shut door until it is pressed.
   * - `mouth`: the shell's front opening inside its walls, `+Z` through.
   * - `inside`: the level floor of the bin where luggage rests, from the
   *   opening back to the rounded rear corner, `+Y` up.
   */
  export type Affordance = "doorHinge" | "latch" | "mouth" | "inside";

  /**
   * What the author states, and what the compiler reads from it for the latch's
   * seat: half its height on a door drawn as wide as it is high (`latchEdge`),
   * its rear face (`latchSeat`) and the distance of its rear corner from the
   * middle of the door's curve (`latchReach`).
   */
  export type Dimension =
    | AuthoredDimension
    | "latchEdge"
    | "latchSeat"
    | "latchReach";

  /**
   * Outer `width`, `height` and `depth` of the shell, `wall` thickness of shell
   * and door, `cornerRadius` of the shell's two rear corners, `bulge` of the
   * door in front of the shell, `mountHeight` of the underside, the latch's
   * `latchWidth`, `latchHeight`, `latchDepth` proud of the door and
   * `latchTravel`, all metres, `doorTravel` in degrees and `mass` in kilograms.
   */
  export type AuthoredDimension =
    | "width"
    | "height"
    | "depth"
    | "wall"
    | "cornerRadius"
    | "doorTravel"
    | "bulge"
    | "mountHeight"
    | "latchWidth"
    | "latchHeight"
    | "latchDepth"
    | "latchTravel"
    | "mass";

  /** Metres for lengths, degrees for the door's turn, kilograms for mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    OVERHEAD_BIN_UNITS;

  /** Source location, optional scene ID and every dimension. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Record<AuthoredDimension, number> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `overheadBin`. */
    id?: string;

    /** What differs from `BUILD`. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How the latch is made. */
  export interface IBuild {
    /** The share of the latch's travel after which it lets the door go. */
    release: number;
  }

  /** The build of a bin whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = OVERHEAD_BIN_BUILD;

  /**
   * What has a colour of its own:
   *
   * - `shell`: the shell and its two ends.
   * - `door`: the door and its cheeks.
   * - `latch`: the push button.
   */
  export type Colored = "shell" | "door" | "latch";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> =
    OVERHEAD_BIN_COLORS;

  /** No measured range was read; every dimension is stated. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One layout. Its sizes are estimates that an author can state over. */
  export const REFERENCE: Readonly<Record<AuthoredDimension, number>> =
    OVERHEAD_BIN_REFERENCE;

  /** What an overhead bin part is made to: any size over {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<AuthoredDimension, "mass" | "cornerRadius" | "latchTravel">,
          IAutoMovieModelDeclaration.IBind<number, string>
        >
      >
    > {
    /** Its mass when empty, kilograms. */
    readonly mass?: number;

    /** How far the latch goes in, metres. */
    readonly latchTravel?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare an overhead bin as a part whose controls, ports and sites carry the names of
   * {@link Affordance}, with the site `latchFace` on the latch. Its `base` port is on the floor
   * under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareOverheadBinPart(params);
  }
}
