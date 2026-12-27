import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { scaled } from "../../internal/authored-measures/scaled";
import { PART_FRAMES } from "../../internal/part-templates/PART_FRAMES";
import { declareHandledToolPart } from "../../internal/part-templates/declareHandledToolPart";
import { declareSolidPart } from "../../internal/part-templates/declareSolidPart";
import { partFrame } from "../../internal/part-templates/partFrame";
import { partPort } from "../../internal/part-templates/partPort";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { POLEARM_BANDS } from "../../internal/stage-prop-geometry/POLEARM_BANDS";
import { POLEARM_COLORS } from "../../internal/stage-prop-geometry/POLEARM_COLORS";
import { POLEARM_DRESS } from "../../internal/stage-prop-geometry/POLEARM_DRESS";
import { POLEARM_FORMS } from "../../internal/stage-prop-geometry/POLEARM_FORMS";
import { POLEARM_LANCE } from "../../internal/stage-prop-geometry/POLEARM_LANCE";
import { POLEARM_MODELS } from "../../internal/stage-prop-geometry/POLEARM_MODELS";
import { POLEARM_REFERENCE } from "../../internal/stage-prop-geometry/POLEARM_REFERENCE";
import { POLEARM_UNITS } from "../../internal/stage-prop-geometry/POLEARM_UNITS";
import { createPolearmArchetype } from "../../internal/stage-prop-geometry/createPolearmArchetype";
import { drawPolearmHead } from "../../internal/stage-prop-geometry/drawPolearmHead";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a weapon on a long shaft: a staff, a spear or a lance. */
export namespace AutoMovieArchetypePolearm {
  /**
   * A weapon on a long shaft: a staff or a spear held in two hands, or a
   * cavalry lance couched in one.
   *
   * It stands along `+Y` from its butt at the origin. The `shaftGrip` is one bar
   * the two hands share, so the hands' spacing and their sliding along it are
   * the wielding act's choice of sites. A spear and a lance carry a head above
   * the shaft: a `socket` that narrows to the blade's root, and the blade
   * `head`, a lozenge in section, its edges toward `+Z` and `-Z`. `length` is
   * the shaft alone and `headLength` socket and blade together. `tip` is the
   * upper end, the way a thrust goes, and `butt` the lower. A lance also
   * declares `grip`, where the one hand holds it, at the shaft's middle unless
   * `gripHeight` says so; the steel head puts the balance ahead of the middle,
   * so a couched lance's point is carried forward of the hand. A thrown spear
   * is `AutoMovieArchetypeJavelin`'s.
   *
   * `model: "specimen"` takes a spear's head or a whole lance from its author's
   * own sizes in place of a catalogued one.
   *
   * @param params The kind, a spear's head and any dimension the author fixes.
   * @param seed The seed that picks the head left free and draws every
   *   dimension left free inside its band. Without a seed, a head or dimension
   *   left free is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypePolearm.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePolearm.Affordance,
    AutoMovieArchetypePolearm.Dimension
  > {
    const { detail, ...own } = params;
    const model = createPolearmArchetype(own, seed);
    const headed: boolean = { ...FORMS[own.kind], ...own.form }.headed;
    return dressModel(model, detail, POLEARM_DRESS, () =>
      headed ? drawPolearmHead() : [],
    );
  }

  /**
   * The kinds of polearm: a plain `staff`, a `spear` with a catalogued head and
   * a `lance`.
   */
  export type Kind = "staff" | "spear" | "lance";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    staff: true,
    spear: true,
    lance: true,
  });

  /** Which parts each kind has where its author says nothing. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = POLEARM_FORMS;

  /** The parts beside the shaft, from which the sizes that are asked for follow. */
  export interface IForm {
    /** What the model is called. */
    name: string;

    /** Whether a steel head stands on the shaft. */
    headed: boolean;

    /** Whether one hand has a `grip` of its own on the shaft. */
    gripped: boolean;
  }

  /**
   * The read lance's overall length, metres: the Pattern 1894's 2.76 m (Royal
   * Armouries).
   */
  export const LANCE_LENGTH: number = POLEARM_LANCE.length;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** None: a staff has no read models. */
    staff: never;

    /**
     * Met 1989.220 and Museum Wales' medieval iron spearhead, or the author's
     * own head and mass.
     */
    spear: keyof typeof POLEARM_MODELS.spear | "specimen";

    /** The Pattern 1894 of the Royal Armouries, or the author's own lance. */
    lance: keyof typeof POLEARM_MODELS.lance | "specimen";
  }

  /**
   * The catalogued spearheads that state their weight, `met1989`, the Met's
   * 1989.220, and `walesIron`, Museum Wales' medieval iron head; the lance
   * `pattern1894`; and `specimen`, one whose author states what the catalogue
   * would.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's heads whole, each as its record states it:
   *
   * - Met 1989.220, European ca. 800-1000: L. 54 cm, W. 4.8 cm, 444 g
   *   (https://collectionapi.metmuseum.org/public/collection/v1/objects/24939).
   * - Museum Wales, medieval iron spearhead: 362 mm long, 33.3 mm wide, 141.7 g
   *   (https://museum.wales/collections/online/object/4042a243-29ff-3c1d-803d-7c2dda0d54d6).
   *
   * The head's mass places the spear's balance, so a head whose record states
   * no weight is not a model: Museum Wales' socketed medieval head, its
   * Segontium and its Loughor Roman heads. No volume model of a head derives
   * it: a lozenge blade with its section's thickness a quarter of its width
   * gives the Met head's blade 287 g against the whole head's read 444 g and
   * the Wales head 131 g against its 141.7 g, and no weighed record gives the
   * socket that would close the gap.
   *
   * The Pattern 1894's 2.76 m and 2.19 kg stand in `LANCE_LENGTH` and `BANDS`:
   * the shaft is what the author's head leaves of the whole.
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<
        Exclude<IKindModels[K], "specimen">,
        Readonly<Partial<Record<Dimension, number>>>
      >
    >;
  }> = POLEARM_MODELS;

  /**
   * The affordance ids:
   *
   * - `shaftGrip`: the shaft as one bar for both hands, taken from the `-Z` side, its
   *   length along `+Y`.
   * - `tip`, `point`: the upper end for prop flight and held animation respectively.
   * - `butt`: the lower end, facing down.
   * - `grip`: a lance's place for the one hand, taken from the `-Z` side.
   */
  export type Affordance = "shaftGrip" | "tip" | "point" | "butt" | "grip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: the shaft; a lance's is its overall length less its head.
   * - `headLength`: a spear's or a lance's head above the shaft.
   * - `headWidth`: the head's blade across, edge to edge.
   * - `headMass`: the head's mass, kilograms, its share of the whole placing the
   *   balance.
   * - `diameter`: the shaft's thickness.
   * - `mass`: kilograms.
   *
   * The head's shape, where there is a head:
   *
   * - `headThickness`: the blade through, at its widest; a quarter of
   *   `headWidth` when absent.
   * - `socketLength`: the part of `headLength` below the blade; 0.3 of it when
   *   absent.
   * - `socketShare`: the socket's share of `headMass`, no unit.
   * - `neckWidth`: across the socket's upper end and the blade's root; 0.4 of
   *   `headWidth` when absent.
   * - `bladeWidest`: the height of the blade's widest place above the shaft;
   *   0.45 of `headLength` when absent.
   * - `pointWidth`: the blade across at its point.
   *
   * The one hand's `grip`, where there is one:
   *
   * - `gripHeight`: the grip's middle above the butt; half of `length` when
   *   absent.
   * - `gripLength`: the grip along the shaft; as far as the nearer end both ways
   *   when absent.
   */
  export type Dimension =
    | "length"
    | "headLength"
    | "headWidth"
    | "headMass"
    | "diameter"
    | "mass"
    | "headThickness"
    | "socketLength"
    | "socketShare"
    | "neckWidth"
    | "bladeWidest"
    | "pointWidth"
    | "gripHeight"
    | "gripLength";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = POLEARM_UNITS;

  /** What the head's shape measures when the author is silent. */
  export const REFERENCE = {
    ...POLEARM_REFERENCE,
    staff: { length: 2.25, diameter: 0.032, mass: 1.4 },
    spear: { ...POLEARM_REFERENCE, length: 2.5, diameter: 0.02 },
    lance: {
      ...POLEARM_REFERENCE,
      headLength: 0.24,
      headWidth: 0.015,
      headMass: 0.18,
      diameter: 0.035,
    },
  } as const;

  /**
   * The parameters: the kind, a spear's head, and any free dimension fixed to a
   * value inside its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind>
    extends Partial<Record<Dimension, number>>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which polearm. */
    kind: K;

    /**
     * Which catalogued spearhead a spear carries, picked from the seed when
     * absent; which lance, the Pattern 1894 when absent; or the author's own. A
     * staff has none.
     */
    model?: IKindModels[K];

    /** The parts that differ from the kind's in `FORMS`. */
    form?: Readonly<Partial<IForm>>;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The band of each free dimension a head leaves, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = POLEARM_BANDS;

  /** What has a colour of its own. */
  export type Colored = "shaft" | "head";

  /** The authored colours of a polearm whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = POLEARM_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Pure declarative part parameters for a polearm (staff, spear or lance). */
  export interface IPartParams {
    /** Polearm kind; defaults to `"spear"`. */
    readonly kind?: Kind;

    /** Shaft length in metres; defaults to `1.8`. */
    readonly shaftLength?: PartMeasure;

    /** Shaft outer diameter in metres; defaults to `0.03`. */
    readonly shaftDiameter?: PartMeasure;

    /** Head length in metres when headed; defaults to `0.32`. */
    readonly headLength?: PartMeasure;

    /** Measured shaft mass in kilograms; defaults to `1.1`. */
    readonly shaftKg?: PartMeasure;

    /** Measured head mass in kilograms; defaults to `0.45`. */
    readonly headKg?: PartMeasure;

    /** Optional replaceable shaft handle exposing `base`, `mount`, `grip` and `supportGrip`. */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /** Optional replaceable head leaf exposing `mount` and `tip`. */
    readonly head?: IAutoMoviePart | IAutoMoviePartUse;

    /** Optional assembly total mass budget in kilograms. */
    readonly totalKg?: number;
  }

  /** Declare a pure reusable polearm assembly composing replaceable shaft and head parts. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const kind: Kind = params.kind ?? "spear";
    const shaftLength: PartMeasure = params.shaftLength ?? (kind === "lance" ? 2.4 : 1.8);
    const radius: PartMeasure = scaled(0.5, params.shaftDiameter ?? 0.03);
    const headLength: PartMeasure = params.headLength ?? 0.32;

    const defaultShaft: IAutoMoviePartLeaf = declareSolidPart({
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: radius, inner: 0 },
          { y: shaftLength, outer: radius, inner: 0 },
        ],
      },
      material: "wood",
      weight: { type: "measured", kg: params.shaftKg ?? 1.1 },
      ports: {
        base: partPort([0, 0, 0], "base"),
        mount: partPort([0, shaftLength, 0], "support"),
      },
      sites: {
        grip: {
          frame: partFrame([0, scaled(0.5, shaftLength), 0], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "round", radius, thickness: shaftLength },
          material: "wood",
        },
        supportGrip: {
          frame: partFrame([0, scaled(0.3, shaftLength), 0], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "round", radius, thickness: scaled(0.3, shaftLength) },
          material: "wood",
        },
      },
    });

    const defaultHead: IAutoMoviePartLeaf = declareSolidPart({
      shape:
        kind === "staff"
          ? { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: 0.02, outer: radius, inner: 0 }] }
          : { type: "box", width: 0.015, height: headLength, depth: 0.045 },
      material: kind === "staff" ? "wood" : "steel",
      weight: kind === "staff" ? { type: "drawing" } : { type: "measured", kg: params.headKg ?? 0.45 },
      ports: {
        mount: partPort([0, kind === "staff" ? 0 : scaled(-0.5, headLength), 0], "base"),
      },
      sites: {
        tip: {
          frame: partFrame([0, kind === "staff" ? 0.02 : scaled(0.5, headLength), 0]),
          surface: { type: "point" },
        },
        point: {
          frame: partFrame([0, kind === "staff" ? 0.02 : scaled(0.5, headLength), 0]),
          surface: { type: "point" },
        },
      },
    });

    return declareHandledToolPart({
      handle: params.handle ?? defaultShaft,
      head: params.head ?? defaultHead,
      headSites: ["tip", "point"],
      supportGrip: true,
      ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
    });
  }
}
