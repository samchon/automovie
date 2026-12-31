import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { MEASURE } from "../../internal/authored-measures/MEASURE";
import { scaled } from "../../internal/authored-measures/scaled";
import { PART_FRAMES } from "../../internal/part-templates/PART_FRAMES";
import { partFrame } from "../../internal/part-templates/partFrame";
import { partPort } from "../../internal/part-templates/partPort";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../primitives/shapes/AutoMovieArchetypeBlock";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { WEAPON_RACK_BANDS } from "../../internal/costume-fittings/WEAPON_RACK_BANDS";
import { WEAPON_RACK_BUILD } from "../../internal/costume-fittings/WEAPON_RACK_BUILD";
import { WEAPON_RACK_COLOR } from "../../internal/costume-fittings/WEAPON_RACK_COLOR";
import { WEAPON_RACK_DRESS } from "../../internal/costume-fittings/WEAPON_RACK_DRESS";
import { WEAPON_RACK_MODELS } from "../../internal/costume-fittings/WEAPON_RACK_MODELS";
import { WEAPON_RACK_UNITS } from "../../internal/costume-fittings/WEAPON_RACK_UNITS";
import { createWeaponRackArchetype } from "../../internal/costume-fittings/createWeaponRackArchetype";
import { dressModel } from "../../internal/detail-forms/dressModel";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a floor rack in which weapons stand upright. */
export namespace AutoMovieArchetypeWeaponRack {
  /**
   * A floor weapon rack: a base with a row of slots and a top rail with a notch
   * over each, where swords, clubs and bats stand upright.
   *
   * The base lies on the floor centred over the origin, its row of slots along
   * `X` and its front toward `+Z`; two end posts carry the top rail at the
   * drawn height. `slot1` onward, counted from `-X`, are each slot's floor
   * sunk into the base, facing up, where a weapon's lower end (a sword's point,
   * a bat's barrel, a club's tip) rests; `rail1` onward the bottom of the
   * notch above it in the top rail's front, facing `+Z`, against which the weapon
   * leans between two teeth. A
   * weapon set in a slot keeps its own `grip` for a hand to reach.
   *
   * @param params Source location, optional catalogue stand and authored
   *   dimensions (`post`, `mass`, and `base` on `gladney`).
   * @param seed Draws an unspecified eligible stand.
   * @returns The weapon rack model declaration.
   */
  export function create(
    params: AutoMovieArchetypeWeaponRack.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWeaponRack.Affordance,
    AutoMovieArchetypeWeaponRack.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createWeaponRackArchetype(own, seed),
      detail,
      WEAPON_RACK_DRESS,
    );
  }

  /**
   * The affordance ids:
   *
   * - `slot1` to `slot<slots>`: each slot's floor in the base, facing up, from `-X`.
   * - `rail1` to `rail<slots>`: the notch over each in the rail's front, facing `+Z`.
   */
  export type Affordance = `slot${number}` | `rail${number}`;

  /**
   * The rack dimensions, metres unless stated:
   *
   * - `width`: the rack's, post to post outside.
   * - `depth`: the base's, front to back.
   * - `height`: the rail's top above the floor.
   * - `base`: base height; cited at 3 cm on `medievalExtreme`, required on `gladney`.
   * - `post`: post diameter and top-rail square section.
   * - `mass`: kilograms.
   * - `slots`: how many weapons stand side by side, a count; that of
   *   {@link BUILD} until stated.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "height"
    | "base"
    | "post"
    | "mass"
    | "slots";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WEAPON_RACK_UNITS;

  /**
   * The read six-slot floor sword stands: `medievalExtreme`, Medieval
   * Extreme's, and `gladney`, Gladney's.
   */
  export type Model = keyof typeof WEAPON_RACK_MODELS;

  /**
   * The stands whole: Medieval Extreme's 66 x 23 cm base
   * (3 cm high) and 84 cm tall
   * (https://medievalextreme.com/medieval-furniture/wooden-sword-display-stand-for-6-swords-6-slot-sword-holder/),
   * Gladney's 69.5 x 22 x 66 cm (base thickness not published)
   * (https://www.shein.tw/gladney-Adjustable-6-Slot-Floor-Sword-Stand-Bamboo-Rack-Matte-Black-Vertical-Display-For-Katanas-Tantos-Replicas-Up-To-55lbs-p-389724431.html).
   */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = WEAPON_RACK_MODELS;

  /** The recesses that hold the weapons, metres, and how many there are. */
  export interface IBuild {
    /** A slot in the base: its size along `X` and `Z` and how deep it is. */
    seat: Readonly<Record<"width" | "depth" | "recess", number>>;

    /** A notch in the rail: its size along `X` and how deep it is. */
    notch: Readonly<Record<"width" | "depth", number>>;

    /** The slots along the base where `slots` states no other count. */
    slots: number;
  }

  /** What `build` changes: the makers' six slots, and the rest estimated. */
  export const BUILD: Readonly<IBuild> = WEAPON_RACK_BUILD;

  /** The authored color of the wood. */
  export const COLOR: string = WEAPON_RACK_COLOR;

  /** Source location, model selection and authored rack dimensions. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Which read stand; picked from the seed when absent. */
    model?: Model;

    /**
     * `published` is one of the read stands. A `specimen` states its own width,
     * depth, height and base.
     *
     * @default "published"
     */
    sizes?: "published" | "specimen";

    /** What the rack is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** Color of the whole rack, as `#rrggbb`; {@link COLOR} when absent. */
    color?: string;

    /** The model's id, unique in a scene; `weaponRack` when absent. */
    id?: string;
  }

  /** Published ranges; the author states a dimension without one. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = WEAPON_RACK_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(WEAPON_RACK_MODELS),
  } as const;

  /** Reference measurements for each model, in metres and kilograms. */
  export const REFERENCE = {
    medievalExtreme: { post: 0.04, mass: 14 },
    gladney: { base: 0.03, post: 0.04, mass: 14 },
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Pure declarative part parameters for a floor weapon rack with detachable prop slots. */
  export interface IPartParams {
    /** Rack model preset; defaults to `"medievalExtreme"`. */
    readonly model?: Model;

    /** Overall width along X in metres, from the selected stand by default. */
    readonly width?: PartMeasure;

    /** Base depth along Z in metres, from the selected stand by default. */
    readonly depth?: PartMeasure;

    /** Rail height in metres, from the selected stand by default. */
    readonly height?: PartMeasure;

    /** Number of upright detachable weapon slots; defaults to `6`. */
    readonly slots?: number;

    /** Measured mass in kilograms; defaults to `14`. */
    readonly kg?: PartMeasure;

    /** Material; defaults to `"wood"`. */
    readonly material?: string;

    /** Explicit weight rule overriding measured `kg`. */
    readonly weight?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>;
  }

  /** Declare a pure reusable weapon rack assembly exposing `slot1..N` and `rail1..N` sites and ports. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const model = WEAPON_RACK_MODELS[params.model ?? "medievalExtreme"];
    const width: PartMeasure = params.width ?? model.width;
    const depth: PartMeasure = params.depth ?? model.depth;
    const height: PartMeasure = params.height ?? model.height;
    const slots: number = params.slots ?? BUILD.slots;
    const material: string = params.material ?? "wood";

    const basePorts: Record<string, IAutoMoviePartPort> = {
      base: partPort([0, -0.015, 0], "base"),
      railMount: partPort([0, 0.015, 0], "support"),
    };
    const slot = "slot{slot.next}";
    const rail = "rail{slot.next}";
    const offset = MEASURE.less({ dimension: "{slot}" }, MEASURE.times(0.5, MEASURE.less(slots, 1)));
    const fraction = MEASURE.over(MEASURE.times(0.8, offset), MEASURE.most(1, MEASURE.less(slots, 1)));
    const x = scaled<string>(fraction, width);
    const baseBoard: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({
        width,
        height: 0.03,
        depth,
        matter: {
          material,
          weight: params.weight ?? { type: "measured", kg: params.kg ?? 14 },
        },
        drawing: WEAPON_RACK_DRESS[0]![1],
      }),
      ports: basePorts,
    };

    const topRail: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({
        width,
        height: 0.04,
        depth: 0.04,
        matter: {
          material,
          weight: { type: "drawing" },
        },
        drawing: WEAPON_RACK_DRESS[2]![1],
      }),
      ports: {
        mount: partPort([0, scaled(-1, height), 0], "base"),
      },
    };

    const rack: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
      base: "baseBoard",
      uses: { baseBoard: AutoMovieArchetypePart.use(baseBoard), topRail: AutoMovieArchetypePart.use(topRail) },
      joins: { supportRail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("baseBoard", "railMount"), AutoMovieArchetypePart.ref("topRail", "mount")) },
      ports: { base: AutoMovieArchetypePart.ref("baseBoard", "base") },
    });
    return {
      ...rack,
      groups: [{
        index: "slot",
        count: { name: "slots", value: slots, least: 1, reason: "Each weapon has its slot." },
        each: {
          childPorts: { baseBoard: { [slot]: partPort([x, 0.015, 0], "support") } },
          childSites: {
            baseBoard: {
              [slot]: {
                frame: partFrame([x, 0.015, 0]),
                surface: { type: "rectangle", width: 0.06, depth: 0.06 },
                material,
              },
            },
            topRail: {
              [rail]: {
                frame: partFrame([x, 0, 0.02], PART_FRAMES.Y_TO_POS_Z),
                surface: { type: "rectangle", width: 0.05, depth: 0.04 },
                material,
              },
            },
          },
          ports: { [slot]: AutoMovieArchetypePart.ref("baseBoard", slot) },
          sites: { [slot]: AutoMovieArchetypePart.ref("baseBoard", slot), [rail]: AutoMovieArchetypePart.ref("topRail", rail) },
        },
      }],
    };
  }
}
