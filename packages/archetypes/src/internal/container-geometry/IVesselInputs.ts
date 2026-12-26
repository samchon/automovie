import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { VESSEL_MODELS } from "./VESSEL_MODELS";

/** What every vessel's declaration takes: its sizes and whose they are. */
export interface IVesselInputs extends AutoMovieArchetypeDetail.IOptions, Partial<
  Record<IVesselInputs.Dimension, number>
> {
  location?: IAutoMovieCompilerLocation;
  id?: string;
  sizes?: "published" | "specimen";
  model?: IVesselInputs.Model;
  colors?: Readonly<Partial<Record<"body", string>>>;
}
export namespace IVesselInputs {
  /** A `bowl`, an `ashtray`, a `saucepan`, a `stockpot` or a `vase`. */
  export type Kind = "bowl" | "ashtray" | "saucepan" | "stockpot" | "vase";

  /** Outside rim span and rim height in metres. Empty model mass uses kilograms. */
  export type Dimension = "diameter" | "height" | "mass";

  /** Correlated outside size, rim height and mass of one bowl or ashtray. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from, `never` for a kind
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

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends AutoMovieArchetypeDetail.IOptions, Partial<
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

    /** What the vessel is made to, over its family's own build. */
    build?: Partial<IBuilds[K]>;

    /** What differs from its family's own colors. */
    colors?: Readonly<Partial<IColors[K]>>;

    /** Closes a saucepan or a stockpot with its lid. Absent, it is open. */
    lid?: K extends "saucepan" | "stockpot" ? true : never;

    /** Scene object ID, defaulting to the kind. */
    id?: string;
  }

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

  /** The wall and floor every vessel has. */
  export interface IWellBuild {
    /** Thickness of the wall, metres. */
    wall: number;

    /** Thickness of the floor, metres. */
    floor: number;

    /** The floor's diameter as a share of the rim's. */
    foot: number;

    /** Roughness of the wall's and the floor's surface, 0 to 1. */
    roughness: number;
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
}
