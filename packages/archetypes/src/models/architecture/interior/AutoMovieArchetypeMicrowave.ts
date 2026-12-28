import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { APPLIANCE_BANDS } from "../../../internal/cabinet-and-appliance/APPLIANCE_BANDS";
import { APPLIANCE_UNITS } from "../../../internal/cabinet-and-appliance/APPLIANCE_UNITS";
import type { ApplianceDimension } from "../../../internal/cabinet-and-appliance/ApplianceDimension";
import { MICROWAVE_BUILD } from "../../../internal/cabinet-and-appliance/MICROWAVE_BUILD";
import { MICROWAVE_COLORS } from "../../../internal/cabinet-and-appliance/MICROWAVE_COLORS";
import { createMicrowaveArchetype } from "../../../internal/cabinet-and-appliance/createMicrowaveArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareMicrowavePart } from "../../../internal/part-templates/interior/declareMicrowavePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A microwave oven for a worktop, with a door to pull open and keys to press. */
export namespace AutoMovieArchetypeMicrowave {
  /**
   * A countertop microwave with a cavity floor, a top support, a left-hinged door
   * with a bar to pull it by, and a panel of keys.
   *
   * The cavity floor and cabinet top retain their stack contacts. The door
   * opens by its build's `swing`, clear of the control panel. The
   * fixture is centred on X, with its back at Z = 0 and its front towards +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeMicrowave.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMicrowave.Affordance,
    ApplianceDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createMicrowaveArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.appliance,
    );
  }

  /**
   * The affordance ids. The microwave faces `+Z` with its back at `Z = 0`, the
   * cavity on the `-X` side and the control panel on the `+X` side:
   *
   * - `door`: the door's hinge on the front's `-X` edge, halfway up, its `+Y` the
   *   vertical axis and its `+X` along the leaf toward `+X`. It opens toward
   *   `+Z` by the build's `swing`, 90 degrees where none is stated.
   * - `doorGrip`: the upright bar near the door's free edge, its `+Y` out of the
   *   door's face; it rides `door`.
   * - `key1`, `key2` and on: the panel's keys, buttons numbered in rows from the
   *   upper left, each with its `+Y` out of its face.
   * - `inside`: the cavity's floor at its centre, a stack-top where a dish is set
   *   inside, unrotated with `+Y` up, its footprint the cavity's width
   *   (`cavityWidth`) by depth (`cavityDepth`).
   * - `top`: the cabinet's top at its centre, a stack-top where something is set
   *   on the microwave, its footprint the whole `width` by `depth`.
   */
  export type Affordance = "door" | "doorGrip" | "inside" | "top" | `key${number}`;

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension =
    | "cavityDepth"
    | "cavityHeight"
    | "cavityWidth"
    | "depth"
    | "height"
    | "mass"
    | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    APPLIANCE_UNITS;

  /** The published figures of a countertop microwave. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = APPLIANCE_BANDS.microwave;

  /** The numeric overrides and optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /**
     * Whether the sizes are the published ones or a specimen's of the author's
     * own, who then states every one; published when absent.
     */
    sizes?: "published" | "specimen";

    /** What it is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What a microwave is made to, metres unless stated. */
  export interface IBuild {
    /** The thickness of the cavity's floor; the roof takes the rest. */
    floor: number;

    /** The thickness of the wall on the `-X` side. */
    side: number;

    /** The thickness of the door; the back takes the rest of the depth. */
    door: number;

    /**
     * What stays free between the door's far edge and the control panel. The
     * edge swings out past the panel by the door's thickness squared over twice
     * its width, so a smaller gap lets the two meet.
     */
    gap: number;

    /** Degrees the door opens. */
    swing: number;

    /** The bar on the door. */
    handle: IHandle;

    /** The keys on the control panel, their field in its middle. */
    keys: IKeys;
  }

  /** The bar that a hand pulls the door by, metres. */
  export interface IHandle {
    /** Its length. */
    length: number;

    /** Its radius, and that of its two posts. */
    radius: number;

    /** Its axis in from the door's free edge. */
    inset: number;

    /** Its axis out from the door's face. */
    stand: number;
  }

  /** The field of keys, metres unless stated. */
  export interface IKeys {
    /** How many stand beside each other. */
    columns: number;

    /** How many rows there are. */
    rows: number;

    /** From one key's middle to the next one's. */
    pitch: number;

    /** The side of a key's square cap. */
    size: number;

    /** How far a cap stands out of the panel. */
    depth: number;

    /** How far a finger presses one in. */
    travel: number;
  }

  /** The build a microwave takes where the author states none. */
  export const BUILD: Readonly<IBuild> = MICROWAVE_BUILD;

  /**
   * What of a microwave has a color of its own:
   *
   * - `body`: the cabinet.
   * - `dark`: the door and the control panel.
   * - `metal`: the bar on the door.
   * - `key`: the keys.
   */
  export type Colored = "body" | "dark" | "metal" | "key";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = MICROWAVE_COLORS;

  /** What a microwave part is made to: any size over the published one in {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a microwave as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. A finger presses each key on its `key1Face` and on. Its `base` port is on
   * what it stands on, in the middle of its back edge.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMicrowavePart(params);
  }
}
