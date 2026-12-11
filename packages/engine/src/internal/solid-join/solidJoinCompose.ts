import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieResult,
  IAutoMovieLoftContract,
  IAutoMovieSolidAtlas,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidJoin,
  IAutoMovieSolidJoinWidthLaw,
  IAutoMovieSolidRail,
  IAutoMovieSolidRailPartWidth,
  IAutoMovieSolidRailStation,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { solidJoinCrossing } from "../solid-construction/solidJoinCrossing";
import { solidJoinNormalCheck } from "../solid-construction/solidJoinNormalCheck";
import { solidRailAt } from "../solid-rail/solidRailAt";
import { solidRailExplain } from "../solid-rail/solidRailExplain";
import { solidIntersectionTrace } from "../solid-trace/solidIntersectionTrace";
import { solidIntersectionTraceAtlas } from "../solid-trace/solidIntersectionTraceAtlas";
import { solidIntersectionTraceBeyond } from "../solid-trace/solidIntersectionTraceBeyond";
import type { ISolidJoinCreateWidthsResult } from "./ISolidJoinCreateWidthsResult";
import { SOLID_JOIN_FOLD_SHARES } from "./SOLID_JOIN_FOLD_SHARES";
import { solidJoinRibbons } from "./solidJoinRibbons";

