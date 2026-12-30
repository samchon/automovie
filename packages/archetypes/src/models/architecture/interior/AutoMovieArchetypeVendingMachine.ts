import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { MACHINE_UNITS } from "../../../internal/cabinet-and-appliance/MACHINE_UNITS";
import type { MachineModel } from "../../../internal/cabinet-and-appliance/MachineModel";
import { PACKET_COLORS } from "../../../internal/cabinet-and-appliance/PACKET_COLORS";
import { SERVICE_CABINET_BANDS } from "../../../internal/cabinet-and-appliance/SERVICE_CABINET_BANDS";
import { SERVICE_CABINET_MODELS } from "../../../internal/cabinet-and-appliance/SERVICE_CABINET_MODELS";
import { VENDING_MACHINE_BUILD } from "../../../internal/cabinet-and-appliance/VENDING_MACHINE_BUILD";
import { VENDING_MACHINE_COLORS } from "../../../internal/cabinet-and-appliance/VENDING_MACHINE_COLORS";
import { createVendingMachineArchetype } from "../../../internal/cabinet-and-appliance/createVendingMachineArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareVendingMachinePart } from "../../../internal/part-templates/interior/declareVendingMachinePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A snack vending machine with trays behind glass, keys, slots and a bin. */
export namespace AutoMovieArchetypeVendingMachine {
  /**
   * A snack vending machine: trays of packets behind a window, the controls
   * beside it and a delivery bin behind a flap.
   *
   * The Merchant 4 and Merchant 6 figures choose the cabinet width as a whole
   * model, while the author states the mass. The cabinet rests on the
   * floor at the origin and faces +Z.
   *
   * @param params The scene identifier, measured model and inside-band
   *   dimension overrides.
   * @param seed Resolves unspecified values.
   * @returns The admitted fixture or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeVendingMachine.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeVendingMachine.Affordance,
    AutoMovieArchetypeVendingMachine.Dimension | "lanes" | "trays"
  > {
    const { detail, ...own } = params;
    return dressModel(
      createVendingMachineArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.serviceCabinet,
    );
  }

  /**
   * The affordance ids. A person stands at, leans on or pushes the first two,
   * each a surface at the middle of a face with `+Y` out of it:
   *
   * - `front`: the front face on `+Z`, the cabinet's width across and its
   *   `height` tall.
   * - `side`: the `+X` side face, on the right of someone facing the front, the
   *   cabinet's `depth` across and its `height` tall.
   *
   * The controls stand on the `+X` side of the front, `+Y` out along `+Z`:
   *
   * - `key1`, `key2` and on: the keypad's buttons from the upper left, row by row,
   *   pressed along `-Z` by the build's travel.
   * - `face`: the display at its middle, a surface.
   * - `noteSlot`, `cardReader`, `coinSlot`: sockets where a note, a card or a coin
   *   goes in.
   *
   * Goods and their delivery, on the `-X` side:
   *
   * - `tray1`, `tray2` and on: the trays from the bottom up, each an unrotated
   *   stack-top.
   * - `bin`: the room under the trays where goods fall, a cavity framed at the
   *   middle of its floor.
   * - `flap`: the bin's flap, a hinge along its upper edge with `+Y` along `+X`
   *   and `+X` down the leaf. It swings into the bin.
   * - `flapFace`: the flap's outer face at its middle, a surface a hand pushes; it
   *   rides `flap`.
   */
  export type Affordance =
    | "front"
    | "side"
    | "face"
    | "bin"
    | "flap"
    | "flapFace"
    | `key${number}`
    | `tray${number}`
    | SlotId;

  /** The name of a slot. */
  export type SlotId = "noteSlot" | "cardReader" | "coinSlot";

  /**
   * The dimensions an author may fix, in the same units. A published machine's
   * width is its model's, and a specimen states its own.
   */
  export type Fixed = "width" | "height" | "depth" | "mass";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MACHINE_UNITS;

  /** The read vending machines: Crane's Merchant 4 and Merchant 6. */
  export type Model = MachineModel;

  /** Each read model's cabinet width, metres. */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = SERVICE_CABINET_MODELS.vendingMachine;

