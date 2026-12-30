import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { CLINICAL_BUILDS } from "../../../internal/clinical-medical/CLINICAL_BUILDS";
import { CLINICAL_COLORS } from "../../../internal/clinical-medical/CLINICAL_COLORS";
import { CLINICAL_UNITS } from "../../../internal/clinical-medical/CLINICAL_UNITS";
import { clinicalChestDrawing } from "../../../internal/clinical-medical/clinicalChestDrawing";
import { clinicalDress } from "../../../internal/clinical-medical/clinicalDress";
import { createClinicalMedicalArchetype } from "../../../internal/clinical-medical/createClinicalMedicalArchetype";
import { declareClinicalMedicalPart } from "../../../internal/clinical-medical/declareClinicalMedicalPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares the equipment of a clinical examination and first aid. */
export namespace AutoMovieArchetypeClinicalMedical {
  /**
   * Declare a stethoscope, syringe, needle cap, thermometer, bandage roll or
   * stretcher lying on height zero.
   *
   * Use `detail: "high"` to show the bell and ear tips of a stethoscope, the finned hub
   * and lipped stopper of a syringe, the flutes of a needle cap, the domed probe and
   * key of a thermometer, or the grips and rubber feet of a stretcher.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...own } = params;
    return dressModel(
      createClinicalMedicalArchetype(own, seed),
      detail,
      clinicalDress[own.kind],
      () => own.kind === "stethoscope"
        ? [{ part: "chest", form: clinicalChestDrawing(own.build?.chest ?? BUILDS.stethoscope.chest) }]
        : [],
    );
  }

  /** The kind of equipment. A syringe comes without its needle cap. */
  export type Kind =
    | "stethoscope"
    | "syringe"
    | "needleCap"
    | "medicalThermometer"
    | "bandageRoll"
    | "stretcher";

  /**
   * - Stethoscope: `chestpiece`, the face of the diaphragm; `chestGrip`, the
   *   neck above it that the fingers hold; `leftEarpiece`, `rightEarpiece`,
   *   `neckDrape`, and `tubeRoot` in the yoke, from which a limp tube hangs.
   * - Syringe: `barrelGrip`, `flange`, `needleTip`, `capSeat` on the hub, and the
   *   `plunger` slider with `plungerPad`, the thumb rest's outer face that moves
   *   with it.
   * - Needle cap: `grip` and `seat`, the rim of its open end. The cap is on when
   *   its `seat` coincides with the syringe's `capSeat`.
   * - Thermometer: `grip`, `probeTip`, `face`, the `button` and its top
   *   `buttonPad`, which moves with it.
   * - Bandage roll: `rollCore` spans the bore. `tailEnd` follows the cloth.
   *   The slider `settle` lets the roll sink
   *   onto its tail as the channel `unwound` thins it.
   * - Stretcher: `leftHeadGrip`, `rightHeadGrip`, `leftFootGrip`,
   *   `rightFootGrip`, `top`, which goes down by `sag` as the channel
   *   `load` goes to 1.
   */
  export type Affordance =
    | "chestpiece"
    | "chestGrip"
    | "leftEarpiece"
    | "rightEarpiece"
    | "neckDrape"
    | "tubeRoot"
    | "barrelGrip"
    | "flange"
    | "needleTip"
    | "capSeat"
    | "seat"
    | "plunger"
    | "plungerPad"
    | "grip"
    | "probeTip"
    | "face"
    | "button"
    | "buttonPad"
    | "rollCore"
    | "tailEnd"
    | "settle"
    | "leftHeadGrip"
    | "rightHeadGrip"
    | "leftFootGrip"
    | "rightFootGrip"
    | "top";

  /**
   * Sizes and travels in metres and the mass in kilograms. A needle cap takes the
   * `barrelDiameter` and `needleLength` of the syringe it fits.
   */
  export type Dimension =
    | "chestDiameter"
    | "chestThickness"
    | "tubeDiameter"
    | "stemLength"
    | "armLength"
    | "earSpread"
    | "earDiameter"
    | "barrelLength"
    | "barrelDiameter"
    | "flangeDiameter"
    | "needleLength"
    | "needleDiameter"
    | "capLength"
    | "stroke"
    | "length"
    | "width"
    | "thickness"
    | "probeLength"
    | "probeDiameter"
    | "buttonSize"
    | "travel"
    | "diameter"
    | "coreDiameter"
    | "tailLength"
    | "tailThickness"
    | "poleDiameter"
    | "handleLength"
    | "footHeight"
    | "sag"
    | "mass";

  /** Parameters of any kind. */
  export type IParams =
    | IStethoscopeParams
    | ISyringeParams
    | INeedleCapParams
    | IThermometerParams
    | IBandageParams
    | IStretcherParams;

