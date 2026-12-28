import type {
  AutoMovieModelUnit,
  IAutoMovieColor,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareMakeupBrushPart } from "../../../internal/household-parts/declareMakeupBrushPart";
import { declareMakeupCompactPart } from "../../../internal/household-parts/declareMakeupCompactPart";
import { declareMascaraTubePart } from "../../../internal/household-parts/declareMascaraTubePart";
import { declareMascaraWandPart } from "../../../internal/household-parts/declareMascaraWandPart";
import { MAKEUP_ITEM_BUILDS } from "../../../internal/makeup-item/MAKEUP_ITEM_BUILDS";
import { MAKEUP_ITEM_COLORS } from "../../../internal/makeup-item/MAKEUP_ITEM_COLORS";
import { MAKEUP_ITEM_DRESSES } from "../../../internal/makeup-item/MAKEUP_ITEM_DRESSES";
import { MAKEUP_ITEM_REFERENCE } from "../../../internal/makeup-item/MAKEUP_ITEM_REFERENCE";
import { MAKEUP_ITEM_UNITS } from "../../../internal/makeup-item/MAKEUP_ITEM_UNITS";
import { createMakeupBrush } from "../../../internal/makeup-item/createMakeupBrush";
import { createMakeupCompact } from "../../../internal/makeup-item/createMakeupCompact";
import { createMascaraTube } from "../../../internal/makeup-item/createMascaraTube";
import { createMascaraWand } from "../../../internal/makeup-item/createMascaraWand";
import { detailMakeupItem } from "../../../internal/makeup-item/detailMakeupItem";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeCompactMirror } from "./AutoMovieArchetypeCompactMirror";

/** Declares a powder compact, a makeup brush, and a mascara tube and its wand. */
export namespace AutoMovieArchetypeMakeupItem {
  /**
   * Declare a grooming item resting on the floor at Y zero.
   *
   * The `compactMirror` kind is a shut powder compact with a mirrored lid; the
   * `makeupBrush` kind lies along `+Z` on its butt and its bristles; the
   * `mascaraTube` kind stands open on its foot; the `mascaraWand` kind lies along
   * `+Z` on its cap and its brush. Either brush bends to a stated `give`. A stated
   * colour puts powder or mascara on them, which a channel brings on or wears off.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeMakeupItem.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMakeupItem.Affordance,
    AutoMovieArchetypeMakeupItem.Dimension
  > {
    return dressModel(
      createKind(params, seed),
      detail,
      MAKEUP_ITEM_DRESSES[params.kind],
      () => detailMakeupItem(params),
    );
  }

  /**
   * The four kinds of item:
   *
   * - `compactMirror`: a powder compact with a mirrored lid.
   * - `makeupBrush`: a brush with a domed head.
   * - `mascaraTube`: an open mascara tube.
   * - `mascaraWand`: the capped brush that closes the tube.
   */
  export type Kind =
    | "compactMirror"
    | "makeupBrush"
    | "mascaraTube"
    | "mascaraWand";

  /**
   * Places and controls:
   *
   * - `lid`: a compact's lid hinge; `grip`, `mirrorFace`, `pan` and `lidTab`:
   *   the hold across its base from below, mirror, powder and opening tab.
   * - `grip`: a brush's precision hold on its handle; `tip`: its bristle tips.
   * - `tubeBody`, `wandSeat`: a mascara tube's hold and the shoulder round its
   *   neck.
   * - `capGrip`, `wandTip`, `seat`: a mascara wand's cap, the end of its brush and
   *   the rim of its cap. The wand closes the tube when its `seat` coincides with
   *   the tube's `wandSeat`.
   */
  export type Affordance =
    | "lid"
    | "grip"
    | "mirrorFace"
    | "pan"
    | "lidTab"
    | "tip"
    | "tubeBody"
    | "wandSeat"
    | "seat"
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

