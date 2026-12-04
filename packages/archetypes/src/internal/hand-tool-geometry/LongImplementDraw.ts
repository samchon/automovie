import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { FIELD_IMPLEMENTS } from "../../props/constants/FIELD_IMPLEMENTS";
import { ForestAxe } from "./ForestAxe";
import { LongImplementDrawData } from "./LongImplementDrawData";
import { Throwers } from "../handheld-accessories/Throwers";

/*
 * The seeded recipes originally published as `createLongTool`.
 */
export namespace LongImplementDraw {
  /*
   * The kinds of tool.
   */
  export type Kind =
    | "broom"
    | "mop"
    | "shovel"
    | "forestAxe"
    | "fishingRod"
    | "spongeRammer"
    | "worm"
    | "trailHandspike"
    | "sling"
    | "atlatl";

  /*
   * Every kind, for a caller that reads one at run time.
   */
  export const KINDS: readonly Kind[] = [
    "broom",
    "mop",
    "shovel",
    "forestAxe",
    "fishingRod",
    "spongeRammer",
    "worm",
    "trailHandspike",
    "sling",
    "atlatl",
  ];

  /*
   * A fishing rod's grip length, metres: the 120 mm CCOHS recommends for a tool
   * handle
   * (https://www.ccohs.ca/oshanswers/ergonomics/handtools/tooldesign.html).
   */
  export const ROD_GRIP: number = 0.12;

  /*
   * The width of a broom's or a mop's head along `+X`, metres, which its `face`
   * publishes. An estimate, not read at a source.
   */
  export const HEAD_WIDTH: number = 0.3;

  /*
   * The width of a shovel's blade along `+X`, metres, which its `face`
   * publishes. An estimate, not read at a source.
   */
  export const BLADE_WIDTH: number = 0.22;

  /*
   * The length of the cross bar of a shovel's D grip, metres, the run one hand
   * holds. An estimate, not read at a source.
   */
  export const D_GRIP: number = 0.11;

  /*
   * The affordance ids:
   *
   * - `shaft`: the shaft, a bar both hands hold at sites along it.
   * - `grip`: a shovel's D grip at its top, held from above; a fishing rod's grip
   *   at its butt, taken from `-Z`.
   * - `upperGrip`, `lowerGrip`: a mop's two hand places on its shaft, at 0.73
   *   and 0.53 of the shaft above the pad.
   * - `face`: the working side of the head, facing down onto the floor or the
   *   ground; an axe's edge, facing `+Z`, its `+X` along the edge; a rammer
   *   head's or a handspike's lower end, facing down; a worm's point, `+Y` down
   *   along the tool.
   * - `tip`: a fishing rod's end, or a sponge's, `+Y` along it.
   * - `release`: a sling's release knot, held between the thumb and the first
   *   finger and let go to throw (`Throwers.sling`); its `grip` is the finger
   *   loop.
   * - `pouch`: a sling's pouch a stone sits in, facing up.
   * - `spur`: an atlatl's hook, whose groove takes the dart's butt, facing back
   *   along the shaft (`Throwers.atlatl`); its `grip` is the handle at the
   *   butt.
   * - `rammer`, `sponge`: a sponge and rammer's two heads by name, each facing
   *   out of its end: the rammer head at the lower end (as its `face`) and the
   *   sponge at the upper (as its `tip`), which a gun crew's drill reads.
   */
  export type Affordance =
    | "shaft"
    | "grip"
    | "face"
    | "tip"
    | "release"
    | "pouch"
    | "spur"
    | "upperGrip"
    | "lowerGrip"
    | "sponge"
    | "rammer";

