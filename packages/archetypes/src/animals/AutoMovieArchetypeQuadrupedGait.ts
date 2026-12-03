import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieGaitTable } from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";

/**
 * Reads stride periods, stance fractions and touchdown phases from species
 * tables.
 */
export namespace AutoMovieArchetypeQuadrupedGait {
  /**
   * Closed names for gait clocks, from walking to leaded, ambling and collected
   * gaits. A species supplies only the clocks it supports.
   */
  export type Gait =
    | "walk"
    | "trot"
    | "tolt"
    | "pace"
    | "runningWalk"
    | "rack"
    | "foxTrot"
    | "pasoLlano"
    | "pasoCorto"
    | "canter"
    | "gallop"
    | "passage"
    | "piaffe"
    | "reinBack";

  /** Gaits with separate mirrored leads, `canter` and `gallop`. */
  export const LEADED: readonly Gait[] = ["canter", "gallop"];

  /**
   * Trunk oscillation cycles per stride. Canter and gallop use one cycle. Every
   * other declared gait uses two.
   */
  export const BEATS: Readonly<Record<Gait, number>> = {
    walk: 2,
    trot: 2,
    tolt: 2,
    pace: 2,
    runningWalk: 2,
    rack: 2,
    foxTrot: 2,
    pasoLlano: 2,
    pasoCorto: 2,
    canter: 1,
    gallop: 1,
    passage: 2,
    piaffe: 2,
    reinBack: 2,
  };

  /** Left or right lead of a canter or gallop. */
  export type Lead = "left" | "right";

  /** Names a gait and its lead for a query of one stride. */
  export interface IStride {
    /** Gait to read from the species table. */
    gait: Gait;

    /** Side used to mirror phases for a canter or gallop. */
    lead: Lead;
  }

  /**
   * A quadruped gait: the shared legged contract over this vocabulary and the
   * four hooves or paws.
   */
  export type IGait =
    IAutoMovieGaitTable.IGait<AutoMovieArchetypeQuadrupedBody.Limb>;

  /**
   * A quadruped species' gait table: the shared legged contract over this gait
   * vocabulary and the four limbs. Species producers own its values.
   */
  export type ITable = IAutoMovieGaitTable<
    Gait,
    AutoMovieArchetypeQuadrupedBody.Limb
  >;

  /**
   * The four limbs every quadruped table declares, left fore first as the
   * stride's reference foot, each with its pair and side.
   */
  export const LIMBS: readonly IAutoMovieGaitTable.ILimb<AutoMovieArchetypeQuadrupedBody.Limb>[] =
    [
      { effector: "leftFore", pair: "fore", side: "left" },
      { effector: "rightFore", pair: "fore", side: "right" },
      { effector: "leftHind", pair: "hind", side: "left" },
      { effector: "rightHind", pair: "hind", side: "right" },
    ];

  /**
   * Species identity for refusals and the gait table for clock and phase
   * queries.
   */
  export type ClockSource = Pick<
    AutoMovieArchetypeQuadruped.ISpecies,
    "archetype" | "table"
  >;

  /** Stride period, timing spread and planted fractions at a requested speed. */
  export interface ITiming {
    /** Stride duration in seconds, after tempo displacement and height scaling. */
    stride: number;

    /** Height-scaled stride-time spread in seconds. */
    deviation: number;

    /** Fore-foot stance time divided by the interpolated period before tempo. */
    duty: number;

    /**
     * Hind-foot stance fraction when either bracket row authors a pair-specific
     * contact duration. When absent, use `duty`.
     */
    hindDuty?: number;
  }