  /**
   * What an author may state of a brush, in metres: `buttDiameter` (0.7 of
   * `handleDiameter`), `bristleBelly`, how far from the ferrule the bristles are
   * widest (0.6 of `bristleLength`), and `bristleTip`, the diameter of their end
   * (0.3 of `bristleDiameter`).
   */
  export type BrushOpenDimension =
    | "buttDiameter"
    | "bristleBelly"
    | "bristleTip";

  /**
   * The mascara tube's measurements, metres except `mass` in kilograms.
   * `capLength` and `capDiameter` are those of the wand it takes.
   */
  export type MascaraTubeDimension =
    | "tubeLength"
    | "tubeDiameter"
    | "wallThickness"
    | "capLength"
    | "capDiameter"
    | "mass";
  /**
   * What an author may state of a mascara tube, in metres: `neckLength`, how far
   * the neck stands out of the shoulder (0.4 of `capLength`). It fits a wand
   * whose `skirtDepth` is no shorter.
   */
  export type MascaraTubeOpenDimension = "neckLength";

  /**
   * The mascara wand's measurements, metres except `mass` in kilograms.
   * `tubeLength` and `wallThickness` are those of the tube it closes.
   */
  export type MascaraWandDimension =
    | "tubeLength"
    | "wallThickness"
    | "capLength"
    | "capDiameter"
    | "stemLength"
    | "stemDiameter"
    | "brushLength"
    | "brushDiameter"
    | "mass";
  /**
   * What an author may state of a mascara wand, in metres: `skirtDepth`, how far
   * the cap is hollow for the tube's neck (0.45 of `capLength`).
   */
  export type MascaraWandOpenDimension = "skirtDepth";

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
   * - `buttDiameter`, `bristleBelly`, `bristleTip`, `neckLength`, `skirtDepth`: the
   *   open sizes, which follow the others unless the author states them.
   */
  export type Dimension =
    | CompactDimension
    | BrushDimension
    | BrushOpenDimension
    | MascaraTubeDimension
    | MascaraTubeOpenDimension
    | MascaraWandDimension
    | MascaraWandOpenDimension;
  function createKind(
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
      case "mascaraTube":
        return createMascaraTube(params, seed);
      case "mascaraWand":
        return createMascaraWand(params, seed);
    }
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MAKEUP_ITEM_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = {
    compactMirror: {},
    makeupBrush: {},
    mascaraTube: {},
    mascaraWand: {},
  };

  /** One layout of each kind, sourced as {@link REFERENCE} states. */
  export interface IReference {
    /** One compact. */
    readonly compactMirror: Readonly<Record<CompactDimension, number>>;

    /** One brush. */
    readonly makeupBrush: Readonly<Record<BrushDimension, number>>;

    /** One mascara tube. */
    readonly mascaraTube: Readonly<Record<MascaraTubeDimension, number>>;

    /** The wand of that tube. */
    readonly mascaraWand: Readonly<Record<MascaraWandDimension, number>>;
  }

  /**
   * One layout for each kind, for display and for callers without a measured
   * specimen. The compact's diameter and thickness, the brush's whole length
   * and mass and the mascara's diameter and whole length are makers'; every
   * other figure is an estimate. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = MAKEUP_ITEM_REFERENCE;

  /** What of a brush, a tube with its mascara and a wand has a colour of its own. */
  export type Colored = keyof typeof MAKEUP_ITEM_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = MAKEUP_ITEM_COLORS;

  /** How a brush is made. */
  export interface IBrushBuild {
    /** Where its handle is thickest, of the handle's length from the butt. */
    belly: number;
  }

  /** How a mascara wand is made. */
  export interface IWandBuild {
    /** Where the brush is widest, of its length from the rod. */
    belly: number;

    /** Radius of the brush at its end, of its widest. */
    tip: number;

    /** The rounded closed end of the cap. */
    end: ICapEnd;

    /** How far the rod runs into the cap beyond the skirt, of the cap's length. */
    root: number;
  }

  /** The closed end of a cap. */
  export interface ICapEnd {
    /** Radius of its flat, of the cap's. */
    radius: number;

    /** Length of its round, of the cap's. */
    length: number;
  }