  /*
   * The free dimensions, metres unless stated:
   *
   * - `length`: overall, along `+Y`.
   * - `shaftDiameter`: the shaft the hands wrap; an axe's follows from its
   *   handle's mass instead, and a handspike's from its read tapers.
   * - `edge`: an axe's cutting edge, along `+Y`, which is the head's height.
   * - `headLength`: an axe head from its poll to its edge, along `+Z`.
   * - `headMass`: an axe head's mass, kilograms, its share of the whole placing
   *   the balance.
   * - `pouchLength`, `pouchWidth`: a sling's pouch.
   * - `width`: an atlatl's width at its spur end.
   * - `spurSetback`: an atlatl's spur from its far end; `gripSetback`: where its
   *   handle proper begins from the butt.
   * - `launchSpeed`: a thrower's measured projectile speed, metres per second.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "shaftDiameter"
    | "edge"
    | "headLength"
    | "headMass"
    | "pouchLength"
    | "pouchWidth"
    | "width"
    | "spurSetback"
    | "gripSetback"
    | "launchSpeed"
    | "mass";

  /*
   * Each dimension's unit, which its band and any model's figure for it share.
   */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    shaftDiameter: "m",
    edge: "m",
    headLength: "m",
    headMass: "kg",
    pouchLength: "m",
    pouchWidth: "m",
    width: "m",
    spurSetback: "m",
    gripSetback: "m",
    launchSpeed: "m/s",
    mass: "kg",
  };

  /*
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /*
     * Which tool.
     */
    kind: K;

    /*
     * A fishing rod's model; drawn from the seed when absent.
     */
    model?: IKindModels[K];

    /*
     * The model's id, unique in a scene; `longTool` when absent.
     */
    id?: string;
  }

  /*
   * A model's read figures, by dimension.
   */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /*
   * The fishing rods read: Daiwa's seven Ninja X two-piece spinning rods, by
   * length and casting weight.
   */
  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    broom: never;
    mop: never;
    shovel: never;
    forestAxe: never;
    fishingRod:
      | "NJX602MLFS"
      | "NJX702MLFS"
      | "NJX702MHFS"
      | "NJX802MLFS"
      | "NJX802MHFS"
      | "NJX802HFS"
      | "NJX902MLFS";
    spongeRammer: never;
    worm: never;
    trailHandspike: never;
    sling: never;
    atlatl: never;
  }

  export type Model = IKindModels[Kind];

  /*
   * Each kind's models whole, the default first, length and mass: 183 cm and
   * 106 g, 213 cm and 131 g, 213 cm and 133 g, 244 cm and 141, 157 and 165 g,
   * and 274 cm and 178 g (Daiwa Ninja X Spin specifications,
   * https://www.daiwa.com/scandinavia/product/n753a5g).
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<Record<IKindModels[K], Figures>>;
  }> = {
    fishingRod: {
      NJX602MLFS: { length: 1.83, mass: 0.106 },
      NJX702MLFS: { length: 2.13, mass: 0.131 },
      NJX702MHFS: { length: 2.13, mass: 0.133 },
      NJX802MLFS: { length: 2.44, mass: 0.141 },
      NJX802MHFS: { length: 2.44, mass: 0.157 },
      NJX802HFS: { length: 2.44, mass: 0.165 },
      NJX902MLFS: { length: 2.74, mass: 0.178 },
    },
  };

  /*
   * The band of each free dimension, by kind; an axe and a handspike have no
   * drawn shaft diameter, a broom, a mop, a shovel, a fishing rod and a field
   * gun's implements no head of their own sizes.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    sling: Throwers.BANDS.sling,
    atlatl: Throwers.BANDS.atlatl,
    spongeRammer: FIELD_IMPLEMENTS.BANDS.spongeRammer,
    worm: FIELD_IMPLEMENTS.BANDS.worm,
    trailHandspike: FIELD_IMPLEMENTS.BANDS.trailHandspike,
    forestAxe: ForestAxe.BANDS,
    fishingRod: {
      shaftDiameter: AutoMovieArchetypeBand.metres(
        0.032,
        0.038,
        "no rod grip diameter was found; the lower end of the 32 to 51 mm power grip band of NIOSH 2004-164 (https://www.cdc.gov/niosh/docs/2004-164/pdfs/2004-164.pdf), applied to a rod's grip",
        true,
      ),
    },
    broom: {
      length: AutoMovieArchetypeBand.metres(
        60 * AutoMovieArchetypeUnits.INCH,
        60 * AutoMovieArchetypeUnits.INCH + 0.08,
        `${LongImplementDrawData.HANDLES}; the head adds 8 cm`,
        true,
      ),
      shaftDiameter: AutoMovieArchetypeBand.metres(
        (15 / 16) * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeUnits.INCH,
        LongImplementDrawData.HANDLES,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.5,
        0.9,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    mop: {
      length: AutoMovieArchetypeBand.metres(
        54 * AutoMovieArchetypeUnits.INCH,
        54 * AutoMovieArchetypeUnits.INCH + 0.03,
        `${LongImplementDrawData.HANDLES}; the head adds 3 cm`,
        true,
      ),
      shaftDiameter: AutoMovieArchetypeBand.metres(
        (15 / 16) * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeUnits.INCH,
        LongImplementDrawData.HANDLES,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.5,
        0.9,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    shovel: {
      length: AutoMovieArchetypeBand.metres(
        41.5 * AutoMovieArchetypeUnits.INCH,
        46 * AutoMovieArchetypeUnits.INCH,
        LongImplementDrawData.SHOVEL,
        true,
      ),
      shaftDiameter: AutoMovieArchetypeBand.metres(
        0.032,
        0.038,
        "no shovel shaft diameter was found; the lower end of the 32 to 51 mm power grip band of NIOSH 2004-164 (https://www.cdc.gov/niosh/docs/2004-164/pdfs/2004-164.pdf)",
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        4.5 * AutoMovieArchetypeUnits.POUND,
        5.6 * AutoMovieArchetypeUnits.POUND,
        LongImplementDrawData.SHOVEL,
        true,
      ),
    },
  };

  /*
   * What prepare prepares for its caller.
   */
  export interface IPrepareResult<Id extends Affordance> {
    /*
     * The prepared `builder` this call returns.
     */
    builder: AutoMovieArchetypeBuilder<Id, Dimension>;

    /*
     * The prepared `d` this call returns.
     */
    d: Partial<Record<Dimension, number>>;
  }

  /*
   * Prepare an empty builder and the previously recorded longTool dimensions.
   * Parameter params: Fixed dimensions in metres or kilograms, an optional scene
   * ID, and a model where the saved recipe has one.
   * Parameter seed: The seed that draws the saved dimensions and model, or
   * undefined for the original defaults.
   * Parameter kind: The saved kind whose recipe is used.
   * Returns: The builder and dimensions the named producer reads.
   * When the model or a fixed parameter
   * lies outside its admitted recipe.
   */
  export function prepare<Id extends Affordance>(
    kind: Kind,
    params: Omit<IParams, "kind">,
    seed?: number,
  ): IPrepareResult<Id> {
    const draw: AutoMovieArchetypeDrawSession<Dimension> =
      new AutoMovieArchetypeDrawSession<Dimension>(
        "longTool",
        UNITS,
        seed,
        params,
      );
    const drawn: Partial<Record<Dimension, number>> = draw.dimensions(
      BANDS[kind],
      BANDS,
    );
    // A fishing rod is one of Daiwa's Ninja X spinning rods whole.
    const model: IPrepareModel = draw.model<Model>(
      "model",
      params.model,
      MODELS[kind],
    );
    const d: Partial<Record<Dimension, number>> = {
      ...drawn,
      ...model.figures,
    };
    const builder: AutoMovieArchetypeBuilder<Id, Dimension> =
      new AutoMovieArchetypeBuilder({
        material: "composite",
        acoustic: "wood",
        id: params.id,
        name: kind,
        draw,
      });
    return { builder, d };
  }

  /*
   * The contact ids groundTool builds or reads.
   */
  export type GroundToolContact = "face" | "shaft" | "grip";

  /*
   * The contacts `groundTool` itself builds, which a tool's own contacts join:
   * one grip, or an upper and a lower grip for a two-handed push.
   */
  export type GroundToolBuilt = "face" | "shaft";

  /*
   * A ground implement's head block.
   */
  export interface IGroundHead {
    /*
     * Across the head, metres.
     */
    width: number;

    /*
     * Up the head, metres.
     */
    height: number;

    /*
     * Front to back, metres.
     */
    depth: number;

    /*
     * The finish colour.
     */
    color: string;

    /*
     * The density relative to the shaft.
     */
    density: number;
  }

  /*
   * A ground implement's shaft.
   */
  export interface IGroundShaft {
    /*
     * The shaft radius, metres.
     */
    radius: number;

    /*
     * The shaft top above the bottom face, metres.
     */
    top: number;
  }

  /*
   * Build the head and two-hand shaft of a ground-contact implement.
   * Parameter builder: The implement under construction.
   * Parameter head: The head dimensions in metres, its finish and its relative
   * density.
   * Parameter shaft: The shaft radius and end height, in metres.
   */
  export function groundTool<Contact extends string>(
    builder: AutoMovieArchetypeBuilder<Contact | GroundToolBuilt, Dimension>,
    head: IGroundHead,
    shaft: IGroundShaft,
  ): void {
    const top: number = shaft.top;
    const radius: number = shaft.radius;
    const height: number = head.height;
    builder.box(
      "head",
      AutoMovieEngineVector3.create(head.width, height, head.depth),
      AutoMovieEngineVector3.create(0, height / 2, 0),
      { color: head.color, density: head.density },
    );
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width: head.width,
    });
    builder.rod(
      "shaft",
      radius,
      AutoMovieEngineVector3.create(0, height, 0),
      AutoMovieEngineVector3.create(0, top, 0),
      { color: "#b98d5b" },
    );
    builder.affordance({
      id: "shaft",
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, (height + top) / 2, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "two-hand",
      aperture: 2 * radius,
      length: top - height,
    });
  }

  interface IPrepareModel {
    name: Model | undefined;
    figures: Figures;
  }
}
