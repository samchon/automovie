import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { VESSEL_BANDS } from "../../../internal/container-geometry/VESSEL_BANDS";
import { VESSEL_BUILDS } from "../../../internal/container-geometry/VESSEL_BUILDS";
import { VESSEL_COLORS } from "../../../internal/container-geometry/VESSEL_COLORS";
import { VESSEL_MODELS } from "../../../internal/container-geometry/VESSEL_MODELS";
import { VESSEL_UNITS } from "../../../internal/container-geometry/VESSEL_UNITS";
import { createVesselArchetype } from "../../../internal/container-geometry/createVesselArchetype";
import { AutoMovieArchetypeAshtray } from "../household/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeCookingPot } from "../household/AutoMovieArchetypeCookingPot";
import { AutoMovieArchetypeBowl } from "./AutoMovieArchetypeBowl";
import { AutoMovieArchetypeVase } from "./AutoMovieArchetypeVase";

/** Replays saved bowls, ashtrays, cooking pots and vases. */
export namespace AutoMovieArchetypeVessel {
  /**
   * Build the named vessel selected by a saved recipe.
   *
   * @param params Saved kind, optional scene ID and applicable finite
   *   measurements. The model field selects only a bowl or ashtray. The default
   *   ID is the kind.
   * @param seed Numeric seed for omitted band values or catalogue choice.
   *   Without it an omitted value or choice is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeVessel.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeVessel.Affordance,
    AutoMovieArchetypeVessel.Dimension
  > {
    return createVesselArchetype(params, seed);
  }

  /** The existing named factory signatures for each saved vessel selector. */
  export interface IProducers {
    /** The ceramic bowl catalogue constructor. */
    bowl: (
      params: AutoMovieArchetypeBowl.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeBowl.Affordance,
      AutoMovieArchetypeBowl.Dimension
    >;

    /** The glass ashtray catalogue constructor. */
    ashtray: (
      params: AutoMovieArchetypeAshtray.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeAshtray.Affordance,
      AutoMovieArchetypeAshtray.Dimension
    >;

    /** The cooking-pot factory used with `kind: "saucepan"`. */
    saucepan: (
      params: AutoMovieArchetypeCookingPot.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCookingPot.Affordance,
      AutoMovieArchetypeCookingPot.Dimension
    >;

    /** The cooking-pot factory used with `kind: "stockpot"`. */
    stockpot: (
      params: AutoMovieArchetypeCookingPot.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCookingPot.Affordance,
      AutoMovieArchetypeCookingPot.Dimension
    >;

    /** The upright glass vase constructor. */
    vase: (
      params: AutoMovieArchetypeVase.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeVase.Affordance,
      AutoMovieArchetypeVase.Dimension
    >;
  }

  /** Look up the named authoring factory for each admitted saved selector. */
  export const PRODUCERS: Readonly<IProducers> = {
    get bowl(): IProducers["bowl"] {
      return AutoMovieArchetypeBowl.create;
    },
    get ashtray(): IProducers["ashtray"] {
      return AutoMovieArchetypeAshtray.create;
    },
    get saucepan(): IProducers["saucepan"] {
      return AutoMovieArchetypeCookingPot.create;
    },
    get stockpot(): IProducers["stockpot"] {
      return AutoMovieArchetypeCookingPot.create;
    },
    get vase(): IProducers["vase"] {
      return AutoMovieArchetypeVase.create;
    },
  };

  /** The kinds: a `bowl`, an `ashtray`, a `saucepan`, a `stockpot` and a `vase`. */
  export type Kind = "bowl" | "ashtray" | "saucepan" | "stockpot" | "vase";

  /** The five admitted selectors. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    bowl: true,
    ashtray: true,
    saucepan: true,
    stockpot: true,
    vase: true,
  });

  /** Estimated thickness of the wall and floor where a build states none, metres. */
  export const WALL: number = VESSEL_BUILDS.bowl.wall;

  /** Estimated diameter of a cooking pot's rods where a build states none, metres. */
  export const GRIP: number = VESSEL_BUILDS.saucepan.grip;

  /** Estimated length of a saucepan's handle where a build states none, metres. */
  export const HANDLE: number = VESSEL_BUILDS.saucepan.handle!;

  /** The colors of a pot, as `#rrggbb`. */
  export interface IPotColors {
    /** That of the wall and the floor. */
    body: string;

    /** That of the handles and their arms. */
    handle: string;

    /** That of the lid's plate and lip. */
    lid: string;

    /** That of the lid's knob and its stem. */
    knob: string;
  }

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    bowl: Pick<IPotColors, "body">;
    ashtray: Pick<IPotColors, "body">;
    saucepan: IPotColors;
    stockpot: IPotColors;
    vase: Pick<IPotColors, "body">;
  }

  /** The colors where the author states none. */
  export const COLORS: Readonly<IColors> = VESSEL_COLORS;

  /**
   * The `edge` opening and physically supported `inside` floor. Bowls, ashtrays
   * and vases add `body`. A saucepan uses `grip`, and a stockpot uses
   * `leftGrip` at `+X` and `rightGrip` at `-X`. A pot's lid is held by the
   * knob `lidGrip` and raised by the joint `lid`; a pot lid of its own has `seat`. `rest-0` on are
   * the notches of an ashtray's rim, the first between `+X` and `+Z`.
   */
  export type Affordance =
    | "edge"
    | "inside"
    | "body"
    | "grip"
    | "leftGrip"
    | "rightGrip"
    | "lidGrip"
    | "lid"
    | "seat"
    | `rest-${number}`;

  /** The wall and floor every vessel has. */
  export interface IWellBuild {
    /** Thickness of the wall, metres. */
    wall: number;

    /** Thickness of the floor, metres. */
    floor: number;

    /** The floor's diameter as a share of the rim's. */
    foot: number;
  }

  /** The notches a cigarette lies in. */
  export interface INotches {
    /** How many, evenly round the rim. Four keep its whole width both ways. */
    count: number;

    /** How much of the rim each takes, degrees. */
    turn: number;

    /** Their depth as a share of the wall's height. */
    depth: number;
  }

  /** A dish held by its floor, with or without notches in its rim. */
  export interface IDishBuild extends IWellBuild {
    /** What it is fired or cast of. */
    material: "ceramic" | "glass";

    /** The notches a cigarette lies in; a whole rim when absent. */
    notches?: INotches;
  }

  /** An ashtray's well and notches. */
  export interface IAshtrayBuild extends IDishBuild {
    notches: INotches;
  }

  /** A pot's lid, metres. */
  export interface ILidBuild {
    /** Thickness of its plate and of its lip. */
    plate: number;

    /** How deep the lip hangs inside the wall. */
    lip: number;

    /** The room between lip and wall. */
    slack: number;

    /**
     * The knob: its width and height, the height of the stem it stands on, and
     * that stem's width, a share of the knob's.
     */
    knob: { diameter: number; height: number; stem: number; neck: number };

    /** How high the lid lifts. */
    lift: number;
  }

  /**
   * A pot's well, handles and lid, metres. A pot has the handles whose sizes are
   * stated, one long, two at its sides or all three.
   */
  export interface IPotBuild extends IWellBuild {
    /** Diameter of every handle, which hangs as far below the rim. */
    grip: number;

    /** Length of the long handle beyond the wall; none when absent. */
    handle?: number;

    /** The two side handles; none when absent. */
    sides?: ISideHandles;

    lid: ILidBuild;
  }

  /** Two bars along `Z`, one at each side, metres. */
  export interface ISideHandles {
    /** Length of each bar. */
    bar: number;

    /** Distance of a bar from the wall. */
    stand: number;
  }

  /** A saucepan's build, with its long handle. */
  export interface ISaucepanBuild extends IPotBuild {
    handle: number;
  }

  /** A stockpot's build, with its two side handles. */
  export interface IStockpotBuild extends IPotBuild {
    sides: ISideHandles;
  }

  /** The build of each kind. */
  export interface IBuilds {
    bowl: IDishBuild;
    ashtray: IAshtrayBuild;
    saucepan: ISaucepanBuild;
    stockpot: IStockpotBuild;
    vase: IWellBuild;
  }

  /** The builds of vessels whose author states none; the sizes are estimates. */
  export const BUILDS: Readonly<IBuilds> = VESSEL_BUILDS;

  /** Outside rim span and rim height in metres. Empty model mass uses kilograms. */
  export type Dimension = "diameter" | "height" | "mass";

  /** Common units for the five vessel shapes' band or catalogue values. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    VESSEL_UNITS;

  /**
   * Saved selector, scene ID, applicable finite dimensions and optional bowl or
   * ashtray model.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the body, material, admissible measurements and grip arrangement. */
    kind: K;

    /** The catalogue model of a bowl or an ashtray; other kinds ignore it. */
    model?: IKindModels[K];

    /**
     * Whose sizes these are. `published` takes the catalogue model or the bands.
     * A `specimen` states its own diameter, height and mass.
     *
     * @default "published"
     */
    sizes?: "published" | "specimen";

    /** What the vessel is made to, over {@link BUILDS}. */
    build?: Partial<IBuilds[K]>;

    /** What differs from {@link COLORS}. */
    colors?: Readonly<Partial<IColors[K]>>;

    /** Closes a saucepan or a stockpot with its lid. Absent, it is open. */
    lid?: K extends "saucepan" | "stockpot" ? true : never;

    /** Scene object ID, defaulting to the kind. */
    id?: string;
  }

  /** Correlated outside size, rim height and mass of one bowl or ashtray. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** The three recorded bowls. */
    bowl: keyof typeof VESSEL_MODELS.bowl;

    /** The two recorded glass ashtrays. */
    ashtray: keyof typeof VESSEL_MODELS.ashtray;

    /** None: a saucepan has no read models. */
    saucepan: never;

    /** None: a stockpot has no read models. */
    stockpot: never;

    /** None: a vase has no read models. */
    vase: never;
  }

  /** The recorded IDs for three bowls and two glass ashtrays. */
  export type Model = IKindModels[Kind];

  /**
   * Complete bowl and ashtray sizes and masses by model.
   *
   * The IKEA 365+ mass is its packed weight. Without a seed the model is
   * required.
   *
   * @see https://www.ikea.com/gb/en/p/ikea-365-bowl-rounded-sides-white-20278351/
   * @see https://www.thomas-porzellan.de/en-de/bowl-18-cm/10850-408547-13388.html
   * @see https://www.thomas-porzellan.de/en-de/cereal-bowl/10850-408530-15456.html
   * @see https://www.galaxus.de/en/s14/product/nachtmann-cigar-cuba-ashtrays-10169053
   * @see https://www.centrepointstores.com/sa/en/buy-harris-glass-ashtray/p/163634992
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<Record<IKindModels[K], Figures>>;
  }> = VESSEL_MODELS;

  /**
   * Admitted dimensions for cooking pots and vases. Bowls and ashtrays use
   * complete catalogue rows.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = VESSEL_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
