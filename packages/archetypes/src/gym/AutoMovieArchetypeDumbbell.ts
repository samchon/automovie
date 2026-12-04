import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDensity } from "../core/AutoMovieArchetypeDensity";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { DumbbellRecipe } from "../internal/load-models/DumbbellRecipe";

/** Public operations for Auto Movie Archetype Dumbbell. */
export namespace AutoMovieArchetypeDumbbell {
  /**
   * A dumbbell: a short handle with a steel head at each end, held in one hand.
   *
   * It lies along `X` with the handle's middle at the origin. Each head is a
   * solid steel cylinder as thick as its own radius times `SQUAT`, sized so the
   * two heads and the handle weigh the dumbbell's mass, so a heavier one is
   * larger. `grip` is the handle, taken from the `-Z` side.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The dumbbell.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeDumbbell.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeDumbbell.Affordance,
    AutoMovieArchetypeDumbbell.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeDumbbell.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeDumbbell.Dimension>(
        "dumbbell",
        DumbbellRecipe.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeDumbbell.Kind = params.kind ?? "fixed";
    const d: Partial<Record<AutoMovieArchetypeDumbbell.Dimension, number>> =
      draw.dimensions(DumbbellRecipe.BANDS[kind], DumbbellRecipe.BANDS);
    const half: number = d.handle! / 2;
    const slim: number = d.diameter! / 2;

    // Each head's radius from its share of the mass: a cylinder of steel as
    // thick as SQUAT radii.
    const steel: number =
      Math.max(
        0,
        d.mass! -
          AutoMovieArchetypeDensity.STEEL * Math.PI * slim * slim * d.handle!,
      ) / 2;
    const radius: number = Math.max(
      slim,
      Math.cbrt(
        steel /
          (AutoMovieArchetypeDensity.STEEL * Math.PI * DumbbellRecipe.SQUAT),
      ),
    );
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeDumbbell.Affordance,
      AutoMovieArchetypeDumbbell.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "steel",
      id: params.id,
      name: "dumbbell",
      draw,
    });
    builder.rod(
      "handle",
      slim,
      AutoMovieEngineVector3.create(-half, 0, 0),
      AutoMovieEngineVector3.create(half, 0, 0),
      { color: "#b8bcc2" },
    );
    for (const side of [1, -1] as const)
      builder.rod(
        side === 1 ? "head-left" : "head-right",
        radius,
        AutoMovieEngineVector3.create(side * half, 0, 0),
        AutoMovieEngineVector3.create(
          side * (half + DumbbellRecipe.SQUAT * radius),
          0,
          0,
        ),
        { color: "#2c2f33" },
      );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.diameter!,
      length: d.handle!,
    });
    return builder.build(d.mass!);
  }

  /**
   * The kinds of dumbbell: `fixed`, a fixed-weight dumbbell whose steel heads
   * grow with its mass.
   */
  export type Kind = "fixed";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = DumbbellRecipe.KINDS;

  /** A head's thickness in its own radii. An estimate, not read at a source. */
  export const SQUAT: number = DumbbellRecipe.SQUAT;

  /**
   * The affordance ids: `grip`, the handle between the heads, taken from the
   * `-Z` side.
   */
  export type Affordance = "grip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `handle`: the handle's length between the heads.
   * - `diameter`: the handle's thickness.
   * - `mass`: kilograms.
   */
  export type Dimension = "handle" | "diameter" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = DumbbellRecipe.UNITS;

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which dumbbell; `fixed` when absent. */
    kind?: Kind;

    /** The model's id, unique in a scene; `dumbbell` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = DumbbellRecipe.BANDS;
}
