import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { MAKEUP_ITEM_REFERENCE } from "../../../internal/makeup-item/MAKEUP_ITEM_REFERENCE";
import { MAKEUP_ITEM_UNITS } from "../../../internal/makeup-item/MAKEUP_ITEM_UNITS";
import { createMakeupBrush } from "../../../internal/makeup-item/createMakeupBrush";
import { createMakeupCompact } from "../../../internal/makeup-item/createMakeupCompact";
import { createMascaraWand } from "../../../internal/makeup-item/createMascaraWand";

/** Declares a powder compact, a makeup brush and a mascara. */
export namespace AutoMovieArchetypeMakeupItem {
  /**
   * Declare a grooming item resting on the floor at Y zero.
   *
   * The `compactMirror` kind is a shut powder compact with a mirrored lid; the
   * `makeupBrush` kind lies along `+Z` on its butt and its bristles; the
   * `mascaraWand` kind stands on its tube with the wand screwed in.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeMakeupItem.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMakeupItem.Affordance,
    AutoMovieArchetypeMakeupItem.Dimension
  > {
    switch (params.kind) {
      case "compactMirror":
        return createMakeupCompact(params, seed);
      case "makeupBrush":
        return createMakeupBrush(params, seed);
      case "mascaraWand":
        return createMascaraWand(params, seed);
    }
  }

  /**
   * The three kinds of item:
   *
   * - `compactMirror`: a powder compact with a mirrored lid.
   * - `makeupBrush`: a brush with a soft head.
   * - `mascaraWand`: a mascara tube and its wand.
   */
  export type Kind = "compactMirror" | "makeupBrush" | "mascaraWand";

  /**
   * Places and controls:
   *
   * - `lid`: a compact's lid hinge; `grip`, `mirrorFace`, `pan` and `lidTab`:
   *   the hold across its base from below, mirror, powder and opening tab.
   * - `grip`: a brush's precision hold on its handle; `tip`: its bristle tips.
   * - `wand`: a mascara's wand sliding up clear of the tube's neck; `tubeBody`,
   *   `capGrip` and `wandTip`: the tube, the cap and the brush's end.
   */
  export type Affordance =
    | "lid"
    | "grip"
    | "mirrorFace"
    | "pan"
    | "lidTab"
    | "tip"
    | "wand"
    | "tubeBody"
    | "capGrip"
    | "wandTip";

  /** The compact's measurements, metres except `mass` in kilograms. */
  export type CompactDimension = "diameter" | "thickness" | "mass";

  /** The brush's measurements, metres except `mass` in kilograms. */
  export type BrushDimension =
    | "handleLength"
    | "handleDiameter"
    | "ferruleLength"
    | "ferruleDiameter"
    | "bristleLength"
    | "bristleDiameter"
    | "mass";

  /** The mascara's measurements, metres except `mass` in kilograms. */
  export type MascaraDimension =
    | "tubeLength"
    | "tubeDiameter"
    | "wallThickness"
    | "capLength"
    | "capDiameter"
    | "stemLength"
    | "stemDiameter"
    | "brushLength"
    | "brushDiameter"
    | "mass";

  /**
   * Every measurement of any kind:
   *
   * - `diameter`, `thickness`: the shut compact.
   * - `handleLength`, `handleDiameter`: the brush's handle.
   * - `ferruleLength`, `ferruleDiameter`: its metal ferrule.
   * - `bristleLength`, `bristleDiameter`: its head.
   * - `tubeLength`, `tubeDiameter`, `wallThickness`: the mascara's tube.
   * - `capLength`, `capDiameter`: its cap.
   * - `stemLength`, `stemDiameter`, `brushLength`, `brushDiameter`: the wand.
   * - `mass`: the whole item.
   */
  export type Dimension = CompactDimension | BrushDimension | MascaraDimension;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MAKEUP_ITEM_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { compactMirror: {}, makeupBrush: {}, mascaraWand: {} };

  /** One authored layout of each kind; no product was measured for it. */
  export interface IReference {
    /** One authored compact. */
    readonly compactMirror: Readonly<Record<CompactDimension, number>>;

    /** One authored brush. */
    readonly makeupBrush: Readonly<Record<BrushDimension, number>>;

    /** One authored mascara. */
    readonly mascaraWand: Readonly<Record<MascaraDimension, number>>;
  }

  /**
   * One authored layout for each kind, for display and for callers without a
   * measured specimen. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = MAKEUP_ITEM_REFERENCE;

  /** Any kind's parameters. */
  export type IParams = ICompactParams | IBrushParams | IMascaraParams;

  /** The compact's parameters. */
  export interface ICompactParams extends Record<CompactDimension, number> {
    /** Selects the compact. */
    kind: "compactMirror";

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `makeupItem`. */
    id?: string;
  }

  /** The brush's parameters. */
  export interface IBrushParams extends Record<BrushDimension, number> {
    /** Selects the brush. */
    kind: "makeupBrush";

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `makeupItem`. */
    id?: string;
  }

  /** The mascara's parameters. */
  export interface IMascaraParams extends Record<MascaraDimension, number> {
    /** Selects the mascara. */
    kind: "mascaraWand";

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `makeupItem`. */
    id?: string;
  }
}