  /** The builds of a brush and a wand. */
  export interface IBuilds {
    /** A brush. */
    makeupBrush: IBrushBuild;

    /** A mascara wand. */
    mascaraWand: IWandBuild;
  }

  /** The builds of items whose author states none; all of it is an estimate. */
  export const BUILDS: Readonly<IBuilds> = MAKEUP_ITEM_BUILDS;

  /** Any kind's parameters. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (
    | ICompactParams
    | IBrushParams
    | IMascaraTubeParams
    | IMascaraWandParams
  );

  /** The compact's parameters. */
  export interface ICompactParams extends Record<CompactDimension, number> {
    /** Selects the compact. */
    kind: "compactMirror";

    /** What the case is made to, over the clamshell of {@link AutoMovieArchetypeCompactMirror.BUILDS}. */
    build?: Partial<AutoMovieArchetypeCompactMirror.IClamshellBuild>;

    /**
     * What differs from the clamshell of
     * {@link AutoMovieArchetypeCompactMirror.COLORS}, as `#rrggbb`.
     */
    colors?: Readonly<
      Partial<Record<AutoMovieArchetypeCompactMirror.ClamshellColored, string>>
    >;

    /**
     * Linear colour of the powder that covers the pan. The channel `worn` then bares the
     * pan again, from 0 to 1. The pan is bare when absent.
     */
    powder?: Pick<IAutoMovieColor, "r" | "g" | "b">;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `makeupItem`. */
    id?: string;
  }

  /** The brush's parameters. */
  export interface IBrushParams
    extends
      Record<BrushDimension, number>,
      Partial<Record<BrushOpenDimension, number>> {
    /** Selects the brush. */
    kind: "makeupBrush";

    /** What the brush is made to, over {@link BUILDS}. */
    build?: Partial<IBrushBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * How far the ends of the bristles go aside at the most, metres. The channel `lean` then
     * bends them from -1 to 1, down at 1 as the thing lies. Stiff when absent.
     */
    give?: number;

    /**
     * Linear colour of the powder that the brush takes up. The channel `powder` then
     * brings it on the bristles, from 0, clean, to 1. They stay clean when absent.
     */
    powder?: Pick<IAutoMovieColor, "r" | "g" | "b">;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `makeupItem`. */
    id?: string;
  }

  /** The mascara tube's parameters. */
  export interface IMascaraTubeParams
    extends
      Record<MascaraTubeDimension, number>,
      Partial<Record<MascaraTubeOpenDimension, number>> {
    /** Selects the mascara tube. */
    kind: "mascaraTube";

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The mascara in it. The tube looks empty when absent. */
    mascara?: IMascara;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `makeupItem`. */
    id?: string;
  }

  /** What stands in a mascara tube. */
  export interface IMascara {
    /**
     * How much of the tube's hollow it fills, from zero to one. The channel `filling`
     * takes from it: minus `level` is used up.
     */
    level: number;

    /**
     * Its density, kilograms per cubic metre. The tube's `mass` is then that of the
     * empty tube; when absent it includes the mascara.
     */
    density?: number;
  }