  /** The published figures of a vending machine. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    SERVICE_CABINET_BANDS.vendingMachine;

  /**
   * Source location, required mass, optional numeric overrides and optional
   * scene identifier. The model selects the manufacturer's fixed width.
   */
  export interface IParams
    extends AutoMovieArchetypeDetail.IOptions, Partial<Record<Fixed, number>> {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Empty vending machine mass, kilograms. */
    mass: number;

    /** A unique scene identifier, defaulting to `vendingMachine`. */
    id?: string;

    /** The measured model, drawn by seed when omitted. */
    model?: Model;

    /**
     * Whether the cabinet's sizes are the published ones or a specimen's of the
     * author's own, who then states every one; published when absent.
     */
    sizes?: "published" | "specimen";

    /** What it is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * Colors of the packets, each as `#rrggbb`, taken in turn; {@link PACKETS}
     * when absent.
     */
    packetColors?: readonly [string, ...string[]];
  }

  /** An opening in the column of controls, metres. */
  export interface IOpening {
    /** Its middle above the floor. */
    y: number;

    /** Its width. */
    width: number;

    /** Its height. */
    height: number;
  }

  /** The keypad, set into the front, metres. */
  export interface IKeypad {
    /** Its middle above the floor. */
    y: number;

    /** Keys side by side. */
    columns: number;

    /** Keys one above another. */
    rows: number;

    /** From one key's middle to the next. */
    pitch: number;

    /** The side of a key's square cap. */
    cap: number;

    /** How deep the caps stand in the front, flush with it. */
    depth: number;

    /** How far a cap goes in. */
    travel: number;
  }

  /** What a vending machine is made to, metres unless stated. */
  export interface IBuild {
    /** The density of the cabinet, its trays and controls, kilograms per cubic metre. */
    density: number;

    /** The thickness of the cabinet's walls. */
    wall: number;

    /** The thickness of its front. */
    door: number;

    /** The width of the column of controls at the `+X` side. */
    controls: number;

    /** The window: its lower edge above the floor, its rim and its glass. */
    window: {
      bottom: number;
      margin: number;
      glass: number;
    };

    /**
     * The trays: how many share the height from the window's lower edge to the
     * roof, their thickness, and the room before them where goods fall.
     */
    trays: {
      count: number;
      thickness: number;
      chute: number;
    };

    /**
     * The packets at the front of each tray: how many side by side, none for
     * empty trays, one packet's size, and its density, kilograms per cubic
     * metre.
     */
    goods: {
      columns: number;
      width: number;
      height: number;
      depth: number;
      density: number;
    };

    /** The delivery bin: its floor above the ground, its opening and its depth. */
    bin: {
      bottom: number;
      height: number;
      depth: number;
    };

    /**
     * The bin's flap: its thickness, what stays free below and beside it, and
     * the degrees it swings in.
     */
    flap: {
      thickness: number;
      gap: number;
      swing: number;
    };

    /** The keypad. */
    keypad: IKeypad;

    /** The display, and how far it is set back. */
    display: IOpening & { recess: number };

    /** The slots. */
    slots: Readonly<Record<SlotId, IOpening>>;
  }

  /** The build a vending machine takes where the author states none. */
  export const BUILD: Readonly<IBuild> = VENDING_MACHINE_BUILD;

  /**
   * What of a vending machine has a color of its own:
   *
   * - `cabinet`: the cabinet and its front.
   * - `trim`: the bin, its flap and the keypad's plate.
   * - `glass`: the window.
   * - `display`: the display.
   * - `key`: the keys.
   * - `tray`: the trays.
   */
  export type Colored =
    | "cabinet"
    | "trim"
    | "glass"
    | "display"
    | "key"
    | "tray";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> =
    VENDING_MACHINE_COLORS;

  /** The colors of the packets where the author states none; all are authored. */
  export const PACKETS: readonly [string, ...string[]] = PACKET_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(SERVICE_CABINET_MODELS.vendingMachine),
  } as const;

  /** Reference empty mass in kilograms. */
  export const REFERENCE = { mass: 300 } as const;

  /** What a vending machine part is made to: any size over that of its model. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** The measured model. Default `Merchant 4`. */
    readonly model?: Model;

    /** Its mass with the packets of its build, kilograms. */
    readonly mass?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<
      Partial<
        Omit<IBuild, "density" | "goods"> & Readonly<{ goods: Omit<IBuild["goods"], "density"> }>
      >
    >;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a vending machine as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. A finger presses each key on its `key1Face` and on. Its `base` port is on
   * the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareVendingMachinePart(params);
  }
}
