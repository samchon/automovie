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
import { RANGE_BUILD } from "../../../internal/cabinet-and-appliance/RANGE_BUILD";
import { RANGE_COLORS } from "../../../internal/cabinet-and-appliance/RANGE_COLORS";
import { createRangeArchetype } from "../../../internal/cabinet-and-appliance/createRangeArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareRangePart } from "../../../internal/part-templates/interior/declareRangePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A freestanding range: a hob with its knobs over an oven with a drop-down door. */
export namespace AutoMovieArchetypeRange {
  /**
   * A freestanding range with a cooktop of pan landing surfaces, a knob for each
   * and a hollow oven with a rack behind a door that drops open.
   *
   * The fixture is centred on X, with its back at Z =
   * 0 and its front towards +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRange.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRange.Affordance,
    ApplianceDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createRangeArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.appliance,
    );
  }

  /**
   * The affordance ids. The range faces `+Z` with its back at `Z = 0`:
   *
   * - `top`: the whole hob at its centre, an unrotated stack-top with `+Y` up at
   *   the hob's `height`, its footprint the `width` by the body behind the oven
   *   door.
   * - `zone1`, `zone2` and on: the build's cooking zones in their order, each an
   *   unrotated stack-top at the hob's `height` where a pan is set, its
   *   footprint a square of the zone's diameter. The four of `BUILD` measure
   *   145, 145, 180 and 210 mm at the centres of the hob's quarters: front left
   *   (`-X`), front right (`+X`), back left and back right, as a cook facing the
   *   range sees them.
   * - `knob1`, `knob2` and on: each zone's knob at the centre of its face on the
   *   fascia, `+Y` out along `+Z` and `+X` up. Its pointer stands up at rest and
   *   turns toward `-X`.
   * - `ovenDoor`: the oven door's hinge along its lower front edge, `+Y` along
   *   `+X` and `+X` up the leaf. It drops toward `+Z` by the build's `swing`.
   * - `ovenGrip`: the door's bar at its middle, a handle a hand pulls in a
   *   power grip, `+X` along the bar and `+Y` along `+Z`; it rides `ovenDoor`.
   * - `oven`: the oven's room, a cavity framed at the middle of its floor.
   * - `rack`: the oven's rack at its centre, an unrotated stack-top.
   */
  export type Affordance =
    | "top"
    | "oven"
    | "ovenDoor"
    | "ovenGrip"
    | "rack"
    | `knob${number}`
    | `zone${number}`;

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    APPLIANCE_UNITS;

  /** The published figures and ranges of a freestanding range. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = APPLIANCE_BANDS.cooker;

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

  /** One cooking zone and its knob. */
  export interface IZone {
    /** The zone's diameter, metres. */
    diameter: number;

    /** Its centre from the hob's, a share of the width along `+X`. */
    x: number;

    /** Its centre from the hob's, a share of the hob's depth along `+Z`. */
    z: number;

    /** Its knob from the fascia's middle, a share of the width along `+X`. */
    knob: number;
  }

  /** The oven door's bar, metres. */
  export interface IHandle {
    /** Its length. */
    length: number;

    /** Its radius. */
    radius: number;

    /** The radius of the two mounts that hold it. */
    mount: number;

    /** From the door's top edge down to its axis. */
    drop: number;

    /** From the door's front out to its axis. */
    reach: number;
  }

  /** What a range is made to, metres unless stated. */
  export interface IBuild {
    /** The height of the plinth under the oven door. */
    plinth: number;

    /** The height of the hob's body and of the control fascia before it. */
    fascia: number;

    /** The thickness of the oven door, of the fascia and of the plinth. */
    door: number;

    /** The thickness of the oven's floor, sides and back. */
    wall: number;

    /**
     * What stays free between the oven door's top edge and the fascia. The edge
     * swings up by the door's thickness squared over twice its height, so a
     * smaller gap lets the two meet.
     */
    gap: number;

    /** Degrees the oven door drops. */
    swing: number;

    /** The oven's rack: its top above the oven's floor, and its thickness. */
    rack: {
      height: number;
      thickness: number;
    };

    /** The oven door's bar. */
    handle: IHandle;

    /**
     * A knob: its radius, its length, the degrees it turns and the mark on its
     * face, whose width and height are shares of the radius.
     */
    knob: {
      radius: number;
      length: number;
      turn: number;
      mark: { width: number; height: number; depth: number };
    };

    /** The width of a zone's printed ring. */
    ring: number;

    /** The cooking zones, the first of them `zone1` with `knob1`. */
    zones: readonly IZone[];
  }

  /** The build a range takes where the author states none. */
  export const BUILD: Readonly<IBuild> = RANGE_BUILD;

  /**
   * What of a range has a color of its own:
   *
   * - `body`: the cabinet, the hob and the knobs' marks.
   * - `dark`: the oven's back and door, the plinth and the zones' marks.
   * - `metal`: the rack, the handle and its mounts.
   * - `knob`: the knobs.
   */
  export type Colored = "body" | "dark" | "metal" | "knob";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = RANGE_COLORS;

  /** What a range part is made to: any size over the middle of its band in {@link BANDS}. */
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
   * Declare a range as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Fingers turn each knob by its `knob1Face` and on. Its `base` port is on
   * the floor in the middle of its back edge.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRangePart(params);
  }
}
