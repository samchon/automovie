import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanPartKeepClear,
  IAutoMovieMotionHumanSeated,
} from "@automovie/interface";
import type { MotionInventory } from "../../motions/package/MotionInventory";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";

/**
 * The scene authoring boundary's types: each action name the site can call
 * paired with its law's own inputs, so the website type check rejects a stale
 * scene input the moment a law changes.
 */
export namespace SceneBuildTypes {
  /** Every name the inventory binds, with its template's own inputs. */
  type Entry = MotionInventory.IActionEntry;

  /** The names a scene can call: every name the inventory binds. */
  export type ActionName = Entry["name"];

  /** The inputs of the template bound under the name. */
  type LawParams<N extends ActionName> = Extract<Entry, IBoundName<N>>["params"];

  interface IBoundName<Name> {
    name: Name;
  }

  /** An object's seat, resolved by the playground adapter before planning. */
  export interface ISeatReference {
    /** Subject id of the object carrying the seat. */
    $seat: string;

    /** Seat affordance id when the object has several. */
    id?: string;
  }

  /** An object's opening, resolved by the playground adapter before planning. */
  interface IApertureReference {
    /** Subject id of the object carrying the opening. */
    $aperture: string;

    /** Aperture affordance id when the object has several. */
    id?: string;
  }

  /**
   * Give an interface the record shape used for serialization without adding
   * keys.
   */
  type PlainParams<P> = P extends object
    ? keyof P extends never
      ? Record<string, never>
      : { [K in keyof P]: P[K] }
    : never;

  /**
   * Law inputs in which a placed object may stand for each seat and each
   * opening that it carries, at any depth and under any name.
   */
  export type ObjectReferences<P> = P extends (...args: never[]) => unknown
    ? P
    : P extends object
      ? { [K in keyof P]: ObjectReferences<P[K]> | Referred<P[K]> }
      : P;

  /** The reference that the site resolves to each member of the type. */
  type Referred<P> = P extends object
    ? Same<P, IAutoMovieMotionHumanSeated.ISeat> extends true
      ? ISeatReference
      : Same<P, IAutoMovieMotionHumanPartKeepClear.IAperture> extends true
        ? IApertureReference
        : never
    : never;

  /**
   * Whether two types are one. Every field of a seat is optional, so a type
   * that merely accepts a seat is told apart by its fields.
   */
  type Same<A, B> = [keyof A, keyof B] extends [keyof B, keyof A]
    ? [A, B] extends [B, A]
      ? true
      : false
    : false;

  /** An action's law inputs with the object references resolved by the site. */
  export type ActionParams<N extends ActionName> = ObjectReferences<
    PlainParams<LawParams<N>>
  >;

  /** Action names whose law takes no required arguments. */
  export type OptionalActionName = {
    [N in ActionName]: Record<never, never> extends ActionParams<N> ? N : never;
  }[ActionName];

  /** Chain operators applied to an authored action. */
  export interface IActionOptions extends Pick<
    IPlaygroundComposition.IAction,
    "anchor" | "catching" | "sync"
  > {
    /** Where the action is interrupted, in the schedule's tagged form. */
    until?: IAutoMovieIntent.IUntil;

    /** Actions layered over this one after their own inputs have been checked. */
    over?: AuthoredAction[];
  }

  interface IBoundAction<Name extends ActionName> extends IActionOptions {
    name: Name;
    params: ActionParams<Name>;
  }

  /** A built-in or registered action paired with its own law inputs. */
  export type AuthoredAction = {
    [N in ActionName]: IBoundAction<N>;
  }[ActionName];

  /** The mutual law factories the site's scenes call, by name. */
  type MutualLaws = typeof MotionInventory.mutuals;

  /** Mutual actions supplied by the installed records used in scene data. */
  type MutualName = keyof MutualLaws;

  /** The role names given by a mutual law. */
  type MutualCast<N extends MutualName> =
    MutualLaws[N] extends MotionInventory.IMutualBinding<infer Role, object>
      ? Readonly<Record<Role, string>>
      : never;

  /** Common inputs given by a mutual law. */
  type MutualParams<N extends MutualName> =
    MutualLaws[N] extends MotionInventory.IMutualBinding<string, infer Params>
      ? ObjectReferences<PlainParams<Params>>
      : never;

  interface IBoundMutual<Name extends MutualName> {
    name: Name;
    cast: MutualCast<Name>;
    params: MutualParams<Name>;
  }

  interface IOptionalMutual<Name extends MutualName> extends Omit<IBoundMutual<Name>, "params"> {
    params?: MutualParams<Name>;
  }

  /** A mutual law's name, cast and inputs agreed at authoring. */
  export type MutualArguments = {
    [N in MutualName]: Record<never, never> extends MutualParams<N>
      ? IOptionalMutual<N>
      : IBoundMutual<N>;
  }[MutualName];

  /** A mutual action paired with its cast and common inputs. */
  export type AuthoredMutual = {
    [N in MutualName]: IBoundMutual<N>;
  }[MutualName];

  /** An authored performer whose actions have matching law inputs. */
  export interface IAuthoredPerformer extends Omit<
    IPlaygroundComposition.IPerformer,
    "actions"
  > {
    /** The performer's own action chain. */
    actions: AuthoredAction[];
  }

  /** The authored data before it enters the playground's serializable format. */
  export interface IAuthoredComposition extends Omit<
    IPlaygroundComposition,
    "performers" | "mutuals"
  > {
    /** The people and their law-checked actions. */
    performers: IAuthoredPerformer[];

    /** The law-checked shared actions. */
    mutuals: AuthoredMutual[];
  }
}
