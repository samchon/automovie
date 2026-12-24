import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftContract,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";
import type { IAutoMovieSolidRail } from "../../geometry/solid/IAutoMovieSolidRail";
import type { IAutoMovieSolidRailPartWidth } from "../../geometry/solid/IAutoMovieSolidRailPartWidth";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import type { IRealizationFamilyProfile } from "../solid-construction/IRealizationFamilyProfile";
import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import { solidJoinCrossing } from "../solid-construction/solidJoinCrossing";
import { solidJoinNormalCheck } from "../solid-construction/solidJoinNormalCheck";
import type { ISolidRailContactCache } from "../solid-rail/ISolidRailContactCache";
import type { ISolidRailExplainJets } from "../solid-rail/ISolidRailExplainJets";
import { solidRailExplain } from "../solid-rail/solidRailExplain";
import { solidIntersectionTrace } from "../solid-trace/solidIntersectionTrace";
import { solidIntersectionTraceAtlas } from "../solid-trace/solidIntersectionTraceAtlas";
import { solidIntersectionTraceBeyond } from "../solid-trace/solidIntersectionTraceBeyond";
import type { ISolidJoinComposeScope } from "./ISolidJoinComposeScope";
import type { ISolidJoinCreateWidthsResult } from "./ISolidJoinCreateWidthsResult";
import { SOLID_JOIN_CONTINUITY } from "./SOLID_JOIN_CONTINUITY";
import { SOLID_JOIN_FOLD_SHARES } from "./SOLID_JOIN_FOLD_SHARES";
import { solidJoinRibbons } from "./solidJoinRibbons";

const readGeometryFailureReason = AutoMovieGeometryResultOperations.readGeometryFailureReason;

