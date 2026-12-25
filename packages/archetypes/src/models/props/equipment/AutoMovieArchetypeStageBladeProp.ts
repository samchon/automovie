import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import type { IStageBladeProfile } from "../../../internal/stage-prop-geometry/IStageBladeProfile";
import { STAGE_BLADE_LENGTHS } from "../../../internal/stage-prop-geometry/STAGE_BLADE_LENGTHS";
import { STAGE_BLADE_PROFILES } from "../../../internal/stage-prop-geometry/STAGE_BLADE_PROFILES";
import { createStageBladePropArchetype } from "../../../internal/stage-prop-geometry/createStageBladePropArchetype";
import { AutoMovieArchetypeStageFencingProp } from "./AutoMovieArchetypeStageFencingProp";
import { AutoMovieArchetypeStagePracticeSwordProp } from "./AutoMovieArchetypeStagePracticeSwordProp";
import { AutoMovieArchetypeStageTwoHandedSwordProp } from "./AutoMovieArchetypeStageTwoHandedSwordProp";
import { STAGE_BLADE_COLORS } from "../../../internal/stage-prop-geometry/STAGE_BLADE_COLORS";

/** Declares a padded sword, for sport or the stage. */
export namespace AutoMovieArchetypeStageBladeProp {
  /**
   * A padded sword for sport or the stage: a foil, an épée, a sabre, a shinai or a
   * longsword, or a blade of another `form`. The handle
   * starts at the origin and the rounded end points along +Y. The blade is round
   * on a foil, an épée and a shinai and flat on a sabre and a longsword, its
   * edges toward `+Z` and `-Z`, and narrows from its shoulder to the cap. A
   * bell hangs round the fingers of the fencing forms, a disc covers a shinai's
   * and a bar along Z crosses a longsword's; the sabre's knuckle bow runs before
   * the fingers at `+Z`. The point and, on the cutting silhouettes, the edge of
   * the striking part are the contact regions a touch or a strike reads.
   *
   * Only `length` and `mass` are required: every other size follows the length
   * by the silhouette's own share until the author states it.
   *
   * @param params Scene identity, size in metres and complete mass in kilograms.
   * @returns The padded prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageBladeProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageBladeProp.Affordance,
    AutoMovieArchetypeStageBladeProp.Dimension
  > {
    return createStageBladePropArchetype(params, seed);
  }

  /* Authoring controls for the padded blade silhouette. */
  /** The canonical factories for saved kinds, read after the catalogue loads. */
  export const PRODUCERS = {
    get foil(): (
      params: AutoMovieArchetypeStageFencingProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageFencingProp.Affordance,
      AutoMovieArchetypeStageFencingProp.Dimension
    > {
      return AutoMovieArchetypeStageFencingProp.create;
    },
    get epee(): (
      params: AutoMovieArchetypeStageFencingProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageFencingProp.Affordance,
      AutoMovieArchetypeStageFencingProp.Dimension
    > {
      return AutoMovieArchetypeStageFencingProp.create;
    },
    get sabre(): (
      params: AutoMovieArchetypeStageFencingProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageFencingProp.Affordance,
      AutoMovieArchetypeStageFencingProp.Dimension
    > {
      return AutoMovieArchetypeStageFencingProp.create;
    },
    get shinai(): (
      params: AutoMovieArchetypeStagePracticeSwordProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStagePracticeSwordProp.Affordance,
      AutoMovieArchetypeStagePracticeSwordProp.Dimension
    > {
      return AutoMovieArchetypeStagePracticeSwordProp.create;
    },
    get longsword(): (
      params: AutoMovieArchetypeStageTwoHandedSwordProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageTwoHandedSwordProp.Affordance,
      AutoMovieArchetypeStageTwoHandedSwordProp.Dimension
    > {
      return AutoMovieArchetypeStageTwoHandedSwordProp.create;
    },
  } satisfies Readonly<Record<Kind, unknown>>;

  /** Ordered silhouette names in the digital prop catalogue. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    foil: true,
    epee: true,
    sabre: true,
    shinai: true,
    longsword: true,
  });

  /** A foil, épée, sabre, shinai or longsword display silhouette. */
  export type Kind = "foil" | "epee" | "sabre" | "shinai" | "longsword";

  /**
   * The affordance ids:
   *
   * - `grip`: the shaft handle for posing the performer, approached from `-Z`.
   * - `tip`: the tip of the end cap, facing along `+Y`, the contact a thrust or
   *   a touch is read from.
   * - `edge`: on a sabre, a shinai and a longsword, the striking part's edge on
   *   the `+Z` side, facing `+Z`, as long as that part.
   */
  export type Affordance = "grip" | "tip" | "edge";

  /**
   * The sizes, metres but for `mass`:
   *
   * - `length`, `mass`: the whole prop from the handle's end to the tip, and its
   *   weight, kilograms.
   * - `gripLength`, `gripDiameter`: the handle.
   * - `bladeWidth`, `bladeThickness`: the blade at its root, along Z and X.
   * - `shoulder`: the height at which it begins to narrow faster, where it is
   *   `shoulderWidth` wide.
   * - `tipDiameter`: the round cap at the tip.
   * - `guardWidth`: across the bell or disc, or the length of the crossguard.
   * - `guardThickness`: a bell's wall and its bow, a disc's or a bar's height.
   *
   * Of some silhouettes only, and reported for the others:
   *
   * - `guardDepth`: how far a bell hangs below the handle's top.
   * - `edgeStart`: the height at which the striking part begins, of a blade that
   *   cuts.
   * - `bowReach`: a knuckle bow before the handle's axis.
   * - `bindingWidth`, `bindingDiameter`: a binding below the striking part, along
   *   the blade and across.
   */
  export type Dimension =
    | "length"
    | "mass"
    | "gripLength"
    | "gripDiameter"
    | "bladeWidth"
    | "bladeThickness"
    | "shoulder"
    | "shoulderWidth"
    | "tipDiameter"
    | "guardWidth"
    | "guardThickness"
    | "guardDepth"
    | "edgeStart"
    | "bowReach"
    | "bindingWidth"
    | "bindingDiameter";

  /** The parts and colour of each silhouette where its author says nothing. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> =
    STAGE_BLADE_PROFILES;

  /** What tells one silhouette from another beside its sizes. */
  export type IForm = IStageBladeProfile;

  /** The display length of each silhouette for an author who has none, metres. */
  export const LENGTHS: Readonly<Record<Kind, number>> = STAGE_BLADE_LENGTHS;

  /** A stage silhouette, specified size and model identity. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    /** Mass of the complete prop in kilograms. */
    mass: number;
    /** The padded silhouette. */
    kind: Kind;

    /** What differs from the silhouette's parts in `FORMS`. */
    form?: Readonly<Partial<IForm>>;

    /** Scene-unique model id. */
    id?: string;

    /** What differs from {@link COLORS} and from the blade's in `FORMS`, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Overall length in metres. */
    length: number;
  }

  /** What has a colour of its own. */
  export type Colored = "blade" | "grip" | "guard" | "cap" | "binding";

  /** The authored colours of what stands beside a padded blade whose author states none. */
  export const COLORS: Readonly<Record<Exclude<Colored, "blade">, string>> =
    STAGE_BLADE_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
