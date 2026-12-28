import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareStillRingsPart } from "../../internal/gym-parts/declareStillRingsPart";
import { STILL_RINGS_BANDS } from "../../internal/suspended-apparatus/STILL_RINGS_BANDS";
import { STILL_RINGS_UNITS } from "../../internal/suspended-apparatus/STILL_RINGS_UNITS";
import { SUSPENDED_COLORS } from "../../internal/suspended-apparatus/SUSPENDED_COLORS";
import { SUSPENDED_DRESSES } from "../../internal/suspended-apparatus/SUSPENDED_DRESSES";
import { createStillRingsArchetype } from "../../internal/suspended-apparatus/createStillRingsArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** The still rings of men's gymnastics: two wooden rings on straps under a tall frame. */
export namespace AutoMovieArchetypeStillRings {
  /**
   * A competition still-rings frame, held to the floor by four cables. Each ring
   * has its own grip and swings fore and aft, sideways and round about its cable's
   * attachment. The model stands on the floor and the two rings sit side by side
   * along X.
   *
   * With its `webbing` measured, a strap is limp between its cable's end and its ring,
   * and `leftLift` and `rightLift` raise a ring that nobody hangs from.
   *
   * Use `detail: "high"` for a frame of rolled tube on bolted feet.
   *
   * @param params Installed masses, optional dimensions and source.
   * @param seed Selects unspecified competition dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeStillRings.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStillRings.Affordance,
    AutoMovieArchetypeStillRings.Dimension
  > {
    const { detail, ...rings } = params;
    return dressModel(
      createStillRingsArchetype(rings, seed),
      detail,
      SUSPENDED_DRESSES.stillRings,
    );
  }

  /**
   * The affordance ids:
   *
   * - `leftPivot`, `rightPivot`: each ring's cable attachment under the beam, on
   *   `+X` and `-X` half the `spacing` from the middle, the lower inner edge's
   *   height plus the `suspension` above the floor. Each is a hinge whose `+Y`
   *   axis runs along `X`, so the cable, strap and ring swing fore and aft, up
   *   to `swing` degrees either way.
   * - `leftSway`, `rightSway`: the hinge sideways at the same place, positive
   *   toward `+X`, up to `sway` degrees either way.
   * - `leftTwist`, `rightTwist`: the turn of the ring about its cable.
   * - `leftLift`, `rightLift`: with `webbing`, how far the ring is lifted along its
   *   cable's line, metres, up to the strap's length.
   * - `leftStrapTop`, `rightStrapTop`, `leftStrapFoot`, `rightStrapFoot`: with
   *   `webbing`, where each strap is fast to its cable and to its ring.
   * - `leftGrip`, `rightGrip`: the bottom of each ring, the tube's axis at the
   *   ring's lowest point, where a hand closes round the tube's diameter
   *   (`diameter`); any turn about it is the same grasp. Each frame is
   *   unrotated at rest, with `+X` along the ring's bottom, and rides its
   *   side's pivot, so it moves as the ring swings. The grip is one of the
   *   ring's 12 straight sections long.
   */
  export type Affordance =
    | "leftGrip"
    | "rightGrip"
    | "leftPivot"
    | "rightPivot"
    | "leftSway"
    | "rightSway"
    | "leftTwist"
    | "rightTwist"
    | "leftLift"
    | "rightLift"
    | "leftStrapTop"
    | "rightStrapTop"
    | "leftStrapFoot"
    | "rightStrapFoot";

  /**
   * Ring bore, wall thickness, lower inner edge above the floor, attachment
   * span and spacing, strap dimensions, and model mass.
   *
   * `strapThickness` and `cable`, a cable's diameter, complete what a ring hangs
   * on. `beamLength`, `beamHeight` and `beamDepth` size the beam, `post` the side
   * of a post, `footWidth`, `footHeight` and `footDepth` its foot. `brace` is the
   * diameter of a slanting brace, `braceReach` its place on the foot from the post
   * and `braceHeight` its place up the post. `guySpan` and `guyDepth` set the floor
   * anchors apart along the beam and across it, and `guyDiameter` is a floor
   * cable's thickness. `swing` and `sway` are a ring's travel to either side,
   * degrees.
   */
  export type Dimension =
    | "opening"
    | "diameter"
    | "innerHeight"
    | "suspension"
    | "spacing"
    | "strapLength"
    | "strapWidth"
    | "ringMass"
    | "strapMass"
    | "cableMass"
    | "mass"
    | "strapThickness" | "cable"
    | "beamLength" | "beamHeight" | "beamDepth"
    | "post" | "footWidth" | "footHeight" | "footDepth"
    | "brace" | "braceReach" | "braceHeight"
    | "guySpan" | "guyDepth" | "guyDiameter"
    | "swing" | "sway";

  /**
   * The parts that have a color of their own:
   *
   * - `rings`, `straps`, `cables`: each its own.
   * - `frame`, `feet`, `guys`: the posts with the beam and the braces, their feet, and the wires.
   */
  export type Colored = "frame" | "feet" | "cables" | "straps" | "rings" | "guys";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SUSPENDED_COLORS.stillRings;

  /** Fixed dimension overrides and the scene model id. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** Installed assembly, including both hanging sets, in kilograms. */
    mass: number;

    /** Kilograms for a single bare ring, strap and cable respectively. */
    ringMass: number;
    strapMass: number;
    cableMass: number;

    /** What was measured of a strap's section; absent, the straps stay straight. */
    webbing?: IAutoMovieModelLine.IMatter;

    /** Model id, defaulting to the producer id. */
    id?: string;
  }

  /** Metres for geometry and kilograms for model mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = STILL_RINGS_UNITS;

  /** Competition dimensions only. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    STILL_RINGS_BANDS;

  /** Reference masses in kilograms. */
  export const REFERENCE = {
    mass: 147,
    ringMass: 0.3,
    strapMass: 0.15,
    cableMass: 0.3,
  } as const;

  /**
   * Still rings that are one part, each size and travel as {@link Dimension} describes it.
   *
   * The straps are straight, as the weight of a gymnast holds them.
   */
  export interface IPartParams
    extends
      Readonly<
        Partial<
          Record<Exclude<Dimension, "mass" | "ringMass" | "strapMass" | "cableMass">, PartMeasure>
        >
      > {
    /** The whole apparatus with both hanging sets, kilograms. */
    readonly massKg?: PartMeasure;

    /** One bare ring, kilograms. */
    readonly ringKg?: PartMeasure;

    /** One strap, kilograms. */
    readonly strapKg?: PartMeasure;

    /** One cable, kilograms. */
    readonly cableKg?: PartMeasure;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare still rings as one part that stands on the floor over `base`, the rings side by side
   * along `X` with the sites `leftGrip` at `+X` and `rightGrip` at `-X` at their bottoms.
   *
   * For each side the control `<side>Pivot` swings the ring about `+X`, `<side>Sway` takes it
   * sideways, positive toward `+X`, and `<side>Twist` turns it about its cable, all degrees.
   *
   * @param params Any size in place of the middle of its norm, and the weights; those of
   *   {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareStillRingsPart(params);
  }
}
