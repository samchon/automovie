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
import { WASHER_BUILD } from "../../../internal/cabinet-and-appliance/WASHER_BUILD";
import { WASHER_COLORS } from "../../../internal/cabinet-and-appliance/WASHER_COLORS";
import { createWashingMachineArchetype } from "../../../internal/cabinet-and-appliance/createWashingMachineArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareWashingMachinePart } from "../../../internal/part-templates/interior/declareWashingMachinePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A front-loading washing machine, whose drum turns behind a round door. */
export namespace AutoMovieArchetypeWashingMachine {
  /**
   * A front-loading washing machine with a hinged round door, a hollow drum and a
   * worktop. The door opens 160 degrees and carries its handle, and the drum
   * turns in the tub without end. The opening, the waypoint inside it and the
   * seat a load rests on stay fixed in the body. A dial on the panel turns
   * either way.
   *
   * The construction retains the washer's round door pieces, left hinge and
   * horizontal worktop. The fixture is centred on X, with its back at Z = 0 and
   * its front towards +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWashingMachine.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWashingMachine.Affordance,
    ApplianceDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createWashingMachineArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.appliance,
    );
  }

  /**
   * The affordance ids. The machine faces `+Z` with its back at `Z = 0`, and
   * its round door's centre sits one door radius below the build's control
   * panel:
   *
   * - `door`: the door's hinge on its `-X` edge in the door's front plane, its
   *   `+Y` the vertical axis and its `+X` along the door toward `+X`. It opens
   *   toward `+Z` by the build's `swing`, 160 degrees where none is stated, and
   *   carries the door ring and its handle.
   * - `doorGrip`: an upright bar near the door's free `+X` edge, a handle
   *   one hand pulls in a power grip; any turn about it is the
   *   same grasp. Its frame has `+X` up the bar and `+Y` along `+Z`, and rides
   *   the door.
   * - `drum`: the drum's turn about the opening's axis, a crank without a stop
   *   whose `+Y` points out along `+Z`; it carries the drum's eight-sided
   *   shell, a flat of which lies underneath at 0 and at each eighth turn.
   * - `dial`: the program dial at the centre of its face, a knob with `+Y` out
   *   along `+Z` and `+X` up. Its pointer stands up at rest.
   * - `drumAperture`: the loading porthole in the body's front plane behind the
   *   door, an aperture twice `lipRadius` wide and tall centred on the door's axis,
   *   its `+Y` pointing out along `+Z`.
   * - `loadMouth`: the porthole's centre in that plane, an unrotated socket
   *   where a load first passes in.
   * - `drumEntry`: the drum's front behind the rubber lip, on the same axis,
   *   an unrotated socket.
   * - `drumSeat`: the drum floor's front edge below the entry, an unrotated
   *   socket where a load comes to rest.
   * - `top`: the cabinet's top at its centre, an unrotated stack-top with `+Y`
   *   up, its footprint the whole `width` by `depth`.
   */
  export type Affordance =
    | "dial"
    | "door"
    | "doorGrip"
    | "drum"
    | "drumAperture"
    | "loadMouth"
    | "drumEntry"
    | "drumSeat"
    | "top";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension =
    | "depth"
    | "door"
    | "drumDepth"
    | "drumFlat"
    | "height"
    | "lipRadius"
    | "mass"
    | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    APPLIANCE_UNITS;

  /** The published figures of a front-loading washing machine. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = APPLIANCE_BANDS.washingMachine;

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

  /** What a washing machine is made to, metres unless stated. */
  export interface IBuild {
    /** The height of the control panel above the door. */
    panel: number;

    /** The thickness of the door. */
    door: number;

    /** Degrees the door opens. */
    swing: number;

    /** The depth of the rubber lip round the opening. */
    lip: number;

    /** The thickness of the drum's sheet. */
    sheet: number;

    /** The room the drum turns in, at its rim, behind it and behind the lip. */
    gap: number;

    /** The radius of the drum's shaft. */
    shaft: number;

    /** The door's upright bar: length, radius and place from the door's edge. */
    handle: {
      length: number;
      radius: number;
      inset: number;
    };

    /**
     * The program dial: radius, length, place from the `+X` side, the degrees it
     * turns either way and the mark on its face, whose width and height are shares
     * of the radius.
     */
    dial: {
      radius: number;
      length: number;
      inset: number;
      turn: number;
      mark: { width: number; height: number; depth: number };
    };
  }

  /** The build a washing machine takes where the author states none. */
  export const BUILD: Readonly<IBuild> = WASHER_BUILD;

  /**
   * What of a washing machine has a color of its own:
   *
   * - `body`: the cabinet, the tub and the lip.
   * - `dark`: the door's handle and the dial's mark.
   * - `metal`: the drum and the dial.
   * - `ring`: the door's ring.
   */
  export type Colored = "body" | "dark" | "metal" | "ring";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = WASHER_COLORS;

  /** What a washing machine part is made to: any size over the published one in {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Its mass when empty, kilograms. */
    readonly mass?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a washing machine as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Fingers turn the dial by its `dialFace`. Its `base` port is on the floor
   * in the middle of its back edge.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWashingMachinePart(params);
  }
}
