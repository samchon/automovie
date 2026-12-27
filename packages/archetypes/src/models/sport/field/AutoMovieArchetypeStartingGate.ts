import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import{ STARTING_GATE_REFERENCE } from "../../../internal/track-apparatus/STARTING_GATE_REFERENCE";
import { STARTING_GATE_UNITS } from "../../../internal/track-apparatus/STARTING_GATE_UNITS";
import { TRACK_DRESSES } from "../../../internal/track-apparatus/TRACK_DRESSES";
import { createStartingGateArchetype } from "../../../internal/track-apparatus/createStartingGateArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The starting gate of a horse race, a row of stalls with front doors. */
export namespace AutoMovieArchetypeStartingGate {
  /**
   * A horse-racing starting gate: a row of stalls between padded partitions
   * under an overhead frame, each with a pair of front doors that open together
   * and a rear door a horse is loaded through.
   *
   * The gate stands on level ground with the middle of its front at the origin,
   * facing `+Z`, the way the field runs; the stalls reach back toward `-Z` by
   * the stall's depth, numbered from `-X` to `+X`. Each stall's two front
   * leaves meet at its middle, each hinged at its partition; `door0` is the
   * first stall's leaf on `-X` and every other front leaf follows it, so one
   * travel opens the whole front together up to `swing`. At 90 degrees each leaf
   * lies along its partition and the stall is open toward `+Z` but for the two
   * leaves' thickness. `rear<k>` is the k-th stall's rear door, hinged at its `+X` partition
   * and swinging back toward `-Z` as far, set independently for loading.
   * `stall<k>` is the floor of the k-th stall where a horse stands, facing
   * `+Z`.
   *
   * Use `detail: "high"` for framed leaves padded on the horse's side and padded partitions.
   *
   * @param params The number of stalls and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStartingGate.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStartingGate.Affordance,
    AutoMovieArchetypeStartingGate.Dimension
  > {
    const { detail, ...gate } = params;
    return dressModel(
      createStartingGateArchetype(gate, seed),
      detail,
      TRACK_DRESSES.startingGate,
    );
  }

  /**
   * The affordance ids, each stall `k` from 0 on `-X`:
   *
   * - `door<n>`: the front leaves' hinges, `door<2k>` on the stall's `-X` side
   *   and `door<2k+1>` on its `+X` side; every leaf follows `door0`, so
   *   `door0`'s travel opens the whole front toward `+Z`. Each hinge sits at
   *   the leaf's partition halfway up the door, on the face it opens to, its `+Y`
   *   the vertical turning axis and its `+X` along the leaf toward the stall's
   *   middle; it travels up to `swing` degrees.
   * - `rear<k>`: the stall's rear door, hinged at its `+X` partition halfway up
   *   the door with `+X` along the leaf toward `-X`, swinging back toward `-Z`
   *   up to `swing` degrees, set on its own for loading.
   * - `stall<k>`: the stall's floor at ground level, its frame at the stall's
   *   middle with `+Y` up and `+X` along the model's `+X`, where a horse stands
   *   facing `+Z`; it is the stall's clear width along `X` and its `depth`
   *   along `Z`.
   */
  export type Affordance = `door${number}` | `rear${number}` | `stall${number}`;

  /**
   * The dimensions, metres unless stated:
   *
   * - `stalls`: the number of stalls, a count.
   * - `pitch`: the distance from one partition to the next; the 20-stall Derby
   *   gate's when absent.
   * - `depth`: a stall's length from the front doors to the rear door.
   * - `height`: the overhead frame's top.
   * - `doorHeight`: the doors' and the partitions' height; `doorFoot`: their foot
   *   above the ground.
   * - `partition`: a partition's and a post's thickness; `leafThickness`: a door
   *   leaf's.
   * - `swing`: how far each door opens, degrees; 90 when absent.
   * - `mass`: the complete gate's mass, kilograms.
   */
  export type Dimension =
    | "stalls"
    | "pitch"
    | "depth"
    | "height"
    | "doorHeight"
    | "doorFoot"
    | "partition"
    | "leafThickness"
    | "swing"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STARTING_GATE_UNITS;

  /** What each size is where its author says nothing. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...STARTING_GATE_REFERENCE,
    stalls: 14,
    mass: 3500,
    depth: 2.6,
    height: 2.6,
    doorHeight: 1.2,
    doorFoot: 0.3,
    partition: 0.08,
    leafThickness: 0.03,
  };

  /**
   * The parameters: the stalls, and any free dimension the author states.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<"frame" | "door" | "partition", string>>>;
    mass: number;
    depth: number;
    height: number;
    doorHeight: number;
    doorFoot: number;
    partition: number;
    leafThickness: number;
    /**
     * The number of stalls.
     *
     * @minimum 1
     * @multipleOf 1
     */
    stalls: number;

    /** The model's id, unique in a scene; `startingGate` when absent. */
    id?: string;
  }
}
