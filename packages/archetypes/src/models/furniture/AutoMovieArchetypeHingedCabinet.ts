import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { declareStoragePart } from "../../internal/part-templates/furniture/declareStoragePart";
import type { STORAGE_MODELS } from "../../internal/storage-mechanisms/STORAGE_MODELS";
import { createHingedCabinetArchetype } from "../../internal/storage-mechanisms/createHingedCabinetArchetype";
import { type AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

/** Constructs wardrobes and lockers whose doors swing and carry pulls. */
export namespace AutoMovieArchetypeHingedCabinet {
  /**
   * Build a wardrobe or a single-tier locker.
   *
   * Every door carries a pull near its free edge. A locker stands on legs and
   * has a hat shelf inside.
   *
   * @example
   *   const wardrobe = AutoMovieArchetypeHingedCabinet.create({
   *     location,
   *     kind: "wardrobe",
   *     model: "CLIP top 110",
   *     height: 2,
   *     mass: 70,
   *   });
   *
   * @param params Cabinet kind, optional scene ID, sizes and hinge or body-size
   *   choice. Defaults to ID `storage`.
   * @param seed Numeric seed for the model choice. Without it a model left free
   *   is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeHingedCabinet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHingedCabinet.Affordance,
    AutoMovieArchetypeStorage.Dimension
  > {
    return createHingedCabinetArchetype(params, seed);
  }

  /** The storage family's sizes that a hinged cabinet has. */
  export type Dimension = SharedDimension | "legs" | "legWidth" | "shelfHeight";

  /** The sizes both kinds have. */
  export type SharedDimension = Extract<
    AutoMovieArchetypeStorage.Dimension,
    | "depth"
    | "height"
    | "leaf"
    | "mass"
    | "panel"
    | "pullClearance"
    | "pullDiameter"
    | "pullHeight"
    | "pullInset"
    | "pullLength"
    | "swing"
    | "width"
  >;

  /**
   * The affordance ids. The cabinet faces `+Z`:
   *
   * - `push`: both kinds' `+X` side face at its middle, where the cabinet is
   *   pushed to move it, a surface whose `+Y` points out along `+X`, the
   *   cabinet's `depth` across and its full height tall.
   * - `top`: both kinds' top face at its centre, an unrotated surface frame with
   *   `+Y` up, the `width` by the `depth`.
   * - `leftDoor`, `rightDoor`: a wardrobe's two doors' hinges on the `+X` and
   *   `-X` outer edges of the front, at `pullHeight`. Each hinge's `+Y` is the
   *   vertical axis and its `+X` runs along the leaf toward the middle; each
   *   door swings out toward `+Z` up to the drawn `swing` and carries its
   *   pull.
   * - `leftPull`, `rightPull`: a wardrobe's two pulls, `pullInset` either side of
   *   the middle where the doors meet, at `pullHeight` and `pullClearance` off
   *   the doors. Each is an upright handle a hand pulls in a power grip, with
   *   `+X` up and `+Y` along `+Z`, and rides its door; the grasp exists at one
   *   turn only.
   * - `door`: a locker's door hinge on the front's `-X` edge at `pullHeight`, its
   *   `+Y` the vertical axis down and its `+X` along the door toward `+X`. The
   *   door opens toward `+Z` up to `swing`.
   * - `doorPull`: a locker's pull, as a wardrobe's, near the door's free edge.
   * - `shelf1`: a locker's hat shelf, `shelfHeight` above the locker's bottom, an
   *   unrotated stack-top with `+Y` up whose footprint is the inside width by
   *   the inside depth, where things are set.
   */
  export type Affordance =
    | "door"
    | "doorPull"
    | "leftDoor"
    | "leftPull"
    | "push"
    | "rightDoor"
    | "rightPull"
    | `shelf${number}`
    | "top";

  /** Selects wardrobe hinge geometry or locker body size. */
  export type IParams = IWardrobeParams | ILockerParams;

  /**
   * Blum CLIP top models with 95 or 110 degrees of wardrobe door travel, or
   * `specimen` with the author's own `swing`.
   */
  export type Hinge = keyof typeof STORAGE_MODELS.wardrobe | "specimen";

  /**
   * Paired width and depth of a Lyon single-tier locker body in inches, or
   * `specimen` with the author's own `width` and `depth`.
   */
  export type LockerSize = keyof typeof STORAGE_MODELS.locker | "specimen";

  /** Optional scene ID and the sizes both kinds have. */
  export type IBaseParams = Pick<
    AutoMovieArchetypeStorage.IParams,
    "location" | "id" | "colors" | "detail" | SharedDimension
  >;

  /**
   * Wardrobe options including dimensions and a catalogue hinge controlling
   * both door travels.
   */
  export interface IWardrobeParams extends IBaseParams {
    /** Selects the two-leaf wardrobe. */
    kind: "wardrobe";

    /**
     * Selects the two doors' shared travel. Required for a wardrobe
     * without a seed.
     */
    model?: Hinge;
  }

  /**
   * Single-tier steel locker options. Body width and depth come together from
   * the catalogue size.
   */
  export interface ILockerParams
    extends
      IBaseParams,
      Pick<
        AutoMovieArchetypeStorage.IParams,
        "legs" | "legWidth" | "shelfHeight"
      > {
    /** Selects the single-tier locker. */
    kind: "locker";

    /**
     * Selects body width by depth in inches. Required for a locker without a
     * seed.
     */
    model?: LockerSize;
  }

  /** Lists the two kind values accepted by `create`. */
  export const KINDS: readonly IParams["kind"][] = kindsOf<IParams["kind"]>({
    wardrobe: true,
    locker: true,
  });

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    wardrobe: { mass: 70, height: 2 },
    locker: { mass: 35 },
  } as const;

  /** What a cabinet part is made to: its kind and any size over the reference of that kind. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** A two-door wardrobe or a single-tier locker. Default `wardrobe`. */
    readonly kind?: IParams["kind"];

    /**
     * A wardrobe's hinge or a locker's width by depth. Absent, it is the middle one of its
     * catalogue.
     */
    readonly model?: Exclude<Hinge | LockerSize, "specimen">;

    /** Mass of the empty cabinet, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a wardrobe or a locker as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStoragePart({ kind: "wardrobe", ...params });
  }
}
