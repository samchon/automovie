import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../../internal/authored-measures/scaled";
import { ROUND_DRESSES } from "../../internal/detail-forms/ROUND_DRESSES";
import { edgedForm } from "../../internal/detail-forms/edgedForm";
import { PART_FRAMES } from "../../internal/part-templates/PART_FRAMES";
import { declareSolidPart } from "../../internal/part-templates/declareSolidPart";
import { partFrame } from "../../internal/part-templates/partFrame";
import { partPort } from "../../internal/part-templates/partPort";

import { WEAPON_LOOP_BANDS } from "../../internal/costume-fittings/WEAPON_LOOP_BANDS";
import { WEAPON_LOOP_COLOR } from "../../internal/costume-fittings/WEAPON_LOOP_COLOR";
import { WEAPON_LOOP_KINDS } from "../../internal/costume-fittings/WEAPON_LOOP_KINDS";
import { WEAPON_LOOP_MODELS } from "../../internal/costume-fittings/WEAPON_LOOP_MODELS";
import { WEAPON_LOOP_UNITS } from "../../internal/costume-fittings/WEAPON_LOOP_UNITS";
import { createWeaponLoopArchetype } from "../../internal/costume-fittings/createWeaponLoopArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a belt loop or a back sleeve that carries a club. */
export namespace AutoMovieArchetypeWeaponLoop {
  /**
   * A carrier worn on the body (`IHumanProp.worn`) for a club: a belt loop a
   * baton hangs through, or a back sleeve a bat stands in.
   *
   * It stands on its lower end at the origin, its opening straight up along
   * `+Y`: a belt loop is a short round ring on a strap up to the belt, a back
   * sleeve a long square channel with the strap at its middle; `section` and
   * `strapAt` draw either of them the other way. `mount` is the opening's top,
   * facing up: the club stands grip up through it, drawn out upward by its grip.
   * `belt` is where the strap meets the wearer, facing the body on `-X`.
   *
   * @param params Source location, kind, a belt loop's ring and authored
   *   dimensions.
   * @param seed Draws an unspecified belt-loop ring.
   * @returns The weapon loop model declaration.
   */
  export function create(
    params: AutoMovieArchetypeWeaponLoop.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWeaponLoop.Affordance,
    AutoMovieArchetypeWeaponLoop.Dimension
  > {
    return createWeaponLoopArchetype(params, seed);
  }

  /**
   * The kinds:
   *
   * - `belt`: a belt loop a baton hangs through.
   * - `back`: a back sleeve a bat stands in.
   */
  export type Kind = "belt" | "back";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = WEAPON_LOOP_KINDS;

  /**
   * The affordance ids:
   *
   * - `mount`: the opening's top, facing up.
   * - `belt`: where the strap meets the wearer, facing the body on `-X`.
   */
  export type Affordance = "mount" | "belt";

  /**
   * The loop dimensions, metres unless stated:
   *
   * - `aperture`: the opening across, inside the walls; fixed by the ring model
   *   on `belt`.
   * - `length`: the walls' height, the ring's or the sleeve's.
   * - `wall`: the leather wall thickness round the opening and of the strap.
   * - `strap`: the strap's height along `+Y`, at most `length` where the strap
   *   lies along the middle.
   * - `strapWidth`: the strap's breadth along `Z`.
   * - `mass`: kilograms.
   * - `passes`: the thickest place of what the loop carries, which its opening
   *   lets through.
   */
  export type Dimension =
    | "aperture"
    | "length"
    | "wall"
    | "strap"
    | "strapWidth"
    | "mass"
    | "passes";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WEAPON_LOOP_UNITS;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** Safariland's 692S, Rothco's and High Speed Gear's baton rings. */
    belt: keyof typeof WEAPON_LOOP_MODELS.belt;

    /** None: a back loop has no read models. */
    back: never;
  }

  /**
   * The read baton rings, a belt loop's only: `safariland692s`, Safariland's
   * 692S, `rothco`, Rothco's, and `highSpeedGear`, High Speed Gear's.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's rings whole, by their opening inside:
   * Safariland 692S 35 mm
   * (https://varusteleka.com/en-us/products/safariland-model-692s-baton-ring-unissued),
   * Rothco 1.5 in
   * (https://rothco.com/product/rothco-two-ring-baton-flashlight-holder) and
   * High Speed Gear 1.5 in
   * (https://www.highspeedgear.com/products/duty-baton-ring-holder); a back
   * sleeve has none.
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<IKindModels[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = WEAPON_LOOP_MODELS;

  /**
   * The parameters: source location, kind, a belt loop's ring, and authored
   * dimensions.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  >, AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Which carrier. */
    kind: K;

