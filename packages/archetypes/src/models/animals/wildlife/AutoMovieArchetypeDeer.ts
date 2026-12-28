import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { DEER_ANTLERS } from "../../../internal/quadruped-anatomy/DEER_ANTLERS";
import { DEER_ANTLER_FORM } from "../../../internal/quadruped-anatomy/DEER_ANTLER_FORM";
import { DEER_COHORTS_MEASURES } from "../../../internal/quadruped-anatomy/DEER_COHORTS_MEASURES";
import { DEER_COLORS } from "../../../internal/quadruped-anatomy/DEER_COLORS";
import { DEER_CONSTRUCTION } from "../../../internal/quadruped-anatomy/DEER_CONSTRUCTION";
import type { DeerCohortsName } from "../../../internal/quadruped-anatomy/DeerCohortsName";
import { createDeerArchetype } from "../../../internal/quadruped-anatomy/createDeerArchetype";
import type { CreateCohortQuadrupedAffordance } from "../../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import type { ICreateCohortQuadrupedParams as IcreateCohortQuadrupedParams } from "../../../internal/quadruped-placement/ICreateCohortQuadrupedParams";
import { declareDeerPart } from "../../../internal/animal-parts/declareDeerPart";
import type { AutoMovieArchetypeQuadrupedBody } from "../domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLead } from "../domestic/AutoMovieArchetypeQuadrupedLead";

/** An adult Boso sika deer, the stag with antlers. */
export namespace AutoMovieArchetypeDeer {
  /**
   * A coarse adult Boso sika reference with sex-matched controls and male
   * antlers.
   *
   * Body and antler means come from the 1995 study's October 1992/1993 sample,
   * with different trait counts. The skeletal controls use the older animals in
   * the 1997 skull/limb study; these are not paired specimens. The main-beam
   * base disk is seated inside the head capsule. Source tip width remains the
   * coarse beam-axis tip spacing; the finite tube ends do not reconstruct the
   * measured antler's outer tip surfaces.
   *
   * @param params Optional fixed adult cohort, authored mass, build, antler
   *   presence and form, and lead.
   * @param seed Chooses the cohort where none is named.
   * @returns The authored model and its measurement choices.
   */
  export function create(
    params: AutoMovieArchetypeDeer.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<CreateCohortQuadrupedAffordance> {
    return createDeerArchetype(params, seed);
  }

  /**
   * Explicit previous adult-male reference; its bare mass still comes from the
   * source row.
   */
  export const REFERENCE: Readonly<Required<Pick<IParams, "cohort">>> = {
    cohort: "boso-adult-male",
  };

  /**
   * Bare reference mass may be omitted; authored equipment requires explicit
   * complete mass.
   */
  export interface IParams extends IcreateCohortQuadrupedParams {
    readonly location?: IAutoMovieCompilerLocation;
    /** Fix male4+ or female2+; seeded omission draws between them. */
    cohort?: DeerCohortsName;

    /** Optional complete kilograms; the bare cohort mean when absent. */
    mass?: number;
    /**
     * Whether the deer bears antlers. Absent, it bears what its sex bears: a
     * male has them and a female none. True without a `cohort` makes it the male.
     */
    antlers?: boolean;

    /**
     * The antlers' own form, each size the one of `ANTLER_FORM` where it is
     * absent. It says nothing of whether the deer bears them, which `antlers`
     * does.
     */
    antlerForm?: Readonly<Partial<IAntlerForm>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a color of its own: the `coat`, the `tail` and the `antlers`. */
  export type Colored = keyof typeof DEER_COLORS;

  /** The authored colors of a deer whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = DEER_COLORS;

  /** The stock antlers. Their stock sizes grow with the animal. */
  export const ANTLER_FORM: Readonly<IAntlerForm> = DEER_ANTLER_FORM;

  /** A pair of antlers: the beams and their tines. */
  export type IAntlerForm = IAntlers & IConstruction;

  /**
   * Ochiai and Asada 1995, Chiba 3(2):223-232, Table 7, printed p. 227 (PDF p.
   * 5): Boso males age four or more, measured in October 1992/1993. Table 1
   * gives 24 deer for each antler trait; left/right lengths and base diameters
   * were averaged per deer. The curve length, tip-to-tip width and base ellipse
   * diameters below convert its centimetre means to metres. Curve length
   * follows the antler, not a straight root-to-tip distance.
   * http://www.chiba-muse.or.jp/NATURAL/cms/wp-content/uploads/2024/01/journal_03-2_11ochiai.pdf
   * The body study samples different trait counts. The separate 1997 skull and
   * limb references come from older animals.
   */
  export const ANTLERS: Readonly<IAntlers> = DEER_ANTLERS;

  /**
   * Estimated lean of the beams' roots, tines per beam, their length/main-beam and
   * radius/main-beam ratios and their own lean.
   */
  export const CONSTRUCTION: Readonly<IConstruction> = DEER_CONSTRUCTION;

  /** A mature Boso stag's measured antler sizes, the shape of `ANTLERS`. */
  export interface IAntlers {
    /** Curve length along the antler, not root to tip, metres. */
    curve: number;

    /** Tip-to-tip width, metres. */
    tipWidth: number;

    /** Long diameter of the base ellipse, metres. */
    baseLong: number;

    /** Short diameter of the base ellipse, metres. */
    baseShort: number;
  }

  /** The antlers' estimated tine layout, the shape of `CONSTRUCTION`. */
  export interface IConstruction {
    /**
     * How far each beam's root lies out on the skull from straight above the poll,
     * degrees.
     */
    rootLean: number;

    /** How many tines branch from each main beam. */
    tines: number;

    /** Each tine's length over the main beam's length, a ratio. */
    tineLength: number;

    /** Each tine's radius over the main beam's radius, a ratio. */
    tineRadius: number;

    /** How far each tine leans forward from straight up, degrees. */
    tineLean: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    cohort: kindsOf<DeerCohortsName>(DEER_COHORTS_MEASURES),
  } as const;

  /** What an author may state of a deer that is one part. */
  export interface IPartParams
    extends AutoMovieArchetypeQuadrupedBody.IAnimalPartParams,
      Pick<IParams, "antlers" | "antlerForm"> {
    /** The measured sex; that of {@link REFERENCE} when absent. */
    readonly cohort?: DeerCohortsName;

    /** Its collar and lead, which is stiff. */
    readonly lead?: Omit<AutoMovieArchetypeQuadrupedLead.IParams, "leadCord">;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a deer as one part that stands on its `base`, with the bones of
   * `AutoMovieArchetypeQuadrupedBody.part`. It weighs its cohort's bare mean unless `massKg`
   * states it.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDeerPart(params);
  }
}
