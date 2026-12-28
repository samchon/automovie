import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declarePayStationPart } from "../../../internal/architecture-parts/declarePayStationPart";
import { MACHINE_UNITS } from "../../../internal/cabinet-and-appliance/MACHINE_UNITS";
import { PAY_STATION_BUILD } from "../../../internal/cabinet-and-appliance/PAY_STATION_BUILD";
import { PAY_STATION_COLORS } from "../../../internal/cabinet-and-appliance/PAY_STATION_COLORS";
import { SERVICE_CABINET_BANDS } from "../../../internal/cabinet-and-appliance/SERVICE_CABINET_BANDS";
import { createPayStationArchetype } from "../../../internal/cabinet-and-appliance/createPayStationArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A parking pay station with its screen, buttons and slots. */
export namespace AutoMovieArchetypePayStation {
  /**
   * A parking pay station whose raised head has a display, buttons, slots for
   * coins and a card and the ticket's outlet.
   *
   * Cabinet, spacer and head take the StradaPAL's read sizes. The cabinet rests
   * on the floor at the origin and faces +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The admitted fixture or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypePayStation.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePayStation.Affordance,
    AutoMovieArchetypePayStation.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createPayStationArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.serviceCabinet,
    );
  }

  /**
   * The affordance ids, each with `+Y` out of the face it lies on. A person
   * stands at or leans on the first two, faces of the body under the head:
   *
   * - `front`: the body's front face on `+Z`, its `width` across and its `height`
   *   tall.
   * - `side`: the body's `+X` side face, on the right of someone facing the
   *   front, its `depth` across and its `height` tall.
   * - `face`: the head's display at its middle, a surface facing `+Z`.
   * - `keyPlus`, `keyMinus`, `keyCancel`, `keyOk`: the head's buttons, each
   *   pressed along `-Z` by the build's travel.
   * - `coinSlot`, `cardReader`, `ticket`: the slots for coins and a card and the
   *   opening a ticket is taken from, each a socket on the head's front that
   *   goes on into the head.
   */
  export type Affordance =
    | "front"
    | "side"
    | "face"
    | ButtonId
    | SlotId;

  /** The name of a button. */
  export type ButtonId = "keyPlus" | "keyMinus" | "keyCancel" | "keyOk";

  /** The name of a slot. */
  export type SlotId = "coinSlot" | "cardReader" | "ticket";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MACHINE_UNITS;

  /** The published figures of a parking pay station. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    SERVICE_CABINET_BANDS.payStation;

  /** Source location, required mass, optional numeric overrides and optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Empty pay station mass, kilograms. */
    mass: number;

    /** A unique scene identifier, defaulting to `payStation`. */
    id?: string;

    /**
     * Whether the cabinet's sizes are the published ones or a specimen's of the
     * author's own, who then states every one; published when absent.
     */
    sizes?: "published" | "specimen";

    /** What it is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A place on the head's front, metres from its middle. */
  export interface IPlace {
    /** Toward `+X`. */
    x: number;

    /** Up. */
    y: number;
  }

  /** An opening in the head's front, metres. */
  export interface IOpening extends IPlace {
    /** Its width. */
    width: number;

    /** Its height. */
    height: number;
  }

  /** What a pay station is made to, metres unless stated. */
  export interface IBuild {
    /** The body's density with what stands in it, kilograms per cubic metre. */
    density: number;

    /** The density of its head and controls, kilograms per cubic metre. */
    fittingDensity: number;

    /** The height of the spacer between body and head. */
    spacer: number;

    /** The head's outer size. */
    head: {
      width: number;
      height: number;
      depth: number;
    };

    /** How deep the slots go into the head. */
    pocket: number;

    /** The display, and how far it is set back. */
    display: IOpening & { recess: number };

    /** A round button: its radius, how far it stands out and how far it goes in. */
    button: {
      radius: number;
      proud: number;
      travel: number;
    };

    /** Where each button stands. */
    buttons: Readonly<Record<ButtonId, IPlace>>;

    /** The slots. */
    slots: Readonly<Record<SlotId, IOpening>>;
  }

  /** The build a pay station takes where the author states none. */
  export const BUILD: Readonly<IBuild> = PAY_STATION_BUILD;

  /**
   * What of a pay station has a color of its own:
   *
   * - `cabinet`: the cabinet and the head.
   * - `display`: the display.
   * - `button`: the buttons.
   */
  export type Colored = "cabinet" | "display" | "button";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = PAY_STATION_COLORS;

  /** Reference empty mass in kilograms. */
  export const REFERENCE = { mass: 75 } as const;

  /** Parameters for declaring a parking pay station as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** `"published"` (default) uses StradaPAL cabinet sizes; `"specimen"` takes authored dimensions. */
    readonly sizes?: "published" | "specimen";

    /** Component overrides over {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** Colors in place of {@link COLORS}, `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a parking pay station as a reusable part exposing `front`, `side`, `face`, `coinSlot`,
   * `cardReader`, `ticket` sites and independent button controls (`keyPlus`, `keyMinus`,
   * `keyCancel`, `keyOk`).
   * Supports `detail: "low"` and `detail: "high"` (sheet cabinet/head, display pane and bevelled discs) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePayStationPart(params);
  }
}