/** Compose one join at the widths given. */
export function solidJoinCompose(
  input: IAutoMovieSolidJoin.IInput,
  keep: IAutoMovieSolidRail.Keep,
  projectLeanAtRail: boolean,
): IAutoMovieSolidJoin.IResult {
  const traced: IAutoMovieSolidIntersection.IResult =
    input.curve !== undefined
      ? { curve: input.curve, diagnostics: [] }
      : solidIntersectionTrace(input);
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [
    ...traced.diagnostics,
  ];
  const host: IAutoMovieSolidAtlas = solidIntersectionTraceAtlas(input.host);
  const producer: string = `solid.join.${input.part.name}.${host.name}`;

  /**
   * Append a failed premise.
   *
   * No rollback of any caller-owned body is claimed.
   */
  function fail(
    contract: string,
    detail: string,
    faults: number[] = [],
    errors?: readonly IAutoMovieGeometryError[],
  ): IAutoMovieSolidJoin.IResult {
    diagnostics.push({ producer, level: 6, contract, detail });
    return { join: null, diagnostics, faults, ...(errors === undefined ? {} : { errors }) };
  }
  if (traced.curve === null) return { join: null, diagnostics };
  if (diagnostics.length !== 0) return { join: null, diagnostics };
  const curve: IAutoMovieSolidIntersection.ICurve = traced.curve;
  const period: number = 2 * Math.PI;
  const t0: number = curve.points[0]!.t;
  const mode: IAutoMovieSolidRail.Mode =
    input.parameter === undefined || input.parameter.kind === "phase"
      ? "station"
      : input.parameter.kind === "arc" && input.parameter.lean === true
        ? "lean"
        : "square";
  const width: IAutoMovieSolidJoin.IPartWidth = input.width.part;
  const partWidth: IAutoMovieSolidJoinWidthLaw | IAutoMovieSolidRailStation =
    typeof width === "function"
      ? {
          type: "sampled",
          width: (t: number): number => width.call(input.width, t),
        }
      : width.type === undefined
        ? { type: "station", station: width.station }
        : width;
  /** Read the part width at `t`, a sampled width as a chord. */
  function widthAt(t: number): IAutoMovieSolidRailPartWidth {
    return partWidth.type === "sampled"
      ? { type: "chord", chord: partWidth.width(t) }
      : partWidth;
  }

  // Rails by parameter, solved once: the join's checks, the blend's columns and the clip ask for the same
  // parameters (the traced points' and the columns', bitwise the same values), and callers only read them.
  const rails: Map<
    number,
    IAutoMovieResult<IAutoMovieSolidRail.IRail | null, IAutoMovieGeometryError, null>
  > = new Map();

  /**
   * Solve the rail at `t`, or null.
   *
   * Each parameter's rail or failure is cached for the join's lifetime.
   */
  function readRail(
    t: number,
  ): IAutoMovieResult<IAutoMovieSolidRail.IRail | null, IAutoMovieGeometryError, null> {
    const known = rails.get(t);
    if (known !== undefined) return known;
    const p: IAutoMovieSolidIntersection.IPoint | null = curve.at(t);

    // A declared loop's sides where it supplies them; a point at which it cannot name them has no rail.
    const sides = p === null ? undefined : input.toward?.(p);
    if (sides !== undefined && !sides.success) {
      rails.set(t, sides);
      return sides;
    }
    const solved: IAutoMovieSolidRail.IRail | null =
      p === null || sides?.value === null
        ? null
        : solidRailAt(
            input.part,
            host,
            p,
            keep,
            widthAt(t),
            input.width.host(t),
            mode,
            sides?.value,
            input.width.lean?.(t),
            projectLeanAtRail,
          );
    const result = { success: true as const, value: solved };
    rails.set(t, result);
    return result;
  }
  const rail: IAutoMovieSolidJoin.IJoin["rail"] = (t) => readRail(t).value;

  /** Explain the same solve as `rail`. */
  const explain: IAutoMovieSolidJoin.IJoin["explain"] = (
    t: number,
  ): IAutoMovieSolidRail.IExplanation | null => {
    const p: IAutoMovieSolidIntersection.IPoint | null = curve.at(t);
    const sides = p === null ? undefined : input.toward?.(p);
    if (sides !== undefined && !sides.success)
      return { rail: null, refusal: readGeometryFailureReason(sides), quantities: {} };
    return p === null
      ? null
      : solidRailExplain(
          input.part,
          host,
          p,
          keep,
          widthAt(t),
          input.width.host(t),
          mode,
          sides?.value ?? undefined,
          input.width.lean?.(t),
          projectLeanAtRail,
        );
  };

  /**
   * Explain why the column at t is missing.
   *
   * Names the rail's failed premise and quantities, or the ribbons when the
   * rail solved.
   */
  function missing(t: number): string {
    const read: IAutoMovieSolidRail.IExplanation | null = explain(t);
    if (read === null) return "the curve has no point there";
    const numbers: string = Object.entries(read.quantities)
      .map(
        ([key, value]: [string, number]): string =>
          `${key} ${Number(value.toPrecision(6))}`,
      )
      .join(", ");
    return read.refusal === null
      ? `the rails solved but their ribbons did not (${numbers})`
      : `${read.refusal} (${numbers})`;
  }

  /** Rebuild both ribbons at the cached rail; columns are not cached. */
  const column: IAutoMovieSolidJoin.IJoin["column"] = (
    t: number,
  ) => {
    const sampled = readRail(t);
    if (!sampled.success) return sampled;
    const r = sampled.value;
    return r === null
      ? { success: true, value: null }
      : solidJoinRibbons(input.part, host.faces[r.hostFace]!, r);
  };

  /** Read the host rail loop at uniform curve parameters from the seed. */
  const loop: IAutoMovieSolidJoin.IJoin["loop"] = (
    count: number,
  ): [number, number][] | null => {
    const out: [number, number][] = [];
    for (let i: number = 0; i < count; i++) {
      const r: IAutoMovieSolidRail.IRail | null = rail(
        t0 + (period * i) / count,
      );
      if (r === null) return null;
      out.push(r.host);
    }
    return out;
  };

  // Every traced point carries both rails.
  const columns: IAutoMovieSolidJoin.IColumn[] = [];
  for (const [index, p] of curve.points.entries()) {
    const sampled = column(p.t);
    if (!sampled.success)
      return fail("rails", readGeometryFailureReason(sampled), [index], sampled.errors);
    const c = sampled.value;
    if (c === null)
      return fail(
        "rails",
        `no rail at t ${p.t} (host width ${input.width.host(p.t)} mm): ${missing(p.t)}`,
        input.clamp === true
          ? curve.points.flatMap(
              (q: IAutoMovieSolidIntersection.IPoint, k: number): number[] =>
                column(q.t).value === null ? [k] : [],
            )
          : [index],
      );
    const partDomain: IAutoMovieResult<null, IAutoMovieGeometryError, null> =
      solidIntersectionTraceBeyond(input.part, c.rail.s);
    const domain: IAutoMovieResult<null, IAutoMovieGeometryError, null> = !partDomain.success
      ? partDomain
      : solidIntersectionTraceBeyond(
          host.faces[c.rail.hostFace]!,
          c.rail.host[0],
        );
    if (!domain.success)
      return fail(
        "inside the layers",
        `the rails at t ${p.t}: ${readGeometryFailureReason(domain)}`,
        [index],
        domain.errors,
      );
    columns.push(c);
  }

  // The host's rail loop must stay simple in the chart (read where it
  // lies on one face; across faces each piece is clipped into its face).
  const single: boolean = columns.every(
    (c: IAutoMovieSolidJoin.IColumn): boolean =>
      c.rail.hostFace === columns[0]!.rail.hostFace,
  );

  /** List the points a crossing loop encloses, the shorter way round. */
  function between(pair: [number, number]): number[] {
    const n: number = columns.length;
    const span: number = pair[1] - pair[0];
    return span <= n / 2
      ? Array.from(
          { length: span + 1 },
          (_: unknown, k: number): number => pair[0] + k,
        )
      : Array.from(
          { length: n - span + 1 },
          (_: unknown, k: number): number => (pair[1] + k) % n,
        );
  }
  const crossing: [number, number] | null =
    !single && input.clamp !== true
      ? null
      : solidJoinCrossing(
          columns.map(
            (c: IAutoMovieSolidJoin.IColumn): [number, number] => c.rail.host,
          ),
          curve.winding === 0,
          (a: number, b: number): boolean => {
            const n: number = columns.length;
            const face: number = columns[a]!.rail.hostFace;
            return [a + 1, b, b + 1].every(
              (k: number): boolean =>
                columns[k % n]!.rail.hostFace === face,
            );
          },
        );
  if (crossing !== null)
    return fail(
      "simple rail",
      `the host's rail crosses itself between edges ${crossing[0]} and ${crossing[1]}; a width passes the rail's radius of curvature`,
      between(crossing),
    );
  const parts: [number, number] | null =
    input.clamp !== true
      ? null
      : solidJoinCrossing(
          columns.map((c: IAutoMovieSolidJoin.IColumn): [number, number] => [
            c.rail.s,
            c.rail.phi,
          ]),
          false,
        );
  if (parts !== null)
    return fail(
      "simple rail",
      `the part's rail crosses itself between edges ${parts[0]} and ${parts[1]}; a width passes the rail's radius of curvature`,
      between(parts),
    );

  // Preserve the sampled predicate while reporting its already read operands.
  const normalCheck: ReturnType<typeof solidJoinNormalCheck> =
    solidJoinNormalCheck(
      columns,
      column,
      period,
      curve,
      SOLID_JOIN_FOLD_SHARES,
      keep,
      mode,
    );
  if (normalCheck !== null)
    return fail(
      normalCheck.contract,
      normalCheck.detail,
      input.clamp === true
        ? columns.flatMap(
            (c: IAutoMovieSolidJoin.IColumn, k: number): number[] =>
              solidJoinNormalCheck(
                [c],
                column,
                period,
                curve,
                SOLID_JOIN_FOLD_SHARES,
                keep,
                mode,
              ) === null
                ? []
                : [k],
          )
        : [],
      normalCheck.findings,
    );

  /** Read the chord laws; only a sampled part has a varying part chord. */
  const widths: IAutoMovieSolidJoin.IJoin["widths"] = (
    t: number,
  ): ISolidJoinCreateWidthsResult => ({
    host: input.width.host(t),
    part: partWidth.type === "sampled" ? partWidth.width(t) : null,
  });
  return {
    join: {
      curve,
      keep,
      continuity: "G2",
      rail,
      explain,
      column,
      loop,
      widths,
    },
    diagnostics,
  };
}