    /**
     * Which of the read rings a belt loop is; picked from the seed when absent.
     * A back sleeve has none.
     */
    model?: IKindModels[K];

    /** The opening's shape: a belt loop is `round` and a back sleeve `square`. */
    section?: "round" | "square";

    /**
     * Where the strap leads: up from the opening's top, as on a belt loop, or
     * along the opening's middle, as on a back sleeve.
     */
    strapAt?: "above" | "middle";

    /**
     * `published` is one of the read rings. A `specimen` belt loop states its own
     * `aperture`; a back sleeve always does.
     *
     * @default "published"
     */
    sizes?: "published" | "specimen";

    /** Color of the leather, as `#rrggbb`; {@link COLOR} when absent. */
    color?: string;

    /** The model's id, unique in a scene; `weaponLoop` when absent. */
    id?: string;
  }

  /** The authored color of the leather. */
  export const COLOR: string = WEAPON_LOOP_COLOR;

  /** Published ranges by kind; the author states a dimension without one. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = WEAPON_LOOP_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    belt: {
      length: 0.032,
      wall: 0.008,
      strap: 0.08,
      strapWidth: 0.04,
      mass: 0.085,
    },
    back: {
      aperture: 0.08,
      length: 0.3,
      wall: 0.008,
      strap: 0.2,
      strapWidth: 0.04,
      mass: 0.35,
    },
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Pure declarative part parameters for a belt loop or back weapon carrier. */
  export interface IPartParams {
    /** Carrier kind; defaults to `"belt"`. */
    readonly kind?: Kind;

    /** Opening section (`"round"` or `"square"`); defaults by kind. */
    readonly section?: "round" | "square";

    /** Strap attachment position (`"above"` or `"middle"`); defaults by kind. */
    readonly strapAt?: "above" | "middle";

    /** Published or specimen sizing tag. */
    readonly sizes?: "published" | "specimen";

    /** Inner opening diameter or width in metres; defaults to `0.038`. */
    readonly aperture?: PartMeasure;

    /** Loop height in metres; defaults to `0.032` (belt) or `0.3` (back). */
    readonly length?: PartMeasure;

    /** Measured mass in kilograms; defaults to `0.085`. */
    readonly kg?: PartMeasure;

    /** Material; defaults to `"leather"`. */
    readonly material?: string;

    /** Explicit weight rule overriding measured `kg`. */
    readonly weight?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>;
  }

  /** Declare a pure reusable weapon loop leaf exposing `belt` and `mount`. */
  export function part(params: IPartParams = {}): IAutoMoviePartLeaf {
    const kind: Kind = params.kind ?? "belt";
    const section: "round" | "square" = params.section ?? (kind === "belt" ? "round" : "square");
    const strapAt: "above" | "middle" = params.strapAt ?? (kind === "belt" ? "above" : "middle");
    const aperture: PartMeasure = params.aperture ?? (kind === "belt" ? 0.038 : 0.08);
    const length: PartMeasure = params.length ?? (kind === "belt" ? 0.032 : 0.3);
    const radius: PartMeasure = scaled(0.5, aperture);
    const material: string = params.material ?? "leather";
    const beltY: PartMeasure = strapAt === "above" ? length : scaled(0.5, length);

    return declareSolidPart({
      shape:
        section === "round"
          ? {
              type: "tube",
              stations: [
                { y: 0, outer: scaled(1.2, radius), inner: radius },
                { y: length, outer: scaled(1.2, radius), inner: radius },
              ],
            }
          : { type: "box", width: aperture, height: length, depth: aperture },
      material,
      weight: params.weight ?? { type: "measured", kg: params.kg ?? (kind === "belt" ? 0.085 : 0.35) },
      ports: {
        base: partPort([0, section === "round" ? 0 : scaled(-0.5, length), 0], "base"),
        mount: partPort([0, section === "round" ? length : scaled(0.5, length), 0], "support"),
      },
      sites: {
        mount: {
          frame: partFrame([0, section === "round" ? length : scaled(0.5, length), 0]),
          surface: section === "round" ? { type: "round", radius } : { type: "rectangle", width: aperture, depth: aperture },
          material,
        },
        belt: {
          frame: partFrame([scaled(-1, radius), section === "round" ? beltY : 0, 0], PART_FRAMES.Y_TO_NEG_X),
          surface: { type: "rectangle", width: 0.04, depth: 0.06 },
          material,
        },
      },
      drawing:
        section === "round"
          ? ROUND_DRESSES.easedRing
          : edgedForm("y", "shortest", 0.16, [
              [0, 0.08],
              [0.08, 0],
              [0.92, 0],
              [1, 0.08],
            ]),
    });
  }
}