  /** Source location, optional scene ID and the dimensions of a kind. */
  export interface IShared
    extends
      Partial<Record<Exclude<Dimension, "sag">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
  }

  /** Parameters of a stethoscope. */
  export interface IStethoscopeParams extends IShared {
    kind: "stethoscope";

    /** What it is made to, over {@link BUILDS}. */
    build?: Partial<IStethoscopeBuild>;

    /** What differs from {@link COLORS}. */
    colors?: Readonly<Partial<IColors["stethoscope"]>>;

    /** What was measured of the tube's whole cross section; stiff when absent. */
    tube?: IAutoMovieModelLine.IMatter;
  }

  /** Parameters of a syringe. */
  export interface ISyringeParams extends IShared {
    kind: "syringe";

    /** What it is made to, over {@link BUILDS}. */
    build?: Partial<ISyringeBuild>;

    /** What differs from {@link COLORS}. */
    colors?: Readonly<Partial<IColors["syringe"]>>;
  }

  /** Parameters of a needle cap. */
  export interface INeedleCapParams extends IShared {
    kind: "needleCap";

    /** What it is made to, over {@link BUILDS}. */
    build?: Partial<INeedleCapBuild>;

    /** What differs from {@link COLORS}. */
    colors?: Readonly<Partial<IColors["needleCap"]>>;
  }

  /** Parameters of a thermometer. */
  export interface IThermometerParams extends IShared {
    kind: "medicalThermometer";

    /** What it is made to, over {@link BUILDS}. */
    build?: Partial<IThermometerBuild>;

    /** What differs from {@link COLORS}. */
    colors?: Readonly<Partial<IColors["medicalThermometer"]>>;
  }

  /** Parameters of a bandage roll. */
  export interface IBandageParams extends IShared {
    kind: "bandageRoll";

    /** What it is made to, over {@link BUILDS}. */
    build?: Partial<IBandageBuild>;

    /** What differs from {@link COLORS}. */
    colors?: Readonly<Partial<IColors["bandageRoll"]>>;

    /** Measured cloth of the unwound tail. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** Parameters of a stretcher. */
  export type IStretcherParams = IShared & Canvas & {
    kind: "stretcher";

    /** What it is made to, over {@link BUILDS}. */
    build?: Partial<IStretcherBuild>;

    /** What differs from {@link COLORS}. */
    colors?: Readonly<Partial<IColors["stretcher"]>>;
  };

  /** A measured sheet and a prescribed load profile are alternative ways to describe the canvas. */
  export type Canvas<Drop extends PartMeasure = number> =
    | {
        /** Drop at the middle under a patient, metres. The canvas stays flat when absent. */
        readonly sag?: Drop;
        readonly sheet?: never;
      }
    | {
        /** Measured cloth held between the two poles. */
        readonly sheet: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
        readonly sag?: never;
      };

  /** How a stethoscope is made. */
  export interface IStethoscopeBuild {
    /** The chestpiece. */
    chest: IChestpiece;

    /** Diameter of the metal tubes to the ears, in tube diameters. */
    earTube: number;

    /** Diameter of the metal stem at the chestpiece, in tube diameters. */
    chestStem: number;

    /** Diameter of the spring between the arms, in tube diameters. */
    spring: number;

    /** The yoke between tube and arms, in tube diameters. */
    yoke: IYoke;

    /** Where the arms turn back to the ears. */
    bow: IBow;

    /** How much of the tube may lie across a nape, of the length to the chestpiece. */
    drape: number;
  }

  /** A chestpiece, its widths of its diameter. */
  export interface IChestpiece {
    /** The neck between diaphragm and bell. */
    neck: number;

    /** Where the metal stem ends inside that neck, from its axis. */
    stem: number;

    /** The bell. */
    bell: number;

    /** The bell's mouth. */
    cup: number;

    /** The disc of the diaphragm. */
    diaphragm: number;

    /** Heights over what it lies on, of its thickness. */
    heights: IChestpieceHeights;
  }

  /** Heights of a chestpiece, rising, of its thickness. */
  export interface IChestpieceHeights {
    /** The top of the diaphragm's disc. */
    disc: number;

    /** The top of the wide rim. */
    rim: number;

    /** Both ends of the neck. */
    waist: readonly [number, number];

    /** The mouth of the bell. */
    bell: number;
  }

  /** The yoke, in tube diameters. */
  export interface IYoke {
    width: number;
    length: number;

    /** The slant of its edges. */
    bevel: number;

    /** Where each arm leaves it, from its middle. */
    arms: number;
  }

  /** Where each arm turns back to its ear. */
  export interface IBow {
    /** Its place from the middle, of the ears' spread. */
    out: number;

    /** Its place behind the yoke, of the arms' length. */
    back: number;
  }

  /** How a syringe is made, in barrel diameters unless stated. */
  export interface ISyringeBuild {
    /** Thickness of the barrel's wall. */
    wall: number;

    /** Thickness of flange, seal and thumb rest. */
    plate: number;

    /** Where the barrel narrows to the hub. */
    shoulder: IShoulder;

    /** The hub that holds the needle. */
    hub: IHub;

    /** The crossed webs of the plunger's rod. */
    rod: IRod;

    /** Width of a graduation, of the barrel's length. */
    line: number;

    /**
     * How far a graduation stands out of the barrel and the seal keeps off its bore,
     * so that no two faces lie in one place, of the radius of either.
     */
    clear: number;

    /** Diameter of the thumb rest, of the flange's. */
    rest: number;

    /** Start of each graduation from the barrel's middle, in shares of its length toward the needle. */
    marks: readonly number[];
  }

  /** The shoulder of a barrel, in barrel diameters. */
  export interface IShoulder {
    /** The straight part before it narrows. */
    rim: number;

    /** Its whole length. */
    length: number;

    /** Its narrow end. */
    width: number;
  }

  /** The rod of a plunger, in barrel diameters. */
  export interface IRod {
    /** From edge to edge of a web. */
    width: number;

    /** Thickness of a web. */
    web: number;
  }

  /** The hub of a needle, in barrel diameters. */
  export interface IHub {
    width: number;
    length: number;
  }

  /** How a needle cap is made, in the barrel diameters of its syringe. */
  export interface INeedleCapBuild {
    /** Hub to enclose, taken from the syringe's build. Defaults to the reference hub. */
    hub?: IHub;

    /** Its outer diameter. */
    width: number;

    /** Its inner diameter. */
    bore: number;

    /** Thickness of its closed end. */
    end: number;
  }

  /** How a thermometer is made. */
  export interface IThermometerBuild {
    /** Thickness of the cover, of the case's. */
    cover: number;

    /** The cover's outline. */
    plate: IPlate;

    /** The slanted edge of the case, of its thickness. */
    bevel: number;

    /** The window over the screen. */
    window: IWindow;

    /** The screen in the window. */
    screen: IScreen;

    /** Place of the key from the case's middle, of its length. */
    key: number;

    /** Width of the hole that the key goes down through, of the key's. */
    keyhole: number;

    /** The tapered nose before the probe. */
    nose: INose;

    /** Height of the probe's axis, of the case's thickness. */
    axis: number;

    /** Where the fingers close on the case. */
    grip: IGrip;
  }

  /** The outline of a thermometer's cover. */
  export interface IPlate {
    /** Of the case's length. */
    length: number;

    /** Of the case's width. */
    width: number;

    /** Radius of its corners, of the case's width. */
    corner: number;
  }

  /** The nose of a thermometer. */
  export interface INose {
    /** Of the case's length. */
    length: number;

    /** Its diameter at the case, of the case's thickness. */
    root: number;

    /** Its diameter at the probe, of the probe's. */
    tip: number;
  }

  /** A grip on a thermometer's case, of its length. */
  export interface IGrip {
    /** Its middle from the case's. */
    along: number;
    length: number;
  }

  /** The screen of a thermometer. */
  export interface IScreen {
    /** Its length and width, of the window's. */
    fill: number;

    /** Of the case's thickness. */
    thickness: number;
  }

  /** The window of a thermometer. */
  export interface IWindow {
    /** Its middle from the case's, of the length. */
    along: number;

    /** Its size, of the case's length. */
    length: number;

    /** Its size across, of the case's width. */
    width: number;

    /** Radius of its corners, of the case's width. */
    corner: number;
  }

  /** How a bandage lies. */
  export interface IBandageBuild {
    /** How far the tail starts behind the roll's middle, of its diameter. */
    under: number;
  }

  /** How a stretcher is made. */
  export interface IStretcherBuild {
    /** Place of a spreader and its feet from the middle, of the length. */
    spreaders: number;

    /** Length of a pole's sleeve, of the length. */
    sleeve: number;

    /** Diameter of a spreader, of a pole's. */
    bar: number;

    /** Diameter of a foot, of a pole's. */
    foot: number;

    /** Diameter of a hand grip, of a pole's. */
    grip: number;

    /** Length of a hand grip, of the handle's. */
    gripLength: number;
  }

  /** The build of each kind. */
  export interface IBuilds {
    stethoscope: IStethoscopeBuild;
    syringe: ISyringeBuild;
    needleCap: INeedleCapBuild;
    medicalThermometer: IThermometerBuild;
    bandageRoll: IBandageBuild;
    stretcher: IStretcherBuild;
  }

  /** The builds whose author states none; the sizes are estimates. */
  export const BUILDS: Readonly<IBuilds> = CLINICAL_BUILDS;

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    /** `metal` is that of the chestpiece and the arms. */
    stethoscope: { tube: string; metal: string; diaphragm: string; tips: string };

    /** The flange has the `barrel`'s; `marks` are the graduations. */
    syringe: {
      barrel: string;
      plunger: string;
      marks: string;
      hub: string;
      needle: string;
      seal: string;
    };

    needleCap: { cap: string };

    /** The nose has the `case`'s. */
    medicalThermometer: {
      case: string;
      cover: string;
      probe: string;
      screen: string;
      key: string;
    };

    bandageRoll: { cloth: string };

    /** The sleeves have the `canvas`'s and the feet the `spreaders`'. */
    stretcher: { canvas: string; poles: string; spreaders: string; grips: string };
  }

  /** The colors where the author states none. */
  export const COLORS: Readonly<IColors> = CLINICAL_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CLINICAL_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = {
    stethoscope: {},
    syringe: {},
    needleCap: {},
    medicalThermometer: {},
    bandageRoll: {},
    stretcher: {},
  };

  /** One size of each kind, in metres and kilograms; an estimate. */
  export const REFERENCE = {
    stethoscope: {
      chestDiameter: 0.046,
      chestThickness: 0.02,
      tubeDiameter: 0.01,
      stemLength: 0.5,
      armLength: 0.25,
      earSpread: 0.14,
      earDiameter: 0.014,
      mass: 0.15,
    },
    syringe: {
      barrelLength: 0.07,
      barrelDiameter: 0.016,
      flangeDiameter: 0.03,
      needleLength: 0.025,
      needleDiameter: 0.0008,
      stroke: 0.05,
      mass: 0.011,
    },
    needleCap: {
      barrelDiameter: 0.016,
      needleLength: 0.025,
      capLength: 0.036,
      mass: 0.001,
    },
    medicalThermometer: {
      length: 0.11,
      width: 0.018,
      thickness: 0.011,
      probeLength: 0.025,
      probeDiameter: 0.003,
      buttonSize: 0.008,
      travel: 0.0008,
      mass: 0.015,
    },
    bandageRoll: {
      diameter: 0.06,
      coreDiameter: 0.012,
      width: 0.075,
      tailLength: 0.08,
      tailThickness: 0.001,
      mass: 0.04,
    },
    stretcher: {
      length: 1.9,
      width: 0.55,
      poleDiameter: 0.035,
      handleLength: 0.18,
      thickness: 0.006,
      footHeight: 0.08,
      mass: 7,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      stethoscope: true,
      syringe: true,
      needleCap: true,
      medicalThermometer: true,
      bandageRoll: true,
      stretcher: true,
    }),
  } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Shared part inputs for clinical and first-aid equipment. */
  export interface IPartShared
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "sag">, PartMeasure>>> {
    /** Mass of the equipment, kilograms. */
    readonly kg?: number;
  }

  /** Part inputs for any clinical medical kind. */
  export type IPartParams =
    | (IPartShared & {
        readonly kind?: "stethoscope";
        readonly build?: Partial<IStethoscopeBuild>;
        readonly colors?: Readonly<Partial<IColors["stethoscope"]>>;
        readonly tube?: IAutoMovieModelLine.IMatter;
      })
    | (IPartShared & {
        readonly kind: "syringe";
        readonly build?: Partial<ISyringeBuild>;
        readonly colors?: Readonly<Partial<IColors["syringe"]>>;
      })
    | (IPartShared & {
        readonly kind: "needleCap";
        readonly build?: Partial<INeedleCapBuild>;
        readonly colors?: Readonly<Partial<IColors["needleCap"]>>;
      })
    | (IPartShared & {
        readonly kind: "medicalThermometer";
        readonly build?: Partial<IThermometerBuild>;
        readonly colors?: Readonly<Partial<IColors["medicalThermometer"]>>;
      })
    | (IPartShared & {
        readonly kind: "bandageRoll";
        readonly build?: Partial<IBandageBuild>;
        readonly colors?: Readonly<Partial<IColors["bandageRoll"]>>;

        /** Measured cloth of the unwound tail. */
        readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
      })
    | (IPartShared & Canvas<PartMeasure> & {
        readonly kind: "stretcher";
        readonly build?: Partial<IStretcherBuild>;
        readonly colors?: Readonly<Partial<IColors["stretcher"]>>;
      });

  /**
   * Declare clinical or first-aid equipment as a composable part.
   *
   * Join the syringe's `capSeat` port to the cap's `seat` port. Both share
   * their contact's frame, with local +Y along the needle toward its tip.
   * Bind a prescribed stretcher drop in metres from the enclosing draw.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareClinicalMedicalPart(params, REFERENCE);
  }
}