  /**
   * Looks up one gait's table.
   *
   * @param species Species identity and admitted gait table.
   * @param gait Name of the gait to find.
   * @returns The stored gait definition.
   * @throws {AutoMovieArchetypeRefusal} If the gait is absent. The refusal
   *   lists the automatic gait alternatives.
   */
  export function of(species: ClockSource, gait: Gait): IGait {
    const found: IGait | undefined = species.table.gaits[gait];
    if (found === undefined)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: species.archetype,
        axis: "gait",
        value: gait,
        feasible: { kind: "alternatives", values: [...species.table.order] },
        reason: `a ${species.archetype} has no declared ${gait}`,
        fix: "name one of its gaits",
      });
    return found;
  }

  /**
   * Computes the speed and time scale for a query at a given height.
   *
   * @param species Clock source with its declared scaling and reference height.
   * @param withers Withers height in metres.
   * @returns One for absolute scaling. Otherwise the square root of the query
   *   height divided by reference height. This is a provisional similarity
   *   based on withers height.
   */
  export function scale(species: ClockSource, withers: number): number {
    if (species.table.scaling === "absolute") return 1;
    return Math.sqrt(withers / species.table.reference);
  }

  /**
   * Reads a gait's inclusive speed interval at the supplied height.
   *
   * @param species Species identity and admitted clock table.
   * @param gait Name of the gait to query.
   * @param withers Withers height in metres. Defaults to the table reference.
   * @returns Minimum and maximum metres per second. Both are the same for a
   *   single-point clock.
   * @throws {AutoMovieArchetypeRefusal} If the gait is absent.
   */
  export function range(
    species: ClockSource,
    gait: Gait,
    withers: number = species.table.reference,
  ): IRangeResult {
    const rows: readonly IAutoMovieGaitTable.IRow[] = of(species, gait).rows;
    const by: number = scale(species, withers);
    return {
      minimum: rows[0]!.speed * by,
      maximum: rows[rows.length - 1]!.speed * by,
    };
  }

  /**
   * Samples the admitted clock at a speed within its inclusive range.
   *
   * Interpolates the bracketing rows at equivalent reference speed and scales
   * the resulting stride and spread. `tempo` changes period by its share of
   * that spread. Both duty factors still use the period before that change.
   *
   * @param species Species identity and admitted clock table.
   * @param gait Name of the gait to query.
   * @param speed Speed in metres per second within the height-scaled range.
   * @param tempo Displacement from −1 to 1 through the declared timing spread.
   *   Defaults to zero.
   * @param withers Positive withers height in metres. Defaults to the table's
   *   reference height.
   * @returns The clock and planted fractions. A bracket using the default
   *   contact duration for both pairs omits the separate hind duty.
   * @throws {AutoMovieArchetypeRefusal} For an unknown gait, or a speed, tempo
   *   or height outside its range.
   */
  export function timing(
    species: ClockSource,
    gait: Gait,
    speed: number,
    tempo: number = 0,
    withers: number = species.table.reference,
  ): ITiming {
    return prepareTiming(species, gait, tempo, withers)(speed);
  }

  /** Bind an admitted gait table and height to read stride timing by speed. */
  export function prepareTiming(
    species: ClockSource,
    gait: Gait,
    tempo: number = 0,
    withers: number = species.table.reference,
  ): (speed: number) => ITiming {
    /*
     * Report a malformed timing coordinate with its dimensional range.
     */
    function refuse(
      axis: string,
      value: number,
      low: number,
      high: number | null,
      unit: string,
      reason: string,
    ): never {
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: species.archetype,
        axis,
        value,
        feasible: { kind: "range", minimum: low, maximum: high, unit },
        reason,
        fix: `give a ${axis} inside its range`,
      });
    }
    if (withers <= 0)
      refuse("withers", withers, 0, null, "m", "a height is positive");
    if (tempo < -1 || tempo > 1)
      refuse(
        "tempo",
        tempo,
        -1,
        1,
        "",
        "tempo is a coordinate from -1 to 1 of the declared timing spread",
      );
    const rows: readonly IAutoMovieGaitTable.IRow[] = of(species, gait).rows;
    const by: number = scale(species, withers);
    const lowest: number = rows[0]!.speed;
    const highest: number = rows[rows.length - 1]!.speed;
    const minimum: number = lowest * by;
    const maximum: number = highest * by;
    const bracket = AutoMovieEngineKeyframeSearch.prepareSegment(
      rows.length,
      (index) => rows[index]!.speed,
      "previous",
    );
    const single: boolean = rows.length === 1;
    const contacts: IContactRow[] = rows.map(
      (row: IAutoMovieGaitTable.IRow): IContactRow => ({
        speed: row.speed,
        stride: row.stride,
        deviation: row.deviation,
        fore: row.stances?.fore ?? row.stance,
        hind: row.stances?.hind ?? row.hindStance ?? row.stance,
        separateHind:
          row.hindStance !== undefined ||
          row.stances?.fore !== undefined ||
          row.stances?.hind !== undefined,
      }),
    );
    const segments = (single ? contacts : contacts.slice(0, -1)).map(
      (low: IContactRow, index: number): ((similar: number) => ITiming) => {
        const high: IContactRow = single ? low : contacts[index + 1]!;
        const span: number = high.speed - low.speed;
        const deviationOf = prepareBlend(low.deviation, high.deviation);
        const strideOf = prepareBlend(low.stride, high.stride);
        const stanceOf = prepareBlend(low.fore, high.fore);
        const hindOf =
          low.separateHind || high.separateHind
            ? prepareBlend(low.hind, high.hind)
            : undefined;
        return (similar: number): ITiming => {
          const share: number = single ? 0 : (similar - low.speed) / span;
          const deviation: number = deviationOf(share);
          const stride: number = strideOf(share);
          return {
            stride: (stride + tempo * deviation) * by,
            deviation: deviation * by,
            duty: stanceOf(share) / stride,
            ...(hindOf === undefined ? {} : { hindDuty: hindOf(share) / stride }),
          };
        };
      },
    );
    return (speed: number): ITiming => {
      if (speed < minimum || speed > maximum)
        throw new AutoMovieArchetypeRefusal({
          kind: "parameter",
          archetype: species.archetype,
          axis: "speed",
          value: speed,
          feasible: { kind: "range", minimum, maximum, unit: "m/s" },
          reason: `a ${species.archetype} of ${withers} m has no declared ${gait} at ${speed} m/s`,
          fix: "choose a speed inside the gait's range, or another gait",
        });

      // Read the reference speed at the same Froude number, held inside the
      // rows against rounding at the ends.
      const similar: number = Math.max(lowest, Math.min(highest, speed / by));
      return segments[bracket(similar)]!(similar);
    };
  }

  /**
   * Reads a foot's touchdown as a fraction of the stride.
   *
   * Right lead mirrors the four leaded offsets, then restarts the clock at left
   * fore touchdown. Other gaits use the stored offsets for both leads.
   *
   * @param species Species identity and admitted timing table.
   * @param stride Gait and lead being evaluated.
   * @param limb Foot to read.
   * @returns Touchdown phase from zero up to one, excluding one.
   * @throws {AutoMovieArchetypeRefusal} If the gait is absent.
   */
  export function phase(
    species: ClockSource,
    stride: IStride,
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): number {
    const phases: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, number>
    > = of(species, stride.gait).phases;
    if (stride.lead === "left" || !LEADED.includes(stride.gait))
      return phases[limb];
    const mirror: AutoMovieArchetypeQuadrupedBody.Limb =
      limb === "leftFore"
        ? "rightFore"
        : limb === "rightFore"
          ? "leftFore"
          : limb === "leftHind"
            ? "rightHind"
            : "leftHind";
    const shifted: number = phases[mirror] - phases.rightFore;
    return shifted < 0 ? shifted + 1 : shifted;
  }

  /** The result of `range`. */
  export interface IRangeResult {
    /** The gait's least speed at the height, metres per second. */
    minimum: number;

    /** The gait's greatest speed at the height, metres per second. */
    maximum: number;
  }

  interface IContactRow {
    speed: number;
    stride: number;
    deviation: number;
    fore: number;
    hind: number;
    separateHind: boolean;
  }

  function prepareBlend(from: number, to: number): (share: number) => number {
    const span: number = to - from;
    return (share) => from + span * share;
  }
}
