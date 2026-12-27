import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareKeyBankPart } from "../../internal/part-templates/declareKeyBankPart";
import { declareKeyPart } from "../../internal/part-templates/declareKeyPart";
import { declarePedalPart } from "../../internal/part-templates/declarePedalPart";

/**
 * Pure part templates for keyed repeated control banks, individual keys and hinged foot pedals.
 */
export namespace AutoMovieArchetypeKeyBank {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Bound weight specification for a key or pedal leaf. */
  export type Weight = IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Weight,
    string
  >;

  /** Parameters declaring one sliding key assembly. */
  export interface IKeyParams {
    /** Key cap width along `+X` in metres. */
    readonly width: Measure;

    /** Key cap height along `+Y` in metres. */
    readonly height: Measure;

    /** Key cap length along `+Z` in metres. */
    readonly length: Measure;

    /** Downward key dip travel in metres. */
    readonly stroke: Measure;

    /** Measured mass of the key cap in kilograms when `weight` is omitted. */
    readonly kg: Measure;

    /** Named material; defaults to `"plastic"`. */
    readonly material?: string;

    /** Explicit weight rule overriding measured `kg`. */
    readonly weight?: Weight;

    /** Optional high-detail replacement form for the key cap. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Parameters declaring one hinged foot pedal assembly. */
  export interface IPedalParams {
    /** Pedal plate width along `+X` in metres. */
    readonly width: Measure;

    /** Pedal plate thickness along `+Y` in metres. */
    readonly thickness: Measure;

    /** Pedal plate depth projecting along `+Z` in metres. */
    readonly depth: Measure;

    /** Downward angular travel in degrees. */
    readonly travel: Measure;

    /** Measured mass of the pedal plate in kilograms when `weight` is omitted. */
    readonly kg: Measure;

    /** Named material; defaults to `"steel"`. */
    readonly material?: string;

    /** Explicit weight rule overriding measured `kg`. */
    readonly weight?: Weight;

    /** Optional high-detail replacement form for the pedal plate. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** One keyed occurrence placed structurally on the bank bed. */
  export interface IKeySlot {
    /** Stable key identifying this control and touch face independent of array order. */
    readonly key: string;

    /** Slot X coordinate on the keybed in metres. */
    readonly x: Measure;

    /** Optional slot Y coordinate on the keybed in metres; defaults to `0`. */
    readonly y?: Measure;

    /** Optional slot Z coordinate on the keybed in metres; defaults to `0`. */
    readonly z?: Measure;

    /** Optional per-key visual detail override. */
    readonly detail?: "low" | "high";

    /** Optional per-key deterministic seed override. */
    readonly seed?: number;

    /** Optional per-key named value overrides. */
    readonly values?: Readonly<Record<string, number>>;
  }

  /** One independent pedal mounted onto the instrument bed. */
  export interface IPedalMount {
    /** Public name under which this pedal's control and push site are exported. */
    readonly name: string;

    /** Mount X coordinate in metres. */
    readonly x: Measure;

    /** Mount Y coordinate in metres. */
    readonly y: Measure;

    /** Mount Z coordinate in metres. */
    readonly z: Measure;

    /** Pedal part assembly or part use exposing `base`, `depress` and `push`. */
    readonly part: IAutoMoviePart | IAutoMoviePartUse;
  }

  /** Parameters declaring a repeated keyed bank of controls and optional pedals. */
  export interface IBankParams {
    /** Overall width of the keybed support surface in metres. */
    readonly bedWidth: Measure;

    /** Overall depth of the keybed support surface in metres. */
    readonly bedDepth: Measure;

    /** Reusable key definition instantiated across `keys` via keyed repetition. */
    readonly keyPart: IAutoMoviePart | IAutoMoviePartUse;

    /** Keyed slots placed on the bed; each key exports its own control and touch site. */
    readonly keys: readonly IKeySlot[];

    /** Optional independent foot pedals mounted on the same bed. */
    readonly pedals?: readonly IPedalMount[];

    /** Optional assembly total mass budget in kilograms for allocated children. */
    readonly totalKg?: number;
  }

  /** Declare one sliding key assembly exposing `base`, `press` and `face`. */
  export function key(params: IKeyParams): IAutoMoviePartAssembly {
    return declareKeyPart(params);
  }

  /** Declare one hinged foot pedal assembly exposing `base`, `depress` and `push`. */
  export function pedal(params: IPedalParams): IAutoMoviePartAssembly {
    return declarePedalPart(params);
  }

  /** Declare a keyed repeated bank of controls with independent touch faces and optional pedals. */
  export function create(params: IBankParams): IAutoMoviePartAssembly {
    return declareKeyBankPart(params);
  }
}
