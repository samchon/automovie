import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { STAGE_AXE } from "../../../internal/stage-prop-geometry/STAGE_AXE";
import { STAGE_SHAFT_DISPLAY_HEIGHTS } from "../../../internal/stage-prop-geometry/STAGE_SHAFT_DISPLAY_HEIGHTS";
import { STAGE_WEAPON_FORMS } from "../../../internal/stage-prop-geometry/STAGE_WEAPON_FORMS";
import { createStageWeaponPropArchetype } from "../../../internal/stage-prop-geometry/createStageWeaponPropArchetype";
import { AutoMovieArchetypeStageHammerProp } from "../tool/AutoMovieArchetypeStageHammerProp";
import { AutoMovieArchetypeStageLinkedProp } from "./AutoMovieArchetypeStageLinkedProp";
import { AutoMovieArchetypeStageMaceProp } from "./AutoMovieArchetypeStageMaceProp";
import { AutoMovieArchetypeStagePoleBladeProp } from "./AutoMovieArchetypeStagePoleBladeProp";
import { AutoMovieArchetypeStageShaftProp } from "./AutoMovieArchetypeStageShaftProp";
import { STAGE_WEAPON_COLORS } from "../../../internal/stage-prop-geometry/STAGE_WEAPON_COLORS";

/** Declares a padded weapon on a shaft for the stage, with a head of any form. */
export namespace AutoMovieArchetypeStageWeaponProp {
  /**
   * A padded weapon on a shaft for the stage. The mace has a round
   * ornament, the pike a narrow upright capsule, the shuo a wider elongated
   * oval, and the halberd an axe and a hook beside its capsule. Additional
   * profiles provide blade marks, an offset ornament, and a ball on two hinged
   * links. The model stands from the origin along +Y at rest. The round shaft's
   * grip is approached from -Z.
   *
   * Only `height` and `mass` are required: every other size follows the height
   * by the outline's own share until the author states it.
   *
   * @param params Scene identity, size in metres and complete mass in kilograms.
   * @returns The padded prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageWeaponProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageWeaponProp.Affordance,
    AutoMovieArchetypeStageWeaponProp.Dimension
  > {
    return createStageWeaponPropArchetype(params, seed);
  }

  /* Authoring controls and affordance ids for the stage silhouettes. */
  /** The canonical factories for saved kinds, read after the catalogue loads. */
  export const PRODUCERS = {
    get mace(): (
      params: AutoMovieArchetypeStageMaceProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageMaceProp.Affordance,
      AutoMovieArchetypeStageMaceProp.Dimension
    > {
      return AutoMovieArchetypeStageMaceProp.create;
    },
    get pike(): (
      params: AutoMovieArchetypeStageShaftProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageShaftProp.Affordance,
      AutoMovieArchetypeStageShaftProp.Dimension
    > {
      return AutoMovieArchetypeStageShaftProp.create;
    },
    get shuo(): (
      params: AutoMovieArchetypeStageShaftProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageShaftProp.Affordance,
      AutoMovieArchetypeStageShaftProp.Dimension
    > {
      return AutoMovieArchetypeStageShaftProp.create;
    },
    get halberd(): (
      params: AutoMovieArchetypeStageShaftProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageShaftProp.Affordance,
      AutoMovieArchetypeStageShaftProp.Dimension
    > {
      return AutoMovieArchetypeStageShaftProp.create;
    },
    get longBlade(): (
      params: AutoMovieArchetypeStagePoleBladeProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStagePoleBladeProp.Affordance,
      AutoMovieArchetypeStagePoleBladeProp.Dimension
    > {
      return AutoMovieArchetypeStagePoleBladeProp.create;
    },
    get crescentBlade(): (
      params: AutoMovieArchetypeStagePoleBladeProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStagePoleBladeProp.Affordance,
      AutoMovieArchetypeStagePoleBladeProp.Dimension
    > {
      return AutoMovieArchetypeStagePoleBladeProp.create;
    },
    get sideBlade(): (
      params: AutoMovieArchetypeStagePoleBladeProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStagePoleBladeProp.Affordance,
      AutoMovieArchetypeStagePoleBladeProp.Dimension
    > {
      return AutoMovieArchetypeStagePoleBladeProp.create;
    },
    get serpentBlade(): (
      params: AutoMovieArchetypeStagePoleBladeProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStagePoleBladeProp.Affordance,
      AutoMovieArchetypeStagePoleBladeProp.Dimension
    > {
      return AutoMovieArchetypeStagePoleBladeProp.create;
    },
    get offsetHammer(): (
      params: AutoMovieArchetypeStageHammerProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageHammerProp.Affordance,
      AutoMovieArchetypeStageHammerProp.Dimension
    > {
      return AutoMovieArchetypeStageHammerProp.create;
    },
    get linked(): (
      params: AutoMovieArchetypeStageLinkedProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageLinkedProp.Affordance,
      AutoMovieArchetypeStageLinkedProp.Dimension
    > {
      return AutoMovieArchetypeStageLinkedProp.create;
    },
  } satisfies Readonly<Record<Kind, unknown>>;

  /**
   * The padded silhouette variants admitted by the factory and listed in the
   * catalogue.
   */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    mace: true,
    pike: true,
    shuo: true,
    halberd: true,
    longBlade: true,
    crescentBlade: true,
    sideBlade: true,
    serpentBlade: true,
    offsetHammer: true,
    linked: true,
  });

  /** The authored display silhouettes. */
  export type Kind =
    | "mace"
    | "pike"
    | "shuo"
    | "halberd"
    | "longBlade"
    | "crescentBlade"
    | "sideBlade"
    | "serpentBlade"
    | "offsetHammer"
    | "linked";

  /**
   * The affordance ids. Every form stands along `+Y` on its shaft's foot at the
   * origin, its silhouette in the `XY` plane; each kind builds the subset its
   * own producer lists:
   *
   * - `grip`: every form's hand grip at `gripHeight`, a handle one hand holds in
   *   a power grip round the shaft, `gripLength` long, with `+X` up the shaft and
   *   `+Y` toward `-Z`.
   * - `grip-lower`, `grip-upper`: a pole blade's two hand places at `gripLower`
   *   and `gripUpper`, framed like `grip`.
   * - `shaft`: a pole blade's whole shaft, a bar both hands hold in a two-hand
   *   grip.
   * - `tip`: a pole blade's point at the form's top, a working surface whose `+Y`
   *   runs up along the form.
   * - `tip`: the upper end of a mace's ball and of a pike's, a shuo's and a
   *   halberd's head, its `+Y` up.
   * - `face`: the forward side of a mace's ball.
   * - `edge`: the middle of a pole blade's marked cutting edge on the outline's
   *   `+X` side, or of a halberd's axe, a working surface whose `+Y` is the
   *   edge's outward normal.
   * - `side-edge`: a side blade's ornament edge, framed like `edge`.
   * - `rear`: the back of a pole blade's marked edge cell on the outline's `-X`
   *   side, its `+Y` facing away from the edge, so a scene can tell the cutting
   *   side from the spine; on a halberd the point of its hook.
   * - `face`: an offset hammer's striking face at the middle of its block's `+X`
   *   side, its `+Y` along `+X`.
   * - `link`: a linked form's joint at the shaft's top, a hinge whose `+Y` axis
   *   points out of the silhouette along `+Z`, swinging both links and the
   *   ornament up to 180 degrees.
   * - `link-end`: the joint halfway to the ornament, riding `link`, a hinge whose
   *   axis lies along `+X` at rest, swinging the upper link and the ornament up
   *   to 90 degrees to either side.
   * - `end`: a linked form's ornament top at the form's height, a working surface
   *   with `+Y` up at rest, riding `link-end`.
   */
  export type Affordance =
    | "grip"
    | "grip-lower"
    | "grip-upper"
    | "shaft"
    | "tip"
    | "edge"
    | "side-edge"
    | "rear"
    | "face"
    | "link"
    | "link-end"
    | "end";
  /**
   * The sizes, metres but for `mass`:
   *
   * - `height`, `mass`: the standing prop, and its weight, kilograms.
   * - `shaftDiameter`: the shaft and every hold on it.
   * - `shaftLength`: the shaft from its foot; what height and head leave, and the
   *   author's own only on a linked form.
   * - `gripHeight`, `gripLength`: the one hand's hold, by its middle.
   * - `headWidth`: the head across, a ball's diameter.
   *
   * Of some outlines only, and reported for the others:
   *
   * - `headLength`: the head's height; all but the mace and the linked form.
   * - `headDepth`: through a flat head, an axe or a block.
   * - `headOffset`: the hammer's block from the shaft toward `+X`.
   * - `gripLower`, `gripUpper`: a pole blade's two holds, by their middles.
   * - `axeReach`, `axeLength`, `axeHeight`: an axe from the axis to its
   *   edge, along the edge, and its middle above the foot.
   * - `hookReach`: the hook opposite an axe from the axis.
   * - `sideReach`, `sideLength`: a blade beside the first from the axis, and its
   *   height.
   * - `linkDiameter`: a linked form's two links.
   */
  export type Dimension =
    | "height"
    | "mass"
    | "shaftDiameter"
    | "shaftLength"
    | "headLength"
    | "headWidth"
    | "headDepth"
    | "headOffset"
    | "gripHeight"
    | "gripLength"
    | "gripLower"
    | "gripUpper"
    | "axeReach"
    | "axeLength"
    | "axeHeight"
    | "hookReach"
    | "sideReach"
    | "sideLength"
    | "linkDiameter";

  /** The head of each outline and what stands beside it. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> =
    STAGE_WEAPON_FORMS;

  /** What a weapon has on its shaft. */
  export interface IForm {
    /**
     * Its head: a `ball`, an `upright` bar with round ends, a flat `blade` of the
     * kind's outline, a `block` to one side, or a ball on two `links`. A kind's
     * sizes are those of its head, so an author does not change it.
     */
    head: "ball" | "upright" | "blade" | "block" | "links";

    /** Whether an upright head has an axe and a hook beside it. */
    axe: boolean;

    /** Whether a blade has a smaller one beside it. */
    sideBlade: boolean;

    /** The shaft's colour, as `#rrggbb`. */
    color: string;
  }

  /**
   * The outline of an axe and of the hook opposite: heights of the axe's length, and
   * `corner` of its reach.
   */
  export interface IAxe {
    /** The axe's height where it leaves the head. */
    root: number;

    /** The height of its straight edge. */
    edge: number;

    /** How far out its two corners stand. */
    corner: number;

    /** The hook's height where it leaves the head. */
    hook: number;

    /** How far the hook's point lies below its middle. */
    droop: number;
  }

  /** The axe of an author who states none; an estimate. */
  export const AXE: Readonly<IAxe> = STAGE_AXE;

  /** The display height of each outline for an author who has none, metres. */
  export const HEIGHTS: Readonly<Record<Kind, number>> =
    STAGE_SHAFT_DISPLAY_HEIGHTS;

  /** Stage outline, specified scale, and scene identity. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    /** Mass of the complete prop in kilograms. */
    mass: number;
    /** The padded outline. */
    kind: Kind;

    /** What stands beside the outline's head that differs from `FORMS`. */
    form?: Readonly<Partial<Omit<IForm, "head">>>;

    /** The outline of its axe and hook, over {@link AXE}. */
    axe?: Readonly<Partial<IAxe>>;

    /** Scene-unique model id. */
    id?: string;

    /** What differs from {@link COLORS} and from the shaft's in `FORMS`, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Overall display height in metres. */
    height: number;
  }

  /** What has a colour of its own. */
  export type Colored = "shaft" | "head" | "links";

  /** The authored colours of what a padded shaft carries whose author states none. */
  export const COLORS: Readonly<Record<Exclude<Colored, "shaft">, string>> =
    STAGE_WEAPON_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
