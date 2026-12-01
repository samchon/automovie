import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeAtm } from "./AutoMovieArchetypeAtm";
import { AutoMovieArchetypePayStation } from "./AutoMovieArchetypePayStation";
import { AutoMovieArchetypeVendingMachine } from "./AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { ServiceCabinetData } from "./internal/ServiceCabinetData";
import { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

/** Constructs the machine archetype from its recipe. */
export namespace AutoMovieArchetypeMachine {
  /**
   * Read a saved machine recipe and call the corresponding fixed producer.
   *
   * @param params The saved kind and its recorded model, dimensions or
   *   identifier.
   * @param seed The seed used by the selected producer under the original draw
   *   key.
   * @returns The selected fixture in its original frame.
   * @throws {AutoMovieArchetypeRefusal} For a rejected model or dimension.
   */
  export function create(
    params: AutoMovieArchetypeMachine.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeMachine.Affordance,
    AutoMovieArchetypeMachine.Dimension
  > {
    const kind: AutoMovieArchetypeMachine.Kind = params.kind;

    // Saved recipes may state any model. The canonical draw checks it against this kind's table.
    return AutoMovieArchetypeMachine.PRODUCERS[kind](params, seed);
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
  export const KINDS: readonly Kind[] = ["vendingMachine", "payStation", "atm"];

  /**
   * The affordance ids:
   *
   * - `front`: the front face, `+Z`.
   * - `side`: the `+X` side face.
   * - `key5`, `cardReader`, `cash`, `receipt`, `screen`: an ATM's No. 5 key (a
   *   button), card reader, cash slot and receipt slot (sockets) and
   *   touchscreen (a surface), each at NCR's read place.
   */
  export type Affordance =
    | "front"
    | "side"
    | "key5"
    | "cardReader"
    | "cash"
    | "receipt"
    | "screen";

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
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeMachine.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    width: "m",
    height: "m",
    depth: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Which machine. */
    kind: K;

    /**
     * A vending machine's model; drawn from the seed when absent. Other kinds
     * have none.
     */
    model?: IKindModels[K];

    /** The model's id, unique in a scene; `machine` when absent. */
    id?: string;
  }

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** Crane's Merchant 4 and Merchant 6, 895 and 1180 mm wide. */
    vendingMachine: "Merchant 4" | "Merchant 6";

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
   * Each kind's models with the width each gives, metres, the default first: a
   * vending machine's Merchant 4 and Merchant 6; the other kinds have one read
   * model.
   */
  export const MODELS: typeof AutoMovieArchetypeMachine.MODELS = {
    vendingMachine: {
      "Merchant 4": { width: 0.895 },
      "Merchant 6": { width: 1.18 },
    },
  };

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeMachine.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeMachine.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = {
    vendingMachine: {
      height: AutoMovieArchetypeBand.metres(
        1.83,
        1.83,
        ServiceCabinetData.MERCHANT,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.813,
        0.813,
        ServiceCabinetData.MERCHANT,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        250,
        350,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    atm: {
      width: AutoMovieArchetypeBand.metres(
        0.77,
        0.77,
        `${ServiceCabinetData.NCR}: the fascia`,
      ),
      height: AutoMovieArchetypeBand.metres(
        1.575,
        1.575,
        ServiceCabinetData.NCR,
      ),
      depth: AutoMovieArchetypeBand.metres(0.8, 0.8, ServiceCabinetData.NCR),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        250,
        400,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    payStation: {
      width: AutoMovieArchetypeBand.metres(
        0.29,
        0.29,
        `${ServiceCabinetData.STRADA}: the body`,
      ),
      height: AutoMovieArchetypeBand.metres(
        1.488,
        1.488,
        `${ServiceCabinetData.STRADA}: the body`,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.328,
        0.328,
        `${ServiceCabinetData.STRADA}: the body`,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        60,
        90,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
  };

  /** The fixed producer of each saved kind. */
  export const PRODUCERS = {
    vendingMachine: AutoMovieArchetypeVendingMachine.create,
    payStation: AutoMovieArchetypePayStation.create,
    atm: AutoMovieArchetypeAtm.create,
  } as const satisfies Readonly<
    Record<Kind, (...args: never[]) => AutoMovieArchetype>
  >;
}