  /** The mascara wand's parameters. */
  export interface IMascaraWandParams
    extends
      Record<MascaraWandDimension, number>,
      Partial<Record<MascaraWandOpenDimension, number>> {
    /** Selects the mascara wand. */
    kind: "mascaraWand";

    /** What the wand is made to, over {@link BUILDS}. */
    build?: Partial<IWandBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * How far the ends of the brush go aside at the most, metres. The channel `lean` then
     * bends them from -1 to 1, down at 1 as the thing lies. Stiff when absent.
     */
    give?: number;

    /**
     * Linear colour of the mascara that the brush takes up. The channel `mascara` then
     * brings it on, from 0, clean, to 1. The brush stays clean when absent.
     */
    mascara?: Pick<IAutoMovieColor, "r" | "g" | "b">;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `makeupItem`. */
    id?: string;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      compactMirror: true,
      makeupBrush: true,
      mascaraTube: true,
      mascaraWand: true,
    }),
  } as const;

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What any kind states beside its sizes. */
  export interface ISharedPartParams {
    /** Mass, kilograms. Absent, the item of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** What differs from the powder compact of {@link REFERENCE}. */
  export interface ICompactPartParams
    extends
      ISharedPartParams,
      Readonly<Partial<Record<Exclude<CompactDimension, "mass">, PartMeasure>>> {
    /** Selects the compact, also when absent. */
    readonly kind?: "compactMirror";

    /** What the case is made to, over the clamshell of {@link AutoMovieArchetypeCompactMirror.BUILDS}. */
    readonly build?: Readonly<Partial<AutoMovieArchetypeCompactMirror.IClamshellBuild>>;

    /** What differs from the clamshell of {@link AutoMovieArchetypeCompactMirror.COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<
      Partial<Record<AutoMovieArchetypeCompactMirror.ClamshellColored, string>>
    >;
  }

  /** What differs from the makeup brush of {@link REFERENCE}. */
  export interface IBrushPartParams
    extends
      ISharedPartParams,
      Readonly<
        Partial<Record<Exclude<BrushDimension, "mass"> | BrushOpenDimension, PartMeasure>>
      > {
    /** Selects the brush. */
    readonly kind: "makeupBrush";

    /** What the brush is made to, over {@link BUILDS}. */
    readonly build?: Readonly<Partial<IBrushBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What differs from the mascara tube of {@link REFERENCE}. */
  export interface IMascaraTubePartParams
    extends
      ISharedPartParams,
      Readonly<
        Partial<
          Record<Exclude<MascaraTubeDimension, "mass"> | MascaraTubeOpenDimension, PartMeasure>
        >
      > {
    /** Selects the mascara tube. */
    readonly kind: "mascaraTube";

    /** The mascara in it, with the control `filling`. The tube is empty when absent. */
    readonly mascara?: Readonly<IMascara>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What differs from the mascara wand of {@link REFERENCE}. */
  export interface IMascaraWandPartParams
    extends
      ISharedPartParams,
      Readonly<
        Partial<
          Record<
            Exclude<MascaraWandDimension, "mass" | "tubeLength"> | MascaraWandOpenDimension,
            PartMeasure
          >
        >
      > {
    /** Selects the mascara wand. */
    readonly kind: "mascaraWand";

    /** What the wand is made to, over {@link BUILDS}. */
    readonly build?: Readonly<Partial<IWandBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What any kind is made of as a part. */
  export type IPartParams =
    | ICompactPartParams
    | IBrushPartParams
    | IMascaraTubePartParams
    | IMascaraWandPartParams;

  /**
   * Declare a grooming item that rests on the origin. Its hairs are stiff and clean.
   *
   * - `compactMirror`: shut on its base, with `lid` behind its `-Z` edge, `grip` under the
   *   base, `lidTab` in front, `mirrorFace` inside the lid and `pan` on the powder's pan.
   * - `makeupBrush`: along `+Z` on its butt and its widest bristles, with `grip` round the
   *   handle and `tip` at the end of the bristles.
   * - `mascaraTube`: open on its foot, with `tubeBody` round it and `wandSeat` on the shoulder
   *   round its neck. `filling` changes the mascara where it is stated.
   * - `mascaraWand`: along `+Z` on the rim of its cap and its widest hairs, with `capGrip`,
   *   `wandTip` and `seat`, the rim. The tube is shut where `seat` meets `wandSeat`.
   *
   * @param params The kind and what differs from {@link REFERENCE} and {@link BUILDS}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    switch (params.kind) {
      case undefined:
      case "compactMirror":
        return declareMakeupCompactPart(params, REFERENCE.compactMirror);
      case "makeupBrush":
        return declareMakeupBrushPart(params, REFERENCE.makeupBrush, BUILDS.makeupBrush);
      case "mascaraTube":
        return declareMascaraTubePart(params, REFERENCE.mascaraTube);
      case "mascaraWand":
        return declareMascaraWandPart(params, REFERENCE.mascaraWand, BUILDS.mascaraWand);
    }
  }
}
