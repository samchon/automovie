import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { MACHINE_UNITS } from "../../../internal/cabinet-and-appliance/MACHINE_UNITS";
import { SERVICE_CABINET_BANDS } from "../../../internal/cabinet-and-appliance/SERVICE_CABINET_BANDS";
import { SERVICE_CABINET_MODELS } from "../../../internal/cabinet-and-appliance/SERVICE_CABINET_MODELS";
import { createMachineArchetype } from "../../../internal/cabinet-and-appliance/createMachineArchetype";
import { AutoMovieArchetypeAtm } from "../structure/AutoMovieArchetypeAtm";
import { AutoMovieArchetypePayStation } from "../structure/AutoMovieArchetypePayStation";
import { AutoMovieArchetypeVendingMachine } from "./AutoMovieArchetypeVendingMachine";

/** The machines that sell or pay out, by their kind: vending machine, pay station and cash machine. */
export namespace AutoMovieArchetypeMachine {
  /**
   * Read a saved machine recipe and call the corresponding fixed producer.
   *
   * @param params The saved kind and its recorded model, dimensions or
   *   identifier.
   * @param seed The seed used by the selected producer under the original draw
   *   key.
   * @returns The admitted fixture or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeMachine.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMachine.Affordance,
    AutoMovieArchetypeMachine.Dimension
  > {
    return createMachineArchetype(params, seed);
  }

  /**
   * The kinds of machine, each built by its own producer:
   *
   * - `vendingMachine`: a snack vending machine,
   *   `AutoMovieArchetypeVendingMachine`.
   * - `payStation`: a parking pay station, `AutoMovieArchetypePayStation`.
   * - `atm`: a cash machine, `AutoMovieArchetypeAtm`.
   */
  export type Kind = "vendingMachine" | "payStation" | "atm";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    vendingMachine: true,
    payStation: true,
    atm: true,
  });

  /**
   * The affordance ids:
   *
   * - `front`: the front face, `+Z`.
   * - `side`: the `+X` side face.
   * - The controls, trays, bin and flap each kind's own producer names.
   */
  export type Affordance =
    | AutoMovieArchetypeAtm.Affordance
    | AutoMovieArchetypePayStation.Affordance
    | AutoMovieArchetypeVendingMachine.Affordance;

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`, `depth`: the cabinet along `X`, `Y` and `Z`; a pay
   *   station's body, under its spacer and head; a vending machine's width is
   *   its model's.
   * - `mass`: the empty machine, kilograms.
   */
  export type Dimension = "width" | "height" | "depth" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MACHINE_UNITS;

  /** What each kind is made to, beside its measurements. */
  export interface IBuild {
    /** A vending machine. */
    vendingMachine: AutoMovieArchetypeVendingMachine.IBuild;

    /** A pay station. */
    payStation: AutoMovieArchetypePayStation.IBuild;

    /** A cash machine. */
    atm: AutoMovieArchetypeAtm.IBuild;
  }

  /** The build each kind takes where the author states none. */
  export const BUILD: Readonly<IBuild> = {
    vendingMachine: AutoMovieArchetypeVendingMachine.BUILD,
    payStation: AutoMovieArchetypePayStation.BUILD,
    atm: AutoMovieArchetypeAtm.BUILD,
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band, or every one of a specimen's.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Which machine. */
    kind: K;

    /** Empty service cabinet mass, kilograms. */
    mass: number;

    /**
     * A vending machine's model; drawn from the seed when absent. Other kinds
     * have none.
     */
    model?: IKindModels[K];

    /** The model's id, unique in a scene; `machine` when absent. */
    id?: string;

    /**
     * Whether the cabinet's sizes are the published ones or a specimen's of the
     * author's own, who then states every one; published when absent.
     */
    sizes?: "published" | "specimen";

    /** What this machine is made to, over its kind's {@link BUILD}. */
    build?: Partial<IBuild[K]>;
  }

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** Crane's Merchant 4 and Merchant 6, 895 and 1180 mm wide. */
    vendingMachine: keyof typeof SERVICE_CABINET_MODELS.vendingMachine;

    /** A pay station has no read model names. */
    payStation: never;

    /** An ATM has no read model names. */
    atm: never;
  }

  /**
   * The vending machines read: Crane's Merchant 4 and Merchant 6, 895 and 1180
   * mm wide.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's models with the width each gives, metres: a
   * vending machine's Merchant 4 and Merchant 6; the other kinds have one read
   * model.
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<
        IKindModels[K],
        Readonly<Partial<Record<AutoMovieArchetypeMachine.Dimension, number>>>
      >
    >;
  }> = SERVICE_CABINET_MODELS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = SERVICE_CABINET_BANDS;

  /** The fixed producer of each saved kind. */
  export const PRODUCERS = {
    vendingMachine: AutoMovieArchetypeVendingMachine.create,
    payStation: AutoMovieArchetypePayStation.create,
    atm: AutoMovieArchetypeAtm.create,
  } as const satisfies Readonly<
    Record<Kind, (...args: never[]) => IAutoMovieModelDeclaration>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
