import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareSpacecraftPart } from "../../../internal/part-templates/air/declareSpacecraftPart";
import { dressSpacecraft } from "../../../internal/vehicle-detail/dressSpacecraft";
import { SPACECRAFT_BANDS } from "../../../internal/vehicle-structures/SPACECRAFT_BANDS";
import { SPACECRAFT_BUILD } from "../../../internal/vehicle-structures/SPACECRAFT_BUILD";
import { SPACECRAFT_COLORS } from "../../../internal/vehicle-structures/SPACECRAFT_COLORS";
import { SPACECRAFT_UNITS } from "../../../internal/vehicle-structures/SPACECRAFT_UNITS";
import { createSpacecraftArchetype } from "../../../internal/vehicle-structures/createSpacecraftArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a fictional spacecraft with a cabin to stand in and a hatch. */
export namespace AutoMovieArchetypeSpacecraft {
  /**
   * A fictional civilian spacecraft set with an occupiable cabin, rear boarding
   * hatch and forward crew station. The cabin floor is at Y=0 and the blunt nose
   * faces +Z. The hatch is closed at rest and swings out to -Z on its -X jamb.
   * Two handrails stand on the starboard wall, clear of the crew's seat. The
   * console carries a stick for the attitude and a lever for the thrust.
   *
   * @param params The source, model id and any fixed dimensions in metres.
   * @param seed The compiler needs a seed for any unfixed range.
   * @returns The model declaration with its joints and contact frames.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeSpacecraft.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSpacecraft.Affordance,
    AutoMovieArchetypeSpacecraft.Dimension
  > {
    const engine = params.engines === true
      ? (params.build?.engine ?? SPACECRAFT_BUILD.engine)
      : undefined;
    return dressSpacecraft(
      createSpacecraftArchetype(params, seed),
      detail,
      engine,
    );
  }

  /* The spacecraft's typed contacts, dimensions and fictional staging bands. */
  /**
   * The affordance ids. The nose faces `+Z` and the cabin floor is `Y = 0`.
   * Sizes are those of `BUILD` unless `build` says otherwise:
   *
   * - `boardingWalkway`: the walkway behind the rear hatch, an unrotated surface
   *   with `+Y` up, the hatch's width across and `walkwayLength` long. Absent
   *   with `walkway: false`.
   * - `boardingMouth`: the rear hatch's opening in the rear wall, an unrotated
   *   aperture `hatchWidth` wide and `hatchHeight` tall.
   * - `boardingHatch`: the hatch leaf's hinge on the opening's `-X` jamb, an
   *   unrotated frame halfway up the hatch, whose travel swings the leaf out
   *   toward `-Z` by up to 90 degrees; it carries the leaf and its grip.
   * - `boardingGrip`: the hatch leaf's outside grip, a 0.18 m upright handle
   *   held in a power grip round its 32 mm at 1.03 m up, riding
   *   `boardingHatch`; the grasp exists at one turn only.
   * - `cabinTop`: the cabin's floor from the rear wall to the nose's shoulder,
   *   an unrotated surface the hatch's width across.
   * - `aftHandrail`, `forwardHandrail`: the two handrails on the starboard (`-X`)
   *   wall, 1.2 m and 3.6 m forward of the rear wall at 1.63 m up, each a 0.32
   *   m bar along `Z` held in a power grip round its 32 mm, its `+Y` pointing
   *   out from the wall; any turn about it is the same grasp.
   * - `crewSeat`: the crew seat at the forward station on the port side, an
   *   unrotated seat frame at its front edge 0.46 m up, facing `+Z`, 0.52 m
   *   wide and 0.48 m deep with a 0.5 m back.
   * - `controlConsole`: the console's top ahead of the seat, 0.86 m up, an
   *   unrotated surface 0.72 m wide and 0.44 m deep.
   * - `attitudePitch`, `attitudeRoll`: the two tilts of the stick at the crew's
   *   right hand, forward and toward port when positive. The roll rides the
   *   pitch.
   * - `thrust`: the lever at the crew's left hand, a slider along `+Z`.
   * - `attitudeGrip`, `thrustGrip`: the upright handles of the stick and of the
   *   lever; any turn about them is the same grasp.
   */
  export type Affordance =
    | "boardingWalkway"
    | "boardingMouth"
    | "boardingHatch"
    | "boardingGrip"
    | "cabinTop"
    | "aftHandrail"
    | "forwardHandrail"
    | "crewSeat"
    | "controlConsole"
    | "attitudePitch"
    | "attitudeRoll"
    | "attitudeGrip"
    | "thrust"
    | "thrustGrip";
  /**
   * Drawn dimensions, in metres. Length excludes the walkway and width is at
   * the cabin.
   */
  export type DrawnDimension =
    | "length"
    | "width"
    | "cabinHeight"
    | "hatchWidth"
    | "hatchHeight"
    | "walkwayLength";
  /** The drawn dimensions plus the derived scenic mass in kilograms. */
  export type Dimension = DrawnDimension | "mass";
  /**
   * Optional fixed dimensions in metres. Omitted fields are drawn from their
   * bands.
   */
  export interface IParams
    extends
      Partial<Record<DrawnDimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** The scene model id, which defaults to spacecraft. */
    id?: string;

    /**
     * `published` draws the dimensions from `BANDS`; `specimen` takes the
     * author's own, each of which is then required.
     */
    sizes?: "published" | "specimen";

    /** Whether the walkway stands behind the hatch. Absent: it does. */
    walkway?: boolean;

    /** Adds an engine's bell on each side of the hatch. Absent: none. */
    engines?: boolean;

