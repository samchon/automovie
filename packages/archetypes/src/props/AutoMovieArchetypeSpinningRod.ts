import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeSpinningRodData } from "../internal/hand-tool-geometry/AutoMovieArchetypeSpinningRodData";

/** Constructs the spinning rod archetype from its recipe. */
export namespace AutoMovieArchetypeSpinningRod {
  /**
   * A spinning rod with its reel: the rod standing on its butt along `+Y`, the
   * reel hanging under it toward `-Z` just above the grip, its handle on the
   * left (`-X`) turning about the reel's axis across the rod.
   *
   * - `grip`: the rod's grip the rod hand takes.
   * - `tip`: the rod's end the line runs from.
   * - `crank`: the reel's handle articulation, turning in degrees about its
   *   frame's `+Y`, the axis across the rod; the arm and the knob turn with
   *   it.
   * - `handle`: the knob the other hand turns, riding `crank`.
   *
   * @param params Any dimension the author fixes inside its band, and an
   *   optional scene id.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, the middle of each band.
   * @returns The rod.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeSpinningRod.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSpinningRod.Affordance,
    AutoMovieArchetypeSpinningRod.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSpinningRod.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeSpinningRod.Dimension>(
        "spinningRod",
        AutoMovieArchetypeSpinningRod.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeSpinningRod.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeSpinningRod.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeSpinningRod.Affordance,
      AutoMovieArchetypeSpinningRod.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "plastic",
      id: params.id,
      name: "spinning rod",
      draw,
    });
    const radius: number = 0.006;
    builder.rod(
      "rod",
      radius,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, d.length, 0),
      { color: "#2c2f33" },
    );
    // The reel under the rod just above the grip, its axis across the rod.
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      GRIP + 0.05,
      -0.07,
    );
    builder.box(
      "reel",
      AutoMovieEngineVector3.create(0.045, 0.05, 0.06),
      axis,
      {
        color: "#7d8288",
      },
    );
    const hub: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      -0.03,
      axis.y,
      axis.z,
    );
    const knob: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      -0.03,
      axis.y - d.crank,
      axis.z,
    );
    builder.rod("arm", 0.004, hub, knob, { color: "#4a4e53" });
    builder.rod(
      "knob",
      0.008,
      knob,
      AutoMovieEngineVector3.create(-0.055, knob.y, knob.z),
      {
        color: "#1d1f22",
      },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, GRIP / 2, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: 0.025,
      length: GRIP,
    });
    builder.affordance({
      id: "tip",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, d.length, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "crank",
      kind: "crank",
      extent: null,
      parts: ["arm", "knob"],
      frame: AutoMovieArchetypeFrame.facing(
        hub,
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
    });
    builder.affordance({
      id: "handle",
      kind: "handle",
      rides: "crank",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(-0.045, knob.y, knob.z),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "precision",
      aperture: 0.016,
      length: 0.025,
    });
    return builder.build(d.mass);
  }

  /**
   * The affordance ids. The rod stands on its butt along `+Y` with the reel
   * under it toward `-Z`:
   *
   * - `grip`: the rod's lowest 0.12 m from the butt, a handle the rod hand holds
   *   in a power grip round its 25 mm. Its frame sits on the axis at the grip's
   *   middle, with `+X` up the rod and `+Y` toward `-Z`; any turn about it is
   *   the same grasp.
   * - `tip`: the rod's end at its `length`, an unrotated working surface whose
   *   `+Y` runs out along the rod, where the line leaves.
   * - `crank`: the reel's handle articulation at its hub on the reel's `-X` side,
   *   turning without limit about its `+Y` axis along `+Z`, in degrees; the arm
   *   and the knob turn with it.
   * - `handle`: the knob at the arm's end, `crank` below the hub at rest, a 25 mm
   *   handle the other hand turns in a precision grip round its 16 mm, with
   *   `+X` along `X` and `+Y` toward `-Z`. It rides `crank`.
   */
  export type Affordance = "grip" | "tip" | "crank" | "handle";

  /** The dimensions the author may fix inside their bands. */
  export type Dimension = "length" | "mass" | "retrieve" | "crank";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    mass: "kg",
    retrieve: "m",
    crank: "m",
  };

  /** The dimensions fixed by the author, and an optional scene id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the family name. */
    id?: string;
  }

  /** The sourced bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      1.5,
      2.4,
      AutoMovieArchetypeSpinningRodData.ROD,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.3,
      0.5,
      AutoMovieArchetypeSpinningRodData.ROD,
    ),
    retrieve: AutoMovieArchetypeBand.metres(
      0.6,
      0.95,
      AutoMovieArchetypeSpinningRodData.RETRIEVE,
    ),
    crank: AutoMovieArchetypeBand.metres(
      0.045,
      0.055,
      AutoMovieArchetypeSpinningRodData.CRANK,
    ),
  };
}

/*
 * How far the grip runs up from the butt, metres: the rod family's own grip.
 */
const GRIP: number = 0.12;
