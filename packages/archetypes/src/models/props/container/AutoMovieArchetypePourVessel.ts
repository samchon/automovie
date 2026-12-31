import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartCage,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { POUR_VESSEL_BUILDS } from "../../../internal/container-geometry/POUR_VESSEL_BUILDS";
import { POUR_VESSEL_COLORS } from "../../../internal/container-geometry/POUR_VESSEL_COLORS";
import { POUR_VESSEL_MODELS } from "../../../internal/container-geometry/POUR_VESSEL_MODELS";
import { createPourVesselArchetype } from "../../../internal/container-geometry/createPourVesselArchetype";
import { declarePourVesselPart } from "../../../internal/container-parts/declarePourVesselPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A ceramic serving cup or pouring pitcher. */
export namespace AutoMovieArchetypePourVessel {
  /**
   * Build a rigid ceramic serving cup or pouring pitcher. Both stand at
   * the base centre with +Y up and a loop handle on the -Z side. The upward
   * `mouth` socket lies at the centre of the open rim. The cup's `lip` is on the
   * +Z inner rim, and the pitcher's is on its +Z projecting spout.
   *
   * The pitcher has a tapered open body with a spout opposite its handle, a
   * layout documented on Chesapeake Pottery's tankard pitcher at The Met
   * (https://www.metmuseum.org/art/collection/search/768777).
   *
   * It is empty unless `contents` says what stands in it. The channel `filling`
   * then adds to the stated share, and with a `stream` the channel `pouring`, a
   * share of its greatest flow, lets it run out over the `lip`.
   *
   * @param params Vessel kind, scene id, the read model or its author's own
   *   sizes.
   * @param seed Draws one of {@link MODELS} whole when `params` names none.
   *   Without a seed an open choice is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypePourVessel.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePourVessel.Affordance,
    AutoMovieArchetypePourVessel.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createPourVesselArchetype(physical, seed),
      detail,
      FITTING_DETAILS.pourVessel,
    );
  }

  /**
   * The serving vessel variants admitted by the factory and listed in the
   * catalogue.
   */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    cup: true,
    pitcher: true,
  });

  /** The receiving cup or the pouring pitcher. */
  export type Kind = "cup" | "pitcher";

  /** The open `mouth`, the pouring `lip` and the loop `grip` a hand hooks. */
  export type Affordance = "mouth" | "lip" | "grip";

  /** Rim height and diameter in metres, and empty mass in kilograms. */
  export type Dimension = "height" | "diameter" | "mass";

  /** The read vessels of each kind. */
  export interface IKindModels {
    /** BHS tabletop's stackable cup and its coffee cup. */
    cup: keyof typeof POUR_VESSEL_MODELS.cup;

    /** La Poterie de Taizé's Cruche 08 and Form & Refine's Alcoa pitcher. */
    pitcher: keyof typeof POUR_VESSEL_MODELS.pitcher;
  }

  /** A read vessel, whose height, diameter and mass belong together. */
  export type Model = IKindModels[Kind];

  /** The published sizes and mass of each read vessel. */
  export const MODELS: Readonly<{
    [K in Kind]: Readonly<
      Record<
        IKindModels[K],
        { readonly fixed: Readonly<Record<Dimension, number>> }
      >
    >;
  }> = POUR_VESSEL_MODELS;

  /** How a vessel is made, metres unless stated. */
  export interface IBuild {
    /** Thickness of the wall. */
    wall: number;

    /** Thickness of the floor. */
    floor: number;

    /** The base's diameter as a share of the rim's. */
    base: number;

    /** Radius of the handle's bar. */
    bar: number;

    /** Clear height of the loop, level with the middle of the vessel. */
    loop: number;

    /** Clear depth of the loop behind the rim. */
    opening: number;

    /** The spout at `+Z`; a cup has none. */
    spout: ISpout;
  }

  /** How the rim is drawn out into a spout. */
  export interface ISpout {
    /** How far the tip stands out, as a share of the rim's radius. */
    reach: number;

    /** How far the rim beside the tip stands out, as a share of the reach. */
    shoulder: number;
  }

  /** The build of each kind. */
  export type IBuilds = Record<Kind, IBuild>;

  /** The builds of vessels whose author states none; the sizes are estimates. */
  export const BUILDS: Readonly<IBuilds> = POUR_VESSEL_BUILDS;

  /** What has a color of its own: the `vessel`. {@link IContents} states that of what stands in it. */
  export type Colored = "vessel";

  /** The color of each kind where the author states none. */
  export const COLORS: Readonly<Record<Kind, Readonly<Record<Colored, string>>>> = POUR_VESSEL_COLORS;

  /** What stands in a vessel. */
  export interface IContents {
    /** The share of the room up to the rim that it fills at rest, from 0 to 1. */
    share: number;

    /** Its color, as `#rrggbb`. */
    color: string;

    /**
     * Its density, kilograms per cubic metre, by which whoever carries the vessel
     * bears it. Absent, its weight is left out. The `mass` stays the vessel's own.
     */
    density?: number;

    /** How it runs out over the `lip`. Absent, nothing pours. */
    stream?: IStream;
  }

  /** What runs out over the lip. */
  export interface IStream {
    /** The flow at a `pouring` of 1, cubic metres each second. */
    flow: number;

    /** Speed at which it leaves the lip, metres per second. */
    speed: number;

    /** How far below the lip it ends, metres, such as in the cup under it. */
    falls: number;
  }

  /** Select a serving vessel and optionally fix its size, mass, build and contents. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which silhouette to construct. */
    kind: Kind;

    /** Unique scene id; the vessel's name when absent. */
    id?: string;

    /**
     * Whose sizes these are. `published` takes a read vessel whole. A `specimen`
     * states its own height, diameter and mass.
     *
     * @default "published"
     */
    sizes?: "published" | "specimen";

    /**
     * The read vessel, one of its kind's {@link MODELS}. Absent, the seed draws
     * one that agrees with every measurement stated here. A specimen has none.
     */
    model?: Model;

    /** What the vessel is made to, over {@link BUILDS}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What stands in it. Absent, it is empty. */
    contents?: IContents;

    /** Vertical distance in metres from the base to the rim. */
    height?: number;

    /** Outside rim diameter in metres across X, excluding the spout. */
    diameter?: number;

    /** Empty vessel mass in kilograms. */
    mass?: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** A cup or a pitcher by its read model, with what differs from it. */
  export type IPartParams = ICupPartParams | IPitcherPartParams;

  /** A cup. */
  export interface ICupPartParams extends ISharedPartParams {
    readonly kind: "cup";

    /** The read cup that gives the sizes its author leaves out; `smartCoffee` when absent. */
    readonly model?: IKindModels["cup"];

    /**
     * One continuous drawing of the cup and its built-in handle, in metres
     * from the base centre. The wall and posts retain their solids, mass and
     * sites. A separately supplied handle keeps its own drawing.
     */
    readonly surface?: IAutoMoviePartCage;
  }

  /** A pitcher, which an absent kind means too. */
  export interface IPitcherPartParams extends ISharedPartParams {
    readonly kind?: "pitcher";

    /** The read pitcher that gives the sizes its author leaves out; `taizeCruche` when absent. */
    readonly model?: IKindModels["pitcher"];
  }

  interface ISharedPartParams {
    /** Outside diameter at the rim without the spout, metres. */
    readonly diameter?: PartMeasure;

    /** Height of the rim, metres. */
    readonly height?: PartMeasure;

    /** Thickness of the wall and the floor, metres; those of {@link BUILDS} when absent. */
    readonly wall?: PartMeasure;

    /** What it is made of; ceramic when absent. */
    readonly matter?: IObjectPart.Matter;

    /**
     * Another handle. Its port `base` comes to the wall at the middle of the vessel, `+Y`
     * outward toward `-Z` and `+X` up, and it has the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /** What stands in it, and how it runs out over the `lip`. Absent, it is empty. */
    readonly contents?: IContents;

    /**
     * Mass of the empty vessel, kilograms. Absent, a read vessel has its own mass and any
     * other one weighs by its wall.
     */
    readonly kg?: number;
  }

  /**
   * Declare an empty cup or pitcher standing on the origin, its handle toward `-Z`.
   *
   * It has `rest`, `inside`, `mouth`, `edge`, `leftGrip`, `rightGrip`, the handle's `grip` and
   * the `lip` at `+Z`, over which it pours.
   *
   * @param params What differs from the read vessel.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePourVesselPart(params);
  }
}