    /** Replaces figures of `BUILD`. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What the craft is built to, metres unless stated. */
  export interface IBuild {
    /** Thickness of the hull, the deck and every panel. */
    skin: number;

    /** The nose ahead of the cabin. */
    nose: INose;

    /** The rear hatch. */
    hatch: IHatch;

    /** The two handrails on the starboard wall. */
    handrail: IHandrail;

    /** Radius of the hatch's grip and of the handrails. */
    grip: number;

    /** The crew's seat. */
    seat: ISeat;

    /** The console ahead of the seat. */
    console: IConsole;

    /** The stick and the lever on the console. */
    controls: IControls;

    /** The two bells that `engines` adds. */
    engine: IEngine;

    /** Density of the whole craft, kilograms per cubic metre. */
    density: number;
  }

  /** The nose's shares of the craft, all without a unit. */
  export interface INose {
    /** Its share of the craft's length. */
    length: number;

    /** The width of its tip over the cabin's width. */
    width: number;

    /** The height below the windscreen over the cabin's height. */
    sill: number;

    /** The windscreen's height over the cabin's height. */
    windscreen: number;
  }

  /** The rear hatch and the grip on its outer face. */
  export interface IHatch {
    /** Degrees it swings out. */
    swing: number;

    /** Length of the grip. */
    grip: number;

    /** The grip's middle above the cabin floor. */
    gripHeight: number;

    /** From the leaf's free edge to the grip's middle. */
    gripInset: number;
  }

  /** Two rails of one size along the starboard wall. */
  export interface IHandrail {
    /** Length of a rail. */
    length: number;

    /** Its middle above the cabin floor. */
    height: number;

    /** How far it stands off the wall. */
    standoff: number;

    /** From the rear wall to the middle of the aft rail. */
    aft: number;

    /** From the rear wall to the middle of the forward rail. */
    forward: number;
  }

  /** The crew's seat at the forward end of the cabin. */
  export interface ISeat {
    /** Width of the pan. */
    width: number;

    /** Depth of the pan. */
    depth: number;

    /** The pan's top above the cabin floor. */
    height: number;

    /** Height of the backrest above the pan. */
    back: number;

    /** Side of the square post under the pan. */
    base: number;

    /** From the port side of the hull to the middle of seat and console. */
    fromSide: number;

    /** From the cabin's forward end back to the pan's front edge. */
    behindNose: number;
  }

  /** The console ahead of the seat. */
  export interface IConsole {
    /** Width of its top. */
    width: number;

    /** Depth of its top. */
    depth: number;

    /** Its top above the cabin floor. */
    height: number;

    /** Side of the square post under the top. */
    base: number;

    /** Its middle ahead of the cabin's forward end. */
    ahead: number;
  }

  /** A stick and a lever of one size on the console's top. */
  export interface IControls {
    /** Between the two. */
    apart: number;

    /** From the console's middle back to both. */
    aft: number;

    /** Height of a control above the console. */
    length: number;

    /** Length of its grip, the upper end of that height. */
    grip: number;

    /** Radius of a grip, twice that of its stem. */
    radius: number;

    /** Degrees the stick tilts to every side. */
    tilt: number;

    /** How far the lever slides either way from its rest. */
    slide: number;
  }

  /** A flared bell on the rear wall. */
  export interface IEngine {
    /** Outer radius of its open end. */
    mouth: number;

    /** Outer radius at the wall. */
    throat: number;

    /** Its length behind the wall. */
    length: number;

    /** Thickness of its wall. */
    wall: number;

    /** Its middle above the cabin floor. */
    height: number;
  }

  /** What the craft is built to where `build` says nothing. */
  export const BUILD: Readonly<IBuild> = SPACECRAFT_BUILD;

  /**
   * The parts that have a color of their own:
   *
   * - `deck`: the deck, the walkway, the bases and the bells.
   * - `glass`: the windscreen, the seat, the console and the grips.
   * - `rails`: the handrails.
   * - `hull`, `hatch`: each its own.
   */
  export type Colored =
    | "hull"
    | "deck"
    | "hatch"
    | "glass"
    | "rails";

  /** The authored colors of a craft whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPACECRAFT_COLORS;

  /** Units of the controlled dimensions and derived mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SPACECRAFT_UNITS;

  /**
   * Set design bounds. The references identify the visual cue each dimension
   * supports.
   */
  export const BANDS: Readonly<
    Record<DrawnDimension, IAutoMovieModelBand>
  > = SPACECRAFT_BANDS;

  /**
   * What a spacecraft part is made to. A size left open is drawn from {@link BANDS} by the seed
   * of the use, or takes the middle of its range.
   */
  export interface IPartParams {
    /** Hatch wall to windscreen in metres. */
    readonly length?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Width over the cabin in metres. */
    readonly width?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Clear height of the cabin in metres. */
    readonly cabinHeight?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Clear width of the hatch in metres. */
    readonly hatchWidth?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Clear height of the hatch in metres. */
    readonly hatchHeight?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Length of the walkway in metres. */
    readonly walkwayLength?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Whether the walkway stands behind the hatch. Default `true`. */
    readonly walkway?: boolean;

    /** Whether a bell stands on each side of the hatch. Default `false`. */
    readonly engines?: boolean;

    /** What differs from {@link BUILD}. Each solid weighs its volume of its own material. */
    readonly build?: Readonly<Partial<Omit<IBuild, "density">>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare the spacecraft as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the cabin floor in the middle of the length.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSpacecraftPart(params);
  }
}
