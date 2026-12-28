import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareAtmPart } from "../../../internal/architecture-parts/declareAtmPart";
import { ATM_BUILD } from "../../../internal/cabinet-and-appliance/ATM_BUILD";
import { ATM_COLORS } from "../../../internal/cabinet-and-appliance/ATM_COLORS";
import { MACHINE_UNITS } from "../../../internal/cabinet-and-appliance/MACHINE_UNITS";
import { SERVICE_CABINET_BANDS } from "../../../internal/cabinet-and-appliance/SERVICE_CABINET_BANDS";
import { createAtmArchetype } from "../../../internal/cabinet-and-appliance/createAtmArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A cash machine that stands on its own, with its screen, keys and slots. */
export namespace AutoMovieArchetypeAtm {
  /**
   * A cash machine with a shelf, a keypad, card, cash and receipt slots and a
   * touchscreen.
   *
   * The shelf and the controls stand at NCR's read installation places. The
   * keypad lies on the shelf with its keys facing up, each slot opens in a bezel
   * and goes on into the cabinet's front, and the touchscreen is set back in it.
   * The cabinet rests on the floor at the origin and faces +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The admitted fixture or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeAtm.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeAtm.Affordance,
    AutoMovieArchetypeAtm.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createAtmArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.serviceCabinet,
    );
  }

  /**
   * The affordance ids. The fascia faces `+Z`, and every contact's `+Y` points
   * out of the face it lies on. The figures are those of {@link BUILD}:
   *
   * - `front`: the cabinet's front face at its middle, a surface the cabinet's
   *   `width` across and its `height` tall, where a person leans or pushes.
   * - `side`: the `+X` side face at its middle, on the right of someone facing
   *   the fascia, a surface the cabinet's `depth` across and its `height`
   *   tall.
   * - `key0` to `key9`, `keyCancel`, `keyClear`, `keyEnter`: the keypad's keys,
   *   each a button a finger presses 2 mm down. The No. 5 key is on the
   *   fascia's centre line 786 mm above the floor; `1` is on the far `-X` side
   *   and the three words stand in a column on the `+X` side. A build with other
   *   keys names its own.
   * - `cardReader`: the card slot 1039 mm up, to the `+X` side of the keypad, a
   *   socket a hand inserts a card into.
   * - `cash`: the cash slot 822 mm up, to the `-X` side of the keypad, a socket a
   *   hand takes notes from.
   * - `receipt`: the receipt slot 1154 mm up, to the `+X` side, a socket a hand
   *   takes the receipt from.
   * - `face`: the 15 in touchscreen's centre on the keypad's centre line, 1126
   *   mm up and 70 mm behind the cabinet's front, a surface 305 mm wide and 229
   *   mm tall that a finger touches.
   *
   * The key and slots stand at NCR's installation heights and depths from the
   * shelf's front edge, the shelf's top 763 mm up.
   */
  export type Affordance =
    | "cardReader"
    | "cash"
    | "front"
    | KeyId
    | "receipt"
    | "face"
    | "side";

  /** The name of a key on the keypad. */
  export type KeyId = `key${number}` | "keyCancel" | "keyClear" | "keyEnter";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MACHINE_UNITS;

  /** The published figures of a cash machine. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    SERVICE_CABINET_BANDS.atm;

  /** Source location, required mass, optional numeric overrides and optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Empty cash machine mass, kilograms. */
    mass: number;

    /** A unique scene identifier, defaulting to `atm`. */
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

  /** What a cash machine is made to, metres unless stated. */
  export interface IBuild {
    /** The cabinet's density with what stands in it, kilograms per cubic metre. */
    density: number;

    /** The density of its shelf, screen, keys and slots, kilograms per cubic metre. */
    fittingDensity: number;

    /** How deep the slots go into the cabinet. */
    pocket: number;

    /** The breadth of the bezel round a slot. */
    bezel: number;

    /** The shelf: its top above the floor, how far it stands out, its thickness. */
    shelf: {
      top: number;
      out: number;
      thickness: number;
    };

    /** The keypad on the shelf. */
    keypad: IKeypad;

    /** The slots. */
    slots: Readonly<Record<"cardReader" | "cash" | "receipt", ISlot>>;

    /** The touchscreen: height above the floor, depth from the shelf's front. */
    screen: {
      y: number;
      depth: number;
      width: number;
      height: number;
    };
  }

  /** A keypad, whose keys stand round the No. 5 key on the centre line. */
  export interface IKeypad {
    /** The keys' tops above the floor. */
    height: number;

    /** The No. 5 key's depth from the shelf's front. */
    depth: number;

    /** From one key's middle to the next, across and back. */
    pitch: number;

    /** The side of a key's square cap. */
    cap: number;

    /** How far a cap stands out of the keypad. */
    proud: number;

    /** How far a cap goes down. */
    travel: number;

    /** The keypad's rim outside its outermost caps. */
    margin: number;

    /** The keys. */
    keys: readonly IKey[];
  }

  /** One key. */
  export interface IKey {
    /** Its affordance id. */
    id: KeyId;

    /** Columns from the No. 5 key toward `+X`. */
    column: number;

    /** Rows from the No. 5 key toward the user, `+Z`. */
    row: number;

    /** Which color it has, or one of its own; that of `key` when absent. */
    color?: Colored | `#${string}`;
  }

  /** One slot, placed as an installation drawing places it. */
  export interface ISlot {
    /** Its side of the centre line: `1` toward `+X`, `-1` toward `-X`. */
    side: -1 | 1;

    /** Its straight distance from the No. 5 key on the front elevation. */
    fromKey: number;

    /** Its middle above the floor. */
    y: number;

    /** Its depth from the shelf's front. */
    depth: number;

    /** The width of its opening. */
    width: number;

    /** The height of its opening. */
    height: number;
  }

  /** The build a cash machine takes where the author states none. */
  export const BUILD: Readonly<IBuild> = ATM_BUILD;

  /**
   * What of a cash machine has a color of its own:
   *
   * - `cabinet`: the cabinet.
   * - `screen`: the screen.
   * - `fitting`: the shelf and the keypad.
   * - `key`: the keys that state no color.
   * - `cancel`, `clear`, `enter`: the three keys beside the figures.
   * - `bezel`: the slots' bezels.
   */
  export type Colored =
    | "cabinet"
    | "screen"
    | "fitting"
    | "key"
    | "cancel"
    | "clear"
    | "enter"
    | "bezel";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = ATM_COLORS;

  /** Reference empty mass in kilograms. */
  export const REFERENCE = { mass: 325 } as const;

  /** Parameters for declaring a cash machine as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** `"published"` (default) uses NCR installation sizes; `"specimen"` takes authored cabinet dimensions. */
    readonly sizes?: "published" | "specimen";

    /** Component overrides over {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** Colors in place of {@link COLORS}, `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a cash machine as a reusable part exposing `front`, `side`, `face`, `cardReader`,
   * `cash`, `receipt` sites and independent keypad button controls (`key0`..`key9`, `keyCancel`,
   * `keyClear`, `keyEnter`).
   * Supports `detail: "low"` and `detail: "high"` (sheet cabinet/shelf, glazed screen and dished keycaps) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareAtmPart(params);
  }
}