/** Compose one join at the widths given. */
export function solidJoinCompose(
  input: IAutoMovieSolidJoin.IInput,
  keep: IAutoMovieSolidRail.Keep,
  projectLeanAtRail: boolean,
  profiler?: IRealizationProfiler,
  family?: string,
  op: "merge" | "diff" = keep === "outside" ? "merge" : "diff",
  scope?: ISolidJoinComposeScope,
): IAutoMovieSolidJoin.IResult {
  const hostName: string =
    input.host.type === "atlas"
      ? input.host.atlas.name
      : input.host.surface.name;
  const owner: string = family ?? `${input.part.name}.${hostName}`;
  const traced: IAutoMovieSolidIntersection.IResult =
    input.curve !== undefined
      ? { curve: input.curve, diagnostics: [] }
      : profiler === undefined
        ? solidIntersectionTrace(input)
        : ((): IAutoMovieSolidIntersection.IResult => {
            profiler.record.counters.traceCalls += 1;
            profiler.family(owner, op).traceCalls += 1;
            return profiler.measure(
              `${op}.trace`,
              owner,
              op,
              (): IAutoMovieSolidIntersection.IResult =>
                solidIntersectionTrace(input),
            );
          })();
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
    return {
      join: null,
      diagnostics,
      faults,
      ...(errors === undefined ? {} : { errors }),
    };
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
  const partWidth: IAutoMovieSolidJoin.IPartWidth = input.width.part;
  const continuity: IAutoMovieSolidJoin.IContinuity =
    input.continuity ?? SOLID_JOIN_CONTINUITY;
  /** Read the part width at `t`, a sampled width as a chord. */
  function widthAt(t: number): IAutoMovieSolidRailPartWidth {
    return partWidth.type === "sampled"
      ? { type: "chord", chord: partWidth.width(t) }
      : partWidth;
  }

  // The join, columns and clip can ask for the same parameter.
  const ownedScope: ISolidJoinComposeScope | undefined =
    scope === undefined
      ? {
          active: true,
          curvePoints: new Map(),
          columns: new Map(),
          towardSides: new Map(),
          contacts: new Map(),
        }
      : undefined;
  const activeScope: ISolidJoinComposeScope =
    ownedScope !== undefined ? ownedScope : scope!;
  if (activeScope.active) {
    if (
      activeScope.curve !== undefined &&
      (activeScope.part !== input.part ||
        activeScope.host !== input.host ||
        activeScope.curve !== curve ||
        activeScope.keep !== keep ||
        activeScope.toward !== input.toward)
    ) {
      activeScope.curvePoints.clear();
      activeScope.columns.clear();
      activeScope.ribbons?.clear();
      activeScope.towardSides?.clear();
      activeScope.contacts?.clear();
    }
    activeScope.part = input.part;
    activeScope.host = input.host;
    activeScope.curve = curve;
    activeScope.keep = keep;
    activeScope.toward = input.toward;
  }
  const explanations: Map<number, IAutoMovieSolidRail.IExplanation | null> =
    new Map();

  /** Clone one solved rail's mutable tuple fields before returning it publicly. */
  function cloneRail(
    value: IAutoMovieSolidRail.IRail,
  ): IAutoMovieSolidRail.IRail {
    return {
      ...value,
      partAcross: [value.partAcross[0], value.partAcross[1]],
      partPoint: [value.partPoint[0], value.partPoint[1], value.partPoint[2]],
      host: [value.host[0], value.host[1]],
      across: [value.across[0], value.across[1]],
      hostPoint: [value.hostPoint[0], value.hostPoint[1], value.hostPoint[2]],
    };
  }

  /** Clone one column result so caller mutations cannot corrupt cached columns. */
  function cloneColumnResult(
    entry: ReturnType<IAutoMovieSolidJoin.IJoin["column"]>,
  ): ReturnType<IAutoMovieSolidJoin.IJoin["column"]> {
    const warnings =
      entry.warnings === undefined ? undefined : [...entry.warnings];
    if (!entry.success || entry.value === null)
      return warnings === undefined ? { ...entry } : { ...entry, warnings };
    const c: IAutoMovieSolidJoin.IColumn = entry.value;
    const cloned: IAutoMovieSolidJoin.IColumn = {
      rail: cloneRail(c.rail),
      start: {
        point: [c.start.point[0], c.start.point[1], c.start.point[2]],
        first: [c.start.first[0], c.start.first[1], c.start.first[2]],
        second: [c.start.second[0], c.start.second[1], c.start.second[2]],
      },
      end: {
        point: [c.end.point[0], c.end.point[1], c.end.point[2]],
        first: [c.end.first[0], c.end.first[1], c.end.first[2]],
        second: [c.end.second[0], c.end.second[1], c.end.second[2]],
      },
      outward: [c.outward[0], c.outward[1], c.outward[2]],
    };
    return warnings === undefined
      ? { success: true, value: cloned }
      : { success: true, value: cloned, warnings };
  }

  /** Read `curve.at(t)`, sharing transient lookups only while construction is active. */
  function curveAt(t: number): IAutoMovieSolidIntersection.IPoint | null {
    if (activeScope.active) {
      const known: IAutoMovieSolidIntersection.IPoint | null | undefined =
        activeScope.curvePoints.get(t);
      if (known !== undefined) return known;
      const point: IAutoMovieSolidIntersection.IPoint | null = curve.at(t);
      activeScope.curvePoints.set(t, point);
      return point;
    }
    return curve.at(t);
  }

  function solve(
    t: number,
    outJets?: ISolidRailExplainJets,
  ): IAutoMovieSolidRail.IExplanation | null {
    const known = explanations.get(t);
    if (known !== undefined) {
      if (profiler !== undefined) {
        profiler.record.counters.railExplainCacheHits += 1;
        profiler.family(owner, op).railExplainCacheHits += 1;
      }
      return known;
    }
    const p: IAutoMovieSolidIntersection.IPoint | null = curveAt(t);
    if (p === null) {
      explanations.set(t, null);
      return null;
    }
    let sides: ReturnType<NonNullable<IAutoMovieSolidJoin.IInput["toward"]>> | undefined;
    if (input.toward !== undefined) {
      if (activeScope.active && activeScope.towardSides !== undefined) {
        const cachedSides:
          | ReturnType<NonNullable<IAutoMovieSolidJoin.IInput["toward"]>>
          | undefined = activeScope.towardSides.get(t);
        if (cachedSides !== undefined) {
          sides = cachedSides;
        } else {
          sides = input.toward(p);
          activeScope.towardSides.set(t, sides);
        }
      } else {
        sides = input.toward(p);
      }
    }
    const contactSlot: { value: ISolidRailContactCache | undefined } | undefined =
      activeScope.active && activeScope.contacts !== undefined
        ? { value: activeScope.contacts.get(t) }
        : undefined;
    let result: IAutoMovieSolidRail.IExplanation;
    if (sides !== undefined && !sides.success) {
      result = {
        rail: null,
        refusal: readGeometryFailureReason(sides),
        quantities: {},
        errors: [...sides.errors],
      };
    } else if (sides?.value === null) {
      result =
        { rail: null, refusal: "the loop has no kept direction", quantities: {} };
    } else if (profiler === undefined) {
      result = solidRailExplain(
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
        outJets,
        contactSlot,
      );
      if (
        contactSlot !== undefined &&
        contactSlot.value !== undefined &&
        activeScope.contacts !== undefined
      )
        activeScope.contacts.set(t, contactSlot.value);
    } else {
      const inNormal: boolean = profiler.inNormalCheck;
      profiler.record.counters.railExplainCalls += 1;
      const entry: IRealizationFamilyProfile = profiler.family(owner, op);
      entry.railExplainCalls += 1;
      if (inNormal) {
        profiler.record.counters.normalCheckRailCalls += 1;
        entry.normalCheckRailCalls += 1;
      }
      const toward: IAutoMovieSolidRail.IToward | undefined = sides?.value;
      result = profiler.measure(
        inNormal ? `${op}.normals.rail` : `${op}.rail`,
        owner,
        op,
        (): IAutoMovieSolidRail.IExplanation =>
          solidRailExplain(
            input.part,
            host,
            p,
            keep,
            widthAt(t),
            input.width.host(t),
            mode,
            toward,
            input.width.lean?.(t),
            projectLeanAtRail,
            outJets,
            contactSlot,
          ),
      );
      if (
        contactSlot !== undefined &&
        contactSlot.value !== undefined &&
        activeScope.contacts !== undefined
      )
        activeScope.contacts.set(t, contactSlot.value);
    }
    const warnings = sides?.warnings;
    if (warnings !== undefined && warnings.length !== 0)
      result.warnings = [...warnings, ...(result.warnings ?? [])];
    explanations.set(t, result);
    return result;
  }
  const explain: IAutoMovieSolidJoin.IJoin["explain"] = (t: number) => {
    const result = solve(t);
    if (result === null) return null;
    const rail = result.rail;
    return {
      ...result,
      ...(result.errors === undefined ? {} : { errors: [...result.errors] }),
      ...(result.warnings === undefined
        ? {}
        : { warnings: [...result.warnings] }),
      quantities: { ...result.quantities },
      rail: rail === null
        ? null
        : {
            ...rail,
            partAcross: [...rail.partAcross],
            partPoint: [...rail.partPoint],
            host: [...rail.host],
            across: [...rail.across],
            hostPoint: [...rail.hostPoint],
          },
    };
  };
  /** Read the rail result, optionally capturing freshly evaluated rail jets. */
  function readRail(
    t: number,
    outJets?: ISolidRailExplainJets,
  ): ReturnType<IAutoMovieSolidJoin.IJoin["rail"]> {
    const solved = solve(t, outJets);
    const warnings = solved?.warnings === undefined
      ? {}
      : { warnings: [...solved.warnings] };
    return solved?.errors === undefined
      ? { success: true, value: solved?.rail ?? null, ...warnings }
      : { success: false, value: null, errors: solved.errors, ...warnings };
  }
  const rail: IAutoMovieSolidJoin.IJoin["rail"] = (t: number) => {
    const res: ReturnType<IAutoMovieSolidJoin.IJoin["rail"]> = readRail(t);
    if (!res.success || res.value === null) return res;
    return res.warnings === undefined
      ? { success: true, value: cloneRail(res.value) }
      : { success: true, value: cloneRail(res.value), warnings: res.warnings };
  };

  /**
   * Explain why the column at t is missing.
   *
   * Names the rail's failed premise and quantities, or the ribbons when the
   * rail solved.
   */
  function missing(t: number): string {
    const read: IAutoMovieSolidRail.IExplanation | null = solve(t);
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

  /**
   * Admission and normal checks only read the column. Keep its tuples here
   * and copy them once when a caller requests a public column.
   */
  const column: IAutoMovieSolidJoin.IJoin["column"] = (
    t: number,
  ) => {
    if (activeScope.active) {
      const cached: ReturnType<IAutoMovieSolidJoin.IJoin["column"]> | undefined =
        activeScope.columns.get(t);
      if (cached !== undefined) return cached;
    }
    const jets: ISolidRailExplainJets = { part: null, host: null };
    const sampled = readRail(t, jets);
    if (!sampled.success) {
      if (activeScope.active) activeScope.columns.set(t, sampled);
      return sampled;
    }
    const r = sampled.value;
    if (r === null) {
      const empty: ReturnType<IAutoMovieSolidJoin.IJoin["column"]> = {
        ...sampled,
        value: null,
      };
      if (activeScope.active) activeScope.columns.set(t, empty);
      return empty;
    }
    // A clamp can leave a column unchanged. Only captured, private jets
    // from the rail solver can establish identity across attempts.
    const reuse = activeScope.active ? activeScope.ribbons : undefined;
    const prior = reuse?.get(t);
    const face = host.faces[r.hostFace]!;
    if (
      prior !== undefined &&
      prior.part === jets.part &&
      prior.host === jets.host &&
      prior.orientation === face.orientation &&
      Object.is(prior.column.rail.across[0], r.across[0]) &&
      Object.is(prior.column.rail.across[1], r.across[1]) &&
      Object.is(prior.column.rail.partAcross[0], r.partAcross[0]) &&
      Object.is(prior.column.rail.partAcross[1], r.partAcross[1])
    ) {
      const reused = { ...sampled, value: { ...prior.column, rail: r } };
      activeScope.columns.set(t, reused);
      return reused;
    }
    const ribbons =
      profiler === undefined
        ? solidJoinRibbons(input.part, host.faces[r.hostFace]!, r, jets, continuity)
        : ((): ReturnType<typeof solidJoinRibbons> => {
            const inNormal: boolean = profiler.inNormalCheck;
            profiler.record.counters.ribbonCalls += 1;
            const entry: IRealizationFamilyProfile = profiler.family(owner, op);
            entry.ribbonCalls += 1;
            if (inNormal) {
              profiler.record.counters.normalCheckRibbonCalls += 1;
              entry.normalCheckRibbonCalls += 1;
            }
            return profiler.measure(
              inNormal ? `${op}.normals.ribbons` : `${op}.ribbons`,
              owner,
              op,
              (): ReturnType<typeof solidJoinRibbons> =>
                solidJoinRibbons(input.part, host.faces[r.hostFace]!, r, jets, continuity),
            );
          })();
    if (
      reuse !== undefined &&
      ribbons.success &&
      jets.part !== null &&
      jets.host !== null
    )
      reuse.set(t, {
        part: jets.part,
        host: jets.host,
        orientation: face.orientation,
        column: ribbons.value,
      });
    const out: ReturnType<IAutoMovieSolidJoin.IJoin["column"]> =
      sampled.warnings === undefined
        ? ribbons
        : {
            ...ribbons,
            warnings: [...sampled.warnings, ...(ribbons.warnings ?? [])],
          };
    if (activeScope.active) activeScope.columns.set(t, out);
    return out;
  };

  /** Read the host rail loop at uniform curve parameters from the seed. */
  const loop: IAutoMovieSolidJoin.IJoin["loop"] = (count: number) => {
    const out: [number, number][] = [];
    const warnings: IAutoMovieGeometryError[] = [];
    for (let i: number = 0; i < count; i++) {
      const sampled = rail(t0 + (period * i) / count);
      if (sampled.warnings !== undefined) warnings.push(...sampled.warnings);
      if (!sampled.success || sampled.value === null)
        return warnings.length === 0
          ? { ...sampled, value: null }
          : { ...sampled, value: null, warnings };
      out.push(sampled.value.host);
    }
    return warnings.length === 0
      ? { success: true, value: out }
      : { success: true, value: out, warnings };
  };

  try {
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
        input.clamp !== undefined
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
    !single && input.clamp === undefined
      ? null
      : profiler === undefined
        ? solidJoinCrossing(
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
          )
        : profiler.measure(
            `${op}.crossing`,
            owner,
            op,
            (): [number, number] | null =>
              solidJoinCrossing(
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
              ),
          );
    if (crossing !== null)
    return fail(
      "simple rail",
      `the host's rail crosses itself between edges ${crossing[0]} and ${crossing[1]}; a width passes the rail's radius of curvature`,
      between(crossing),
    );
    const parts: [number, number] | null =
    input.clamp === undefined
      ? null
      : profiler === undefined
        ? solidJoinCrossing(
            columns.map((c: IAutoMovieSolidJoin.IColumn): [number, number] => [
              c.rail.s,
              c.rail.phi,
            ]),
            false,
          )
        : profiler.measure(
            `${op}.crossing`,
            owner,
            op,
            (): [number, number] | null =>
              solidJoinCrossing(
                columns.map(
                  (c: IAutoMovieSolidJoin.IColumn): [number, number] => [
                    c.rail.s,
                    c.rail.phi,
                  ],
                ),
                false,
              ),
          );
    if (parts !== null)
    return fail(
      "simple rail",
      `the part's rail crosses itself between edges ${parts[0]} and ${parts[1]}; a width passes the rail's radius of curvature`,
      between(parts),
    );

  // Preserve the sampled predicate while reporting its already read operands.
  /** Run one normal check under the profiler's `normals` scope when active. */
    function checkNormals(
    subset: readonly IAutoMovieSolidJoin.IColumn[],
  ): ReturnType<typeof solidJoinNormalCheck> {
      if (profiler === undefined)
      return solidJoinNormalCheck(
        subset,
        column,
        period,
        curve,
        SOLID_JOIN_FOLD_SHARES,
        keep,
        mode,
      );
      profiler.record.counters.normalCheckCalls += 1;
      const previousNormal: boolean = profiler.inNormalCheck;
      profiler.inNormalCheck = true;
      try {
        return profiler.measure(
          `${op}.normals`,
          owner,
          op,
          (): ReturnType<typeof solidJoinNormalCheck> =>
            solidJoinNormalCheck(
              subset,
              column,
              period,
              curve,
              SOLID_JOIN_FOLD_SHARES,
              keep,
              mode,
            ),
        );
      } finally {
        profiler.inNormalCheck = previousNormal;
      }
    }
    const normalCheck: ReturnType<typeof solidJoinNormalCheck> =
    checkNormals(columns);
    if (normalCheck !== null) {
      const faults: number[] = [];
      if (input.clamp !== undefined) {
        const startIndex: number =
        normalCheck.index === undefined ? 0 : normalCheck.index + 1;
        if (normalCheck.index !== undefined) faults.push(normalCheck.index);
        for (let k: number = startIndex; k < columns.length; k++)
        if (checkNormals([columns[k]!]) !== null) faults.push(k);
      }
      return fail(
        normalCheck.contract,
        normalCheck.detail,
        faults,
        normalCheck.findings,
      );
    }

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
        continuity,
        rail,
        explain,
        column: (t: number) => cloneColumnResult(column(t)),
        loop,
        widths,
      },
      diagnostics,
    };
  } finally {
    if (ownedScope !== undefined) {
      ownedScope.active = false;
      ownedScope.part = undefined;
      ownedScope.host = undefined;
      ownedScope.curve = undefined;
      ownedScope.keep = undefined;
      ownedScope.toward = undefined;
      ownedScope.curvePoints.clear();
      ownedScope.columns.clear();
      ownedScope.towardSides?.clear();
      ownedScope.contacts?.clear();
    }
  }
}
