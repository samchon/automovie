import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareZipperPouchPart } from "../../../internal/container-parts/declareZipperPouchPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { ZIPPER_POUCH_COLORS } from "../../../internal/handheld-accessories/ZIPPER_POUCH_COLORS";
import { createZipperPouchArchetype } from "../../../internal/handheld-accessories/createZipperPouchArchetype";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A stationary pouch whose straight zipper opens its mouth. */
export namespace AutoMovieArchetypeZipperPouch {
  /**
   * A stationary accessory pouch whose straight zipper opens a hollow interior.
   *
   * The origin is beneath the centre of the base and the tab travels along +X.
   * The built example uses the Kokka lined zipper pouch's 21 cm opening, 12 cm
   * height, 10 cm gusset and nominal 20 cm zipper
   * (https://kokka-fabric.com/en/wp-content/uploads/sites/2/2024/11/CS583_Zipper_Pouch_E.pdf).
   * The model sets its own inward stop allowances. Four short pairs of lips
   * swing clear independently, behind the moving tab. This approximates a
   * flexible pouch mouth with rigid pieces. The side panels are stiff, or hang
   * limp from the mouth and the base where the author measured their cloth.
   *
   * @param params Source location, the author's own sizes, the cloth and an
   *   optional scene id.
   * @returns A closed pouch declaration with tab, brace, stops and lip articulation.
   */
  export function create(
    params: AutoMovieArchetypeZipperPouch.IParams,
  ): IAutoMovieModelDeclaration<string, Dimension> {
    const { detail, ...physical } = params;
    return dressModel(
      createZipperPouchArchetype(physical),
      detail,
      FITTING_DETAILS.zipperPouch,
    );
  }

  /**
   * The dimensions, as `ISize` explains them, and `lip`, the length of one lip
   * along the mouth, which the compiler finds.
   */
  export type Dimension = keyof ISize | "lip";

  /** A pouch's sizes, metres, degrees and kilograms. */
  export interface ISize {
    /** The pouch along its zipper, metres. */
    width: number;

    /** The pouch across its zipper, metres. */
    depth: number;

    /** From the base to the mouth, metres. */
    height: number;

    /** The thickness of the cloth, metres. */
    skin: number;

    /** The mouth sewn shut at each end, metres. */
    seam: number;

    /** The tab's length along the zipper, metres. */
    tab: number;

    /** The tab's height over the mouth, metres. */
    tabRise: number;

    /** The tab's thickness, metres. */
    tabThickness: number;

    /** The tab across the zipper, forward from its stem's far side, metres. */
    tabDepth: number;

    /** The stem under the tab across the zipper, metres. */
    stemDepth: number;

    /** An end stop's height over the mouth and its extent across it, metres. */
    stopHeight: number;
    stopDepth: number;

    /** How far the stem runs past a lip's far edge until that lip is open, metres. */
    lipRun: number;

    /**
     * From the zipper forward to the site `brace`, where the other hand holds the
     * mouth, metres; 0.32 of `depth` when absent.
     */
    brace?: number;

    /** How far the tab runs, metres. */
    travel: number;

    /** How far a lip swings up, degrees. */
    opening: number;

    /** The empty pouch's mass, kilograms. */
    mass: number;
  }

  /** What of a pouch has a colour of its own; without one, its cloth looks like cloth. */
  export type Colored = keyof typeof ZIPPER_POUCH_COLORS | "cloth";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Exclude<Colored, "cloth">, string>> = ZIPPER_POUCH_COLORS;

  /** Authorable parameters for the zipper pouch producer. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** The model id, unique in a scene; `zipperPouch` when absent. */
    id?: string;

    /** Sizes in place of those of the cited pouch. */
    fixed?: Readonly<Partial<ISize>>;

    /** The cloth's colour and what differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What was measured of the side panels' cloth; absent, they are stiff. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** Sizes and mass of a pouch, metres and degrees. Absent sizes are those of the cited pouch. */
  export interface IPartParams extends Readonly<Partial<Omit<ISize, "mass">>> {
    /** Measured side panel cloth, warp along +Y. Without it the panels are stiff. */
    readonly sheet?: IParams["sheet"];

    /**
     * Mass of the empty pouch, kilograms. Absent, the cited pouch has its own mass and any
     * other one weighs by its cloth.
     */
    readonly kg?: number;
  }

  /**
   * Declare a pouch standing on the origin with its mouth along `X`.
   *
   * The control `zipper` draws the tab along `+X`, and four pairs of lips, `frontLip1` and
   * `backLip1` to `frontLip4` and `backLip4`, part behind it. The tab is pinched at `thumb` and
   * `index` while the other hand holds the mouth at `brace`. It has `rest`, `inside` and
   * `mouth`.
   *
   * @param params What differs from the cited pouch.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareZipperPouchPart(params);
  }
}
