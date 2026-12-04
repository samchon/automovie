import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeJumpRopeData } from "../internal/training-apparatus/AutoMovieArchetypeJumpRopeData";

/** Constructs the jump rope archetype from its recipe. */
export namespace AutoMovieArchetypeJumpRope {
  /**
   * A skipping rope:two handles joined by a cord, laid straight on the floor.
   *
   * It lies along `X` centred over the origin, a handle at each end and the
   * cord between them. `leftGrip` (at `+X`) and `rightGrip` (at `-X`) are the
   * handles, taken from above, each along `X`; the cord is rigid and straight
   * here, its swing the act's.
   *
   * @param params The cable, the handle and any dimension the author fixes.
   * @param seed The seed that draws the cable and the handle when they are not
   *   given and every dimension left free inside its band; absent, the first of
   *   each and the middle of each band.
   * @returns The rope.
   * @throws {AutoMovieArchetypeRefusal} For a cable or handle Rogue does not
   *   list, or a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeJumpRope.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeJumpRope.Affordance,
    AutoMovieArchetypeJumpRope.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeJumpRope.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeJumpRope.Dimension>(
        "jumpRope",
        AutoMovieArchetypeJumpRope.UNITS,
        seed,
        params,
      );
    /*
     * One of Rogue's lists, given or picked whole.
     */
    function pick<Name extends string>(
      axis: string,
      given: Name | undefined,
      models: Readonly<Record<Name, Figures>>,
    ): ICreatePickResult<Name> {
      return draw.model<Name>(axis, given, models);
    }
    const cable: ICreateCable = pick(
      "cable",
      params.cable,
      AutoMovieArchetypeJumpRope.CABLES,
    );
    const handle: ICreateHandle = pick(
      "handle",
      params.handle,
      AutoMovieArchetypeJumpRope.HANDLES,
    );
    const d: Record<AutoMovieArchetypeJumpRope.Dimension, number> = {
      ...draw.dimensions(AutoMovieArchetypeJumpRope.BANDS),
      length: cable.figures.length!,
      handleLength: handle.figures.handleLength!,
    };
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeJumpRope.Affordance,
      AutoMovieArchetypeJumpRope.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "plastic",
      id: params.id,
      name: `skipping rope ${handle.name}, ${cable.name} cable`,
      draw,
    });
    const r: number = d.gripDiameter / 2;
    const inner: number = d.length / 2;
    const end: number = inner + d.handleLength;
    builder.rod(
      "cord",
      AutoMovieArchetypeJumpRope.CORD / 2,
      AutoMovieEngineVector3.create(-inner, r, 0),
      AutoMovieEngineVector3.create(inner, r, 0),
      {
        color: "#d4a017",
      },
    );
    for (const [id, part, sign] of [
      ["leftGrip", "leftHandle", 1],
      ["rightGrip", "rightHandle", -1],
    ] as const) {
      builder.rod(
        part,
        r,
        AutoMovieEngineVector3.create(sign * inner, r, 0),
        AutoMovieEngineVector3.create(sign * end, r, 0),
        {
          color: "#2c2f33",
        },
      );
      builder.affordance({
        id,
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create((sign * (inner + end)) / 2, r, 0),
        ),
        extent: null,
        grip: "power",
        aperture: d.gripDiameter,
        length: d.handleLength,
      });
    }
    return builder.build(d.mass);
  }

  /** The cable's diameter, metres: the maker's 3/32 in (see the source). */
  export const CORD: number = (3 / 32) * AutoMovieArchetypeUnits.INCH;

  /**
   * The affordance ids:
   *
   * - `leftGrip`, `rightGrip`: the handles at `+X` and `-X`, taken from above.
   */
  export type Affordance = "leftGrip" | "rightGrip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: the cable's, between the handles.
   * - `handleLength`, `gripDiameter`: each handle's.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "handleLength" | "gripDiameter" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    handleLength: "m",
    gripDiameter: "m",
    mass: "kg",
  };

  /** Rogue's cable lengths. */
  export type Cable = "10ft" | "11ft";

  /**
   * Each cable's length, metres, the default first: Rogue's "cable of 120 in,
   * or 10 and 11 ft".
   */
  export const CABLES: Readonly<
    Record<Cable, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    "10ft": { length: 120 * AutoMovieArchetypeUnits.INCH },
    "11ft": { length: 11 * AutoMovieArchetypeUnits.FOOT },
  };

  /** Rogue's SR-1 handles. */
  export type Handle = "SR-1" | "SR-1S" | "SR-1L";

  /**
   * Each handle's length, metres, the default first: Rogue's "handles of 5.25
   * (SR-1S), 6.75 (SR-1) and 7.5 in (SR-1L)".
   */
  export const HANDLES: Readonly<
    Record<Handle, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    "SR-1": { handleLength: 6.75 * AutoMovieArchetypeUnits.INCH },
    "SR-1S": { handleLength: 5.25 * AutoMovieArchetypeUnits.INCH },
    "SR-1L": { handleLength: 7.5 * AutoMovieArchetypeUnits.INCH },
  };

  /**
   * The parameters: the cable, the handle, and any free dimension fixed to a
   * value inside its band.
   */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "length" | "handleLength">, number>
  > {
    /** Rogue's cable; drawn from the seed when absent. */
    cable?: Cable;

    /** Rogue's handle; drawn from the seed when absent. */
    handle?: Handle;

    /** The model's id, unique in a scene; `jumpRope` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<
    Record<
      Exclude<Dimension, "length" | "handleLength">,
      IAutoMovieArchetypeBand
    >
  > = {
    gripDiameter: AutoMovieArchetypeBand.metres(
      0.875 * AutoMovieArchetypeUnits.INCH,
      0.875 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeJumpRopeData.ROGUE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.1,
      0.3,
      "the Rogue pages read give no weight",
      true,
    ),
  };

  interface ICreatePickResult<Name extends string> {
    name: Name | undefined;
    figures: Figures;
  }

  interface ICreateCable {
    name: AutoMovieArchetypeJumpRope.Cable | undefined;
    figures: Figures;
  }

  interface ICreateHandle {
    name: AutoMovieArchetypeJumpRope.Handle | undefined;
    figures: Figures;
  }
}

/*
 * One read cable's or handle's figures, metres.
 */
type Figures = Readonly<
  Partial<Record<AutoMovieArchetypeJumpRope.Dimension, number>>
>;
