import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { STAGE_BLADE_LENGTHS } from "../../../internal/stage-prop-geometry/STAGE_BLADE_LENGTHS";
import { createStageBladePropArchetype } from "../../../internal/stage-prop-geometry/createStageBladePropArchetype";
import { AutoMovieArchetypeStageFencingProp } from "./AutoMovieArchetypeStageFencingProp";
import { AutoMovieArchetypeStagePracticeSwordProp } from "./AutoMovieArchetypeStagePracticeSwordProp";
import { AutoMovieArchetypeStageTwoHandedSwordProp } from "./AutoMovieArchetypeStageTwoHandedSwordProp";

/** Constructs the stage blade prop archetype from its recipe. */
export namespace AutoMovieArchetypeStageBladeProp {
  /**
   * A digital padded blade silhouette for sport or theatrical staging. The handle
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
   * - `point`: the tip of the end cap, facing along `+Y`, the contact a thrust or
   *   a touch is read from.
   * - `edge`: on a sabre, a shinai and a longsword, the striking part's edge on
   *   the `+Z` side, facing `+Z`, as long as that part.
   */
  export type Affordance = "grip" | "point" | "edge";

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
   * - `guardDepth`: how far a bell hangs below the handle's top; foil, épée and
   *   sabre.
   * - `edgeStart`: the height at which the striking part begins; sabre, shinai
   *   and longsword.
   * - `bowReach`: a sabre's knuckle bow before the handle's axis.
   * - `bindingWidth`: a shinai's binding below the striking part.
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
    | "bindingWidth";

  /** The display length of each silhouette for an author who has none, metres. */
  export const LENGTHS: Readonly<Record<Kind, number>> = STAGE_BLADE_LENGTHS;

  /** A stage silhouette, specified size and model identity. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** Mass of the complete prop in kilograms. */
    mass: number;
    /** The padded silhouette. */
    kind: Kind;

    /** Scene-unique model id. */
    id?: string;

    /** Overall length in metres. */
    length: number;
  }
}
