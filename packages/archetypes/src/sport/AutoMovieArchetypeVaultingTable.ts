import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeVaultingTableData } from "../internal/track-apparatus/AutoMovieArchetypeVaultingTableData";

/** Constructs the vaulting table archetype from its recipe. */
export namespace AutoMovieArchetypeVaultingTable {
  /**
   * The kinds:
   *
   * - `men`: the men's table, its top 1.34 to 1.36 m up.
   * - `women`: the women's table, its top 1.24 to 1.26 m up.
   */
  export type Kind = "men" | "women";

  /** The affordance ids: `surface`, the top the hands come down on. */
  export type Affordance = "surface";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the top above the floor.
   * - `length`: the top along `Z`, the run's direction.
   * - `width`: the top along `X`.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "length" | "width" | "mass";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which table. */
    kind: Kind;

    /** The model's id, unique in a scene; `vaultingTable` when absent. */
    id?: string;
  }

  /**
   * A vaulting table: the padded top on a pedestal a gymnast's hands push off
   * in a vault.
   *
   * It stands on the floor with the middle of its base at the origin, the
   * gymnast running in from `-Z`. The top is a padded block whose long side
   * runs along `Z`; `surface` is its top, where the hands come down.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The table.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeVaultingTable.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeVaultingTable.Affordance,
    AutoMovieArchetypeVaultingTable.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeVaultingTable.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeVaultingTable.Dimension>(
        "vaultingTable",
        AutoMovieArchetypeVaultingTable.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeVaultingTable.Kind = params.kind;
    const d: Record<AutoMovieArchetypeVaultingTable.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeVaultingTable.BANDS[kind]);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeVaultingTable.Affordance,
      AutoMovieArchetypeVaultingTable.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "soft",
      id: params.id,
      name: "vaulting table",
      draw,
    });
    builder.box(
      "base",
      AutoMovieEngineVector3.create(
        d.width,
        AutoMovieArchetypeVaultingTable.BASE,
        d.length,
      ),
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeVaultingTable.BASE / 2,
        0,
      ),
      {
        color: "#55595f",
        density: 4,
      },
    );
    builder.rod(
      "column",
      AutoMovieArchetypeVaultingTable.COLUMN / 2,
      AutoMovieEngineVector3.create(0, AutoMovieArchetypeVaultingTable.BASE, 0),
      AutoMovieEngineVector3.create(
        0,
        d.height - AutoMovieArchetypeVaultingTable.TOP,
        0,
      ),
      { color: "#55595f", density: 4 },
    );
    builder.box(
      "top",
      AutoMovieEngineVector3.create(
        d.width,
        AutoMovieArchetypeVaultingTable.TOP,
        d.length,
      ),
      AutoMovieEngineVector3.create(
        0,
        d.height - AutoMovieArchetypeVaultingTable.TOP / 2,
        0,
      ),
      {
        color: "#2f5d9e",
      },
    );
    builder.affordance({
      id: "surface",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, d.height, 0),
      ),
      extent: null,
      width: d.width,
      depth: d.length,
    });
    return builder.build(d.mass);
  }

  /** The top block's thickness, metres. An estimate, not read at a source. */
  export const TOP: number = 0.25;

  /** The base plate's thickness, metres. An estimate, not read at a source. */
  export const BASE: number = 0.05;

  /** The column's diameter, metres. An estimate, not read at a source. */
  export const COLUMN: number = 0.12;

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["men", "women"];

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    length: "m",
    width: "m",
    mass: "kg",
  };

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieArchetypeBand>>>
  > = {
    men: {
      ...AutoMovieArchetypeVaultingTableData.SHARED,
      height: AutoMovieArchetypeBand.metres(
        1.34,
        1.36,
        AutoMovieArchetypeVaultingTableData.NORMS,
        true,
      ),
    },
    women: {
      ...AutoMovieArchetypeVaultingTableData.SHARED,
      height: AutoMovieArchetypeBand.metres(
        1.24,
        1.26,
        AutoMovieArchetypeVaultingTableData.NORMS,
        true,
      ),
    },
  };
}
