import {
  type AutoMovieBernsteinGrid64,
  type AutoMovieBernsteinPolynomial64,
  type AutoMovieCubicBezierControls3,
  type AutoMovieVector3Tuple,
  type IAutoMovieAdmitContourEvents64,
  type IAutoMovieAnalyticOvalCurve64,
  type IAutoMovieBernsteinCurvePiece64,
  type IAutoMovieBicubicAtlas64,
  type IAutoMovieBicubicAtlasPlan64,
  type IAutoMovieBicubicAtlasRegistry64,
  type IAutoMovieBicubicAtlasTessellation64,
  type IAutoMovieBicubicAtlasVertex64,
  type IAutoMovieBinary64Dyadic,
  type IAutoMovieCanonicalBoundary64,
  type IAutoMovieCanonicalBoundaryPhase64,
  type IAutoMovieContourLoft64,
  type IAutoMovieContourLoftCurves64,
  type IAutoMovieContourLoftEmission64,
  type IAutoMovieContourLoftSink64,
  type IAutoMovieContourLoftWork64,
  type IAutoMovieCubicBezierCurve64,
  type IAutoMovieCurveBoundary64,
  type IAutoMovieCurveLengthMeasurement64,
  type IAutoMovieCurveLengthQuadrature64,
  type IAutoMovieCurvePrimitive64,
  type IAutoMovieEvaluateBernstein64,
  type IAutoMovieEvaluateCurve64,
  type IAutoMovieEvaluateHermiteGregory64,
  type IAutoMovieEvaluateImplicitProjection64,
  type IAutoMovieGenerateSupportCurve64,
  type IAutoMovieLocalHermiteField64,
  type IAutoMovieLocalHermiteStream64,
  type IAutoMovieMeasureContourFace64,
  type IAutoMovieMeasureCurveLength64,
  type IAutoMovieMesh,
  type IAutoMovieObservation,
  type IAutoMoviePlanContourSlabs64Group,
  type IAutoMoviePlanContourSlabs64Props,
  type IAutoMoviePlanContourSlabs64Ring,
  type IAutoMoviePlanContourSlabs64Slab,
  type IAutoMoviePlanContourWalks64Plans,
  type IAutoMoviePlanContourWalks64Ring,
  type IAutoMoviePlanLocalHermite64,
  type IAutoMoviePlanLocalHermite64Leaf,
  type IAutoMoviePlanLocalHermite64Plan,
  type IAutoMoviePrepareBicubicAtlasBoundary64,
  type IAutoMoviePrepareBicubicAtlasBoundary64Binding,
  type IAutoMoviePrepareContourBoundaries64,
  type IAutoMoviePrepareContourBoundaries64Group,
  type IAutoMoviePrepareContourBoundaries64Ring,
  type IAutoMoviePrepareContourDocument64Document,
  type IAutoMoviePrepareContourDocument64Observation,
  type IAutoMoviePrepareContourDocument64Slice,
  type IAutoMoviePreparedContourEvent64,
  type IAutoMovieRefineContourInteractions64,
  type IAutoMovieRefineContourInteractions64Ring,
  type IAutoMovieSampleContourRing64,
  type IAutoMovieSplitContourLeaf64,
  type IAutoMovieTessellateContourPath64,
  type IAutoMovieTessellateParametricAtlas64,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { binary64SumProductsSign } from "../internal/binary64/binary64SumProductsSign";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineBernsteinAlgebra64 } from "./AutoMovieEngineBernsteinAlgebra64";
import { AutoMovieEngineBernsteinGrid64 } from "./AutoMovieEngineBernsteinGrid64";
import { AutoMovieEngineBernsteinSubdivision64 } from "./AutoMovieEngineBernsteinSubdivision64";
import { AutoMovieEngineCanonicalBoundary64 } from "./AutoMovieEngineCanonicalBoundary64";
import { AutoMovieEngineContourLoftCurves64 } from "./AutoMovieEngineContourLoftCurves64";
import { AutoMovieEngineContourSlit64 } from "./AutoMovieEngineContourSlit64";
import { AutoMovieEngineCurveBicubicAtlasEmit64 } from "./AutoMovieEngineCurveBicubicAtlasEmit64";
import { AutoMovieEngineCurveLengthQuadrature64 } from "./AutoMovieEngineCurveLengthQuadrature64";
import { AutoMovieEngineCurveMath64 } from "./AutoMovieEngineCurveMath64";
import { AutoMovieEngineLocalHermiteField64 } from "./AutoMovieEngineLocalHermiteField64";
import { AutoMovieEngineSolidVector } from "./AutoMovieEngineSolidVector";
import { addLineStation } from "./curve/internal/addLineStation";
import { boundBicubicSecondDerivatives64 } from "./curve/internal/boundBicubicSecondDerivatives64";

const add: typeof AutoMovieEngineCurveMath64.add = AutoMovieEngineCurveMath64.add,
  sub: typeof AutoMovieEngineCurveMath64.sub = AutoMovieEngineCurveMath64.sub,
  mul: typeof AutoMovieEngineCurveMath64.scale = AutoMovieEngineCurveMath64.scale;

/** Public operations for Auto Movie Engine Curve. */
export namespace AutoMovieEngineCurve {
  /**
   * Admit saved event addresses and quarantine defective incident declarations.
   * A missing saved bracket cannot be located and refuses globally. Within a
   * known bracket, invalid terminals, coordinates, incidence or names remain
   * local reasons; no replacement terminal, contour association or critical
   * coordinate is inferred. Duplicate names quarantine every participant rather
   * than selecting one owner.
   */
  export function admitContourEvents64(
    input: IAutoMovieContourLoft64,
  ): IAutoMovieAdmitContourEvents64.IResult {
    const sections: Map<number, IAutoMovieContourLoft64.ISection> = new Map(
      input.sections.map(
        (
          section: IAutoMovieContourLoft64.ISection,
        ): [number, IAutoMovieContourLoft64.ISection] => [
          section.coordinateMm,
          section,
        ],
      ),
    );
    const names: Map<string, number> = new Map();
    for (const event of input.events)
      names.set(event.name, (names.get(event.name) ?? 0) + 1);
    const unsupported: (string | undefined)[] = [];
    const events: IAutoMovieContourLoft64.IEvent[] = Array.from(
      input.events,
      (event: IAutoMovieContourLoft64.IEvent): IAutoMovieContourLoft64.IEvent => {
        const before: IAutoMovieContourLoft64.ISection | undefined = sections.get(
            event?.beforeMm,
          ),
          after: IAutoMovieContourLoft64.ISection | undefined = sections.get(
            event?.afterMm,
          );
        if (!before || !after || event.beforeMm >= event.afterMm)
          throw new Error("Event brackets must address ordered saved sections");
        const reasons: string[] = [];
        if (!event.name.trim() || names.get(event.name)! > 1)
          reasons.push("Event name is empty or has conflicting owners");
        if (
          event.beforeMm >= event.coordinateMm ||
          event.coordinateMm >= event.afterMm
        )
          reasons.push("Event coordinate does not lie inside its saved bracket");
        if (!["minimum", "maximum", "saddle"].includes(event.kind))
          reasons.push("Event kind and regularity must be declared");
        const terminal: IAutoMovieContourLoft64.IEvent["terminal"] =
          event.terminal;
        const finite: boolean = terminal !== null && terminal.length === 3;
        if (
          (terminal !== null && !finite) ||
          (event.kind !== "saddle" && !finite)
        )
          reasons.push("An extremum requires a dense generating terminal");
        const incidence: number[][] = [event.before, event.after].map(
          (raw: readonly number[], side: number): number[] => {
            const retained: Set<number> = new Set();
            for (let slot: number = 0; slot < raw.length; slot++) {
              const id: number = raw[slot];
              if (id < 0 || id >= (side === 0 ? before : after).loops.length)
                reasons.push(
                  `Event side ${side} has an invalid local loop at slot ${slot}`,
                );
              else if (retained.has(id))
                reasons.push(`Event side ${side} repeats local loop ${id}`);
              else retained.add(id);
            }
            return [...retained];
          },
        );
        if (!incidence[0].length && !incidence[1].length)
          reasons.push("Event has no usable incident contours");
        unsupported.push(
          reasons.length
            ? `Critical event unresolved: ${reasons.join("; ")}`
            : undefined,
        );
        return {
          ...event,
          name: event.name,
          before: incidence[0],
          after: incidence[1],
          terminal:
            finite && terminal !== null
              ? [terminal[0], terminal[1], terminal[2]]
              : null,
        };
      },
    );
    return { events, unsupported };
  }

  /**
   * Admit explicit adjacent intervals while retaining independent usable
   * groups.
   */
  export function admitContourIntervals64(
    props: IAutoMoviePlanContourSlabs64Props,
  ): Map<number, IAutoMovieContourLoft64.IInterval> | undefined {
    if (props.intervals === undefined) return undefined;
    type Interval = IAutoMovieContourLoft64.IInterval;
    type Item = Interval["groups"][number];
    const result: Map<number, Interval> = new Map();
    const duplicated: Set<number> = new Set();
    function unprocessed(k: number, reason: string): Interval {
      return {
        beforeMm: props.slices[k - 1].y,
        afterMm: props.slices[k].y,
        groups: [
          {
            before: props.rings[k - 1].map((_: Ring, i: number): number => i),
            after: props.rings[k].map((_: Ring, i: number): number => i),
            supported: false,
            reason,
          },
        ],
      };
    }
    for (const interval of props.intervals) {
      const k: number = props.slices.findIndex(
        (section: Slice): boolean => section.y === interval.afterMm,
      );
      if (k < 1 || props.slices[k - 1].y !== interval.beforeMm)
        throw new Error(
          "Explicit contour interval addresses must select an adjacent saved pair",
        );
      if (result.has(k)) {
        duplicated.add(k);
        result.set(
          k,
          unprocessed(k, "Explicit contour interval is declared more than once"),
        );
        continue;
      }
      const groups: IAdmitContourIntervals64Group[] = [];
      const reasons: Set<string>[] = [];
      const owners: [Map<number, Set<number>>, Map<number, Set<number>>] = [
        new Map(),
        new Map(),
      ];
      for (let ordinal: number = 0; ordinal < interval.groups.length; ordinal++) {
        const group: Item | undefined = interval.groups[ordinal];
        const why: Set<string> = new Set();
        reasons.push(why);
        const ids: [number[], number[]] = [[], []];
        const seen: [Set<number>, Set<number>] = [new Set(), new Set()];
        if (!group || (group.supported === false && !group.reason?.trim()))
          why.add(
            `Explicit contour group ${ordinal} needs a support declaration and reason`,
          );
        for (const side of [0, 1] as const) {
          const raw: readonly number[] | undefined =
            side === 0 ? group?.before : group?.after;
          if (raw === undefined) {
            why.add(
              `Explicit contour group ${ordinal} has no usable side ${side} incidence`,
            );
            continue;
          }
          for (let slot: number = 0; slot < raw.length; slot++) {
            const id: number = raw[slot];
            if (id < 0 || id >= props.rings[k - 1 + side].length) {
              why.add(
                `Explicit contour group ${ordinal} has an invalid local loop at side ${side} slot ${slot}`,
              );
              continue;
            }
            if (seen[side].has(id))
              why.add(
                `Explicit contour group ${ordinal} repeats local loop ${side}:${id}`,
              );
            else {
              seen[side].add(id);
              ids[side].push(id);
            }
            const uses: Set<number> = owners[side].get(id) ?? new Set();
            uses.add(ordinal);
            owners[side].set(id, uses);
          }
        }
        if (group?.supported && ids[0].length + ids[1].length === 0)
          why.add(`Explicit contour group ${ordinal} has no usable incidence`);
        groups.push({
          before: ids[0],
          after: ids[1],
          supported: group?.supported === true,
          reason: group?.reason ?? null,
        });
      }
      for (const side of [0, 1] as const)
        for (const [id, uses] of owners[side])
          if (uses.size > 1)
            for (const ordinal of uses)
              reasons[ordinal].add(
                `Explicit contour local loop ${side}:${id} belongs to conflicting groups`,
              );
      for (let ordinal: number = 0; ordinal < groups.length; ordinal++)
        if (reasons[ordinal].size) {
          groups[ordinal].supported = false;
          groups[ordinal].reason = [...reasons[ordinal]].join("; ");
        }
      const missing: [number[], number[]] = [[], []];
      for (const side of [0, 1] as const)
        for (let id: number = 0; id < props.rings[k - 1 + side].length; id++)
          if (!owners[side].has(id)) missing[side].push(id);
      if (missing[0].length || missing[1].length)
        groups.push({
          before: missing[0],
          after: missing[1],
          supported: false,
          reason:
            "Explicit contour incidence omits saved loops; no continuation is inferred",
        });
      result.set(k, {
        beforeMm: interval.beforeMm,
        afterMm: interval.afterMm,
        groups,
      });
    }
    for (let k: number = 1; k < props.slices.length; k++)
      if (!result.has(k))
        result.set(
          k,
          unprocessed(
            k,
            "Explicit contour interval is missing; no continuation is inferred",
          ),
        );
    for (const k of duplicated)
      result.set(
        k,
        unprocessed(k, "Explicit contour interval is declared more than once"),
      );
    for (const event of props.declaredEvents) {
      const k: number = props.slices.findIndex(
        (section: Slice): boolean => section.y === event.afterMm,
      );
      if (k < 1 || props.slices[k - 1].y !== event.beforeMm)
        throw new Error(
          "Explicit contour events require adjacent saved brackets",
        );
    }
    return result;
  }

  /**
   * Admit a complete millimetre curve and its declared phase chart.
   *
   * Polynomial and rational Bernstein pieces have whole degrees and dense
   * finite coefficient arrays. Rational weights are positive and finite. An
   * optional control cache must agree with the finite represented
   * numerator-to-denominator quotients. Piece phase widths increase the
   * cumulative phase at each step. An analytic oval uses orthonormal axes and
   * positive radii over one turn.
   *
   * @param curve The caller's generating coefficients and phase units.
   * @throws Error when the representation fails admission.
   */
  export function assertCurve64(curve: IAutoMovieCurvePrimitive64): void {
    if (!curve.name.trim())
      throw new Error("Explicit curve identity, topology and units required");
    if (curve.type === "analyticOval") {
      if (curve.radiusU <= 0 || curve.radiusV <= 0)
        throw new Error("Invalid analytic oval");
      if (
        Math.abs(AutoMovieEngineSolidVector.dot(curve.u, curve.u) - 1) >
          64 * Number.EPSILON ||
        Math.abs(AutoMovieEngineSolidVector.dot(curve.v, curve.v) - 1) >
          64 * Number.EPSILON ||
        Math.abs(AutoMovieEngineSolidVector.dot(curve.u, curve.v)) >
          64 * Number.EPSILON
      )
        throw new Error("Orthonormal oval axes required");
      return;
    }
    const pieces: readonly (
      | AutoMovieCubicBezierControls3
      | IAutoMovieBernsteinCurvePiece64
    )[] = curve.type === "cubicBezier" ? curve.spans : curve.pieces;
    assertCurve64Count(pieces);
    assertCurve64Count(curve.phaseIntervals, pieces.length);
    let cumulative: number = 0;
    for (const width of curve.phaseIntervals) {
      const next: number = cumulative + width;
      // A width too small to advance the running sum leaves an unresolved
      // phase boundary.
      if (width <= 0 || next <= cumulative)
        throw new Error("Unresolved parameter partition");
      cumulative = next;
    }
    if (curve.type === "cubicBezier") return;
    for (const piece of curve.pieces) {
      if (piece.degree < 0) throw new Error("Invalid actual Bernstein degree");
      const coefficients: readonly Readonly<AutoMovieVector3Tuple>[] =
        piece.primitive === "polynomialBezier"
          ? piece.controls
          : piece.homogeneousNumerator;
      assertCurve64Count(coefficients, piece.degree + 1);
      if (
        piece.parameterDomain !== undefined &&
        (piece.parameterDomain[0] !== 0 || piece.parameterDomain[1] !== 1)
      )
        throw new Error("Only normalized local domain supported");
      if (
        piece.qInterval !== undefined &&
        piece.qInterval[1] <= piece.qInterval[0]
      )
        throw new Error("Invalid path interval");
      if (piece.primitive === "polynomialBezier") continue;
      assertCurve64Count(piece.weights, piece.degree + 1);
      for (const w of piece.weights)
        if (w <= 0) throw new Error("Positive denominator coefficients required");
      if (piece.controls !== undefined) {
        assertCurve64Count(piece.controls, coefficients.length);
        for (let i: number = 0; i < coefficients.length; i++)
          for (let k: number = 0; k < 3; k++) {
            const quotient: number = coefficients[i]![k]! / piece.weights[i]!;
            // The cached affine control must be the represented quotient; an
            // overflowed or underflowed quotient cannot confirm it.
            if (
              Math.abs(quotient) === Infinity ||
              (coefficients[i]![k] !== 0 && quotient === 0)
            )
              throw new Error("Unresolved rational cache quotient");
            const alias: number = piece.controls[i]![k]!;
            if (
              Math.abs(quotient - alias) >
              32 *
                Number.EPSILON *
                Math.max(Math.abs(quotient), Math.abs(alias), Number.MIN_VALUE)
            )
              throw new Error("Contradictory derived cache");
          }
      }
      if (piece.primitive === "rationalXZPolynomialYBezier")
        assertCurve64Count(piece.polynomialYControls);
    }
  }

  /**
   * Check a named cubic boundary and its longitudinal derivative field.
   *
   * The closed section's name equals the boundary ID, and its phase widths sum
   * exactly to one turn. Positions use millimetres, and fullJ holds one
   * four-control derivative span per section span in millimetres per
   * longitudinal millimetre. Axis and derivative vectors must contain three
   * finite components.
   */
  export function assertCurveBoundary64(
    boundary: IAutoMovieCurveBoundary64,
  ): void {
    if (!boundary.id.trim())
      throw new Error("A named canonical cubic boundary is required");
    assertCurve64(boundary.section);
    if (
      boundary.section.name !== boundary.id ||
      !boundary.section.closed ||
      boundary.section.phaseUnit !== "turn" ||
      boundary.section.phaseIntervals.reduce(
        (s: number, w: number): number => s + w,
        0,
      ) !== 1
    )
      throw new Error("Invalid full physical boundary units or identity");
    if (boundary.fullJ.length !== boundary.section.spans.length)
      throw new Error("Complete physical derivative spans required");
  }

  /**
   * Plan bicubic atlas leaves within a shared cell budget.
   *
   * The estimate uses millimetre coefficients on a unit parameter cell.
   * Unrepresentable estimates omit the affected cell with a diagnostic. The
   * default budget policy omits unresolved cells. An explicit coarse policy can
   * retain finite leaves that exceed tolerance.
   *
   * @param input Canonical atlas and finite positive tolerance. Cell and chunk
   *   limits are safe integers with minima of one and three, respectively. The
   *   first vertex index is a nonnegative safe integer and defaults to zero.
   *   Patch and authority coefficient IDs are safe in-range registry indices.
   *   Supply Boolean retention flags when requesting optional output buffers.
   * @param SIDES Control slots for each oriented patch side.
   * @param CORNERS Unit chart coordinates and control slot for each corner.
   * @returns Prepared boundary data and retained plans with diagnostics.
   * @throws Error for malformed global policy, registry addresses or boundary
   *   declarations. A nonfinite arithmetic estimate leaves an empty local plan
   *   with its diagnostic.
   */
  export function bicubicAtlasPlan64(
    input: IAutoMovieBicubicAtlasTessellation64.IInput,
    SIDES: readonly (readonly number[])[],
    CORNERS: readonly (readonly [number, number, number])[],
  ): IAutoMovieBicubicAtlasPlan64.IResult {
    const vertexOffset: number = input.vertexOffset ?? 0;
    if (
      !input.topologyDomain.trim() ||
      input.toleranceMm <= 0 ||
      input.maxCells < 1 ||
      input.maxVerticesPerChunk < 3 ||
      vertexOffset < 0
    )
      throw new Error(
        "A physical domain, positive tolerance and atlas budgets are required",
      );
    const names: Set<string> = new Set();
    for (const patch of input.patches) {
      if (
        !patch.id.trim() ||
        names.has(patch.id) ||
        patch.controlIds.length !== 16
      )
        throw new Error(
          "Unique named bicubic patches with sixteen control IDs required",
        );
      names.add(patch.id);
      for (let i: number = 0; i < 16; i++) {
        const id: number = patch.controlIds[i]!;
        if (id < 0 || id >= input.controlsMm.length)
          throw new Error("A patch control ID must index the declared registry");
      }
    }
    const boundary: IAutoMoviePrepareBicubicAtlasBoundary64.IResult =
      prepareBicubicAtlasBoundary64(input, SIDES);
    const {
      authorities,
      bindings,
      root,
      canonicalPoint,
      positions: canonicalPositions,
      conflicts,
    }: typeof boundary = boundary;
    const fanVertices: Map<
      string,
      Map<string, IAutoMovieBicubicAtlas64.IVertex>
    > = new Map();
    let allocated: number = Math.min(input.maxCells, input.patches.length);
    const plans: IAutoMovieBicubicAtlas64.IPlan[] = input.patches.map(
      (patch: IAutoMovieBicubicAtlas64.IPatch, p: number): IAutoMovieBicubicAtlas64.IPlan => {
        const grid: AutoMovieBernsteinGrid64 = Array.from(
          { length: 4 },
          (_: unknown, r: number): AutoMovieBernsteinPolynomial64 =>
            Array.from(
              { length: 4 },
              (_unused: unknown, c: number): AutoMovieVector3Tuple => {
                const id: number = patch.controlIds[r * 4 + c]!,
                  constructed: AutoMovieVector3Tuple | undefined =
                    canonicalPositions.get(root(`control:${id}`));
                return constructed === undefined
                  ? AutoMovieEngineCurveMath64.clone(input.controlsMm[id]!)
                  : AutoMovieEngineCurveMath64.clone(constructed);
              },
            ),
        );
        if (
          patch.controlIds.some((id: number): boolean =>
            conflicts.has(root(`control:${id}`)),
          )
        )
          return {
            grid,
            cells: [],
            diagnostics: [
              "canonical-coefficient-conflict: declared endpoint or handle authorities disagree or overflowed",
            ],
          };
        for (let side: number = 0; side < 4; side++) {
          const binding: IAutoMovieBicubicAtlas64.Binding | undefined = bindings.get(
            `${patch.id}:${side}`,
          );
          if (!binding) continue;
          const net: AutoMovieBernsteinPolynomial64 = AutoMovieEngineBernsteinSubdivision64.restrict(
            authorities
              .get(binding.authority)!
              .map(
                (id: number): AutoMovieVector3Tuple =>
                  AutoMovieEngineCurveMath64.clone(input.controlsMm[id]!),
              ),
            Math.min(binding.start, binding.end),
            Math.max(binding.start, binding.end),
          );
          if (binding.start > binding.end) net.reverse();
          net[0] = canonicalPoint(
            binding.authority,
            AutoMovieEngineCanonicalBoundary64.phase(binding.start, binding.end, 0),
          );
          net[3] = canonicalPoint(
            binding.authority,
            AutoMovieEngineCanonicalBoundary64.phase(binding.start, binding.end, 1),
          );
          for (let k: number = 0; k < 4; k++) {
            const slot: number = SIDES[side]![k]!;
            grid[Math.floor(slot / 4)]![slot % 4] = net[k]!;
          }
        }
        for (const [slot, u, v] of CORNERS) {
          const point: AutoMovieVector3Tuple | undefined = canonicalPositions.get(
            root(`control:${patch.controlIds[slot]}`),
          );
          if (point) grid[v * 3]![u * 3] = point;
        }
        const cells: IAutoMovieBicubicAtlas64.ICell[] = [],
          diagnostics: string[] = [];
        if (p >= input.maxCells)
          return {
            grid,
            cells,
            diagnostics: ["resource-unprocessed: no atlas root cell slot"],
          };
        const stack: IAutoMovieBicubicAtlas64.ICell[] = [{ u0: 0, u1: 1, v0: 0, v1: 1, grid, error: 0 }];
        while (stack.length) {
          const cell: IAutoMovieBicubicAtlas64.ICell = stack.pop()!;
          try {
            const b: [number, number, number] = boundBicubicSecondDerivatives64(
              cell.grid,
            );
            cell.error = b[0] + b[1] + b[2];
            if (cell.error <= input.toleranceMm) {
              cells.push(cell);
              continue;
            }
            if (allocated >= input.maxCells) {
              if (input.cellBudgetPolicy === "retain-coarse") {
                cells.push(cell);
                diagnostics.push(
                  `approximation-unqualified: retained cell [${cell.u0},${cell.u1}]x[${cell.v0},${cell.v1}], error estimate ${cell.error} mm exceeds ${input.toleranceMm} mm`,
                );
              } else
                diagnostics.push(
                  `resource-unprocessed: cell [${cell.u0},${cell.u1}]x[${cell.v0},${cell.v1}]`,
                );
              continue;
            }
            const alongU: boolean = b[0] >= b[2],
              middle: number = alongU
                ? (cell.u0 + cell.u1) / 2
                : (cell.v0 + cell.v1) / 2;
            if (
              alongU
                ? middle <= cell.u0 || middle >= cell.u1
                : middle <= cell.v0 || middle >= cell.v1
            )
              throw new Error("unrepresentable subdivision chart");
            const a: AutoMovieBernsteinGrid64 = [],
              z: AutoMovieBernsteinGrid64 = [];
            if (alongU)
              for (const row of cell.grid) {
                const parts: [
                  AutoMovieBernsteinPolynomial64,
                  AutoMovieBernsteinPolynomial64,
                ] = AutoMovieEngineBernsteinSubdivision64.split(row, 0.5);
                a.push(parts[0]);
                z.push(parts[1]);
              }
            else {
              const columns: [
                AutoMovieBernsteinPolynomial64,
                AutoMovieBernsteinPolynomial64,
              ][] = [0, 1, 2, 3].map(
                (
                  c: number,
                ): [
                  AutoMovieBernsteinPolynomial64,
                  AutoMovieBernsteinPolynomial64,
                ] =>
                  AutoMovieEngineBernsteinSubdivision64.split(
                    cell.grid.map(
                      (
                        row: AutoMovieBernsteinPolynomial64,
                      ): AutoMovieVector3Tuple => row[c]!,
                    ),
                    0.5,
                  ),
              );
              for (let r: number = 0; r < 4; r++) {
                a.push(
                  columns.map(
                    (
                      x: [
                        AutoMovieBernsteinPolynomial64,
                        AutoMovieBernsteinPolynomial64,
                      ],
                    ): AutoMovieVector3Tuple => x[0][r]!,
                  ),
                );
                z.push(
                  columns.map(
                    (
                      x: [
                        AutoMovieBernsteinPolynomial64,
                        AutoMovieBernsteinPolynomial64,
                      ],
                    ): AutoMovieVector3Tuple => x[1][r]!,
                  ),
                );
              }
            }
            allocated++;
            stack.push(
              { ...cell, grid: z, ...(alongU ? { u0: middle } : { v0: middle }) },
              { ...cell, grid: a, ...(alongU ? { u1: middle } : { v1: middle }) },
            );
          } catch (error) {
            diagnostics.push(
              `arithmetic-unprocessed: cell [${cell.u0},${cell.u1}]x[${cell.v0},${cell.v1}]: ${error instanceof Error ? error.message : "unresolved"}`,
            );
          }
        }
        return { grid, cells, diagnostics };
      },
    );

    return {
      boundary,
      fanVertices,
      norm: AutoMovieEngineSolidVector.norm,
      cross: AutoMovieEngineSolidVector.cross,
      plans,
    };
  }

  /**
   * Register shared corners, exact edge phases and incidence before atlas
   * emission.
   */
  export function bicubicAtlasRegistry64(
    input: IAutoMovieBicubicAtlasTessellation64.IInput,
    prepared: IAutoMovieBicubicAtlasPlan64.IResult,
    SIDES: readonly (readonly number[])[],
    CORNERS: readonly (readonly [number, number, number])[],
  ): IAutoMovieBicubicAtlasRegistry64.IResult {
    const { plans, boundary }: IAutoMovieBicubicAtlasPlan64.IResult = prepared;
    const { authorities, bindings, root }: typeof boundary = boundary;
    const edges: Map<string, IAutoMovieBicubicAtlas64.IEdge> = new Map(),
      corners: Map<string, IAutoMovieBicubicAtlas64.ICorner> = new Map();
    const patchEdges: (IAutoMovieBicubicAtlas64.IEdge | undefined)[][] = plans.map(
      (): (IAutoMovieBicubicAtlas64.IEdge | undefined)[] => [],
    );
    const occurrences: (IAutoMovieBicubicAtlas64.IOccurrence | undefined)[][] =
      plans.map((): (IAutoMovieBicubicAtlas64.IOccurrence | undefined)[] => []);
    for (let p: number = 0; p < plans.length; p++) {
      const plan: IAutoMovieBicubicAtlas64.IPlan = plans[p]!,
        patch: IAutoMovieBicubicAtlas64.IPatch = input.patches[p]!;
      for (const [slot, u, v] of CORNERS)
        if (
          plan.cells.some(
            (c: IAutoMovieBicubicAtlas64.ICell): boolean =>
              (u === 0 ? c.u0 === 0 : c.u1 === 1) &&
              (v === 0 ? c.v0 === 0 : c.v1 === 1),
          )
        ) {
          const key: string = root(`control:${patch.controlIds[slot]}`),
            corner: IAutoMovieBicubicAtlas64.ICorner | undefined =
              corners.get(key);
          if (corner) corner.last = p;
          else
            corners.set(key, {
              owner: { patch: p, u, v },
              position: plan.grid[v * 3]![u * 3]!,
              last: p,
            });
        }
      for (let side: number = 0; side < 4; side++) {
        const touching: IAutoMovieBicubicAtlas64.ICell[] = plan.cells.filter(
          (c: IAutoMovieBicubicAtlas64.ICell): boolean =>
            side === 0
              ? c.v0 === 0
              : side === 1
                ? c.u1 === 1
                : side === 2
                  ? c.v1 === 1
                  : c.u0 === 0,
        );
        if (!touching.length) continue;
        const ids: number[] = SIDES[side]!.map(
          (i: number): number => patch.controlIds[i]!,
        );
        const reverseIds: number[] = [...ids].reverse();
        let reverse: boolean = false;
        for (let i: number = 0; i < 4; i++)
          if (ids[i] !== reverseIds[i]) {
            reverse = ids[i]! > reverseIds[i]!;
            break;
          }
        const binding: IAutoMovieBicubicAtlas64.Binding | undefined = bindings.get(
          `${patch.id}:${side}`,
        );
        const canonical: number[] = binding
          ? [...authorities.get(binding.authority)!]
          : reverse
            ? reverseIds
            : ids,
          key: string = binding
            ? `authority:${binding.authority}`
            : canonical.join(","),
          occurrence: IAutoMovieBicubicAtlas64.IOccurrence = {
            patch: p,
            side,
            reverse,
            requests: new Map(),
            binding,
          };
        let edge: IAutoMovieBicubicAtlas64.IEdge | undefined = edges.get(key);
        if (!edge) {
          edge = {
            key,
            ids: canonical,
            incidents: [],
            phases: new Map(),
            samples: [],
            roundedCollisions: 0,
            vertices: new Map(),
            owner: occurrence,
            last: p,
          };
          edges.set(key, edge);
        }
        edge.incidents.push(occurrence);
        edge.last = p;
        patchEdges[p]![side] = edge;
        occurrences[p]![side] = occurrence;
        for (const c of touching)
          for (const t of side % 2 === 0 ? [c.u0, c.u1] : [c.v0, c.v1]) {
            const phase: IAutoMovieCanonicalBoundaryPhase64 = binding
              ? AutoMovieEngineCanonicalBoundary64.phase(
                  binding.start,
                  binding.end,
                  t,
                )
              : AutoMovieEngineCanonicalBoundary64.phase(
                  reverse ? 1 : 0,
                  reverse ? 0 : 1,
                  t,
                );
            edge.phases.set(phase.key, phase);
            occurrence.requests.set(phase.key, t);
          }
      }
    }
    // Numeric views order distinct doubles; exact dyadic keys break rounded ties.
    // The registered keys were admitted by Q.phase, so their bounded encoding is known.
    function comparePhase(
      a: IAutoMovieCanonicalBoundaryPhase64,
      b: IAutoMovieCanonicalBoundaryPhase64,
    ): number {
      if (a.value !== b.value) return a.value < b.value ? -1 : 1;
      const parts: IBicubicAtlasRegistry64Part[] = [a, b].map(
        (q: IAutoMovieCanonicalBoundaryPhase64): { n: bigint; e: number } => {
          const split: number = q.key.indexOf("p");
          return {
            n: BigInt(`0x${q.key.slice(2, split)}`),
            e: Number(q.key.slice(split + 1)),
          };
        },
      );
      const exponent: number = Math.min(parts[0]!.e, parts[1]!.e),
        difference: bigint =
          (parts[0]!.n << BigInt(parts[0]!.e - exponent)) -
          (parts[1]!.n << BigInt(parts[1]!.e - exponent));
      return difference < 0n ? -1 : difference > 0n ? 1 : 0;
    }
    for (const edge of edges.values()) {
      edge.samples = [...edge.phases.values()].sort(comparePhase);
      edge.roundedCollisions = edge.samples.reduce(
        (
          count: number,
          q: IAutoMovieCanonicalBoundaryPhase64,
          i: number,
        ): number =>
          count + (i > 0 && edge.samples[i - 1]!.value === q.value ? 1 : 0),
        0,
      );
    }
    const excessiveIncidence: Set<string> = new Set();
    for (const edge of edges.values()) {
      const uses: [
        readonly {
          id: string;
          authority: string;
          start: number;
          end: number;
          walk: 1 | -1;
        }[],
      ][0] = edge.incidents.map(
        (
          occurrence: IAutoMovieBicubicAtlas64.IOccurrence,
          i: number,
        ): [
          readonly {
            id: string;
            authority: string;
            start: number;
            end: number;
            walk: 1 | -1;
          }[],
        ][0][number] => ({
          id: `${i}`,
          authority: edge.key,
          start: occurrence.binding?.start ?? (occurrence.reverse ? 1 : 0),
          end: occurrence.binding?.end ?? (occurrence.reverse ? 0 : 1),
          walk: occurrence.side < 2 ? 1 : -1,
        }),
      );
      if (
        AutoMovieEngineCanonicalBoundary64.partition(uses).atoms.some(
          (
            atom: IAutoMovieCanonicalBoundary64.IPartitionResult["atoms"][number],
          ): boolean => atom.uses.length > 2,
        )
      )
        excessiveIncidence.add(edge.key);
    }
    const retainedCoarseCells: number = plans.reduce(
      (sum: number, plan: IAutoMovieBicubicAtlas64.IPlan): number =>
        sum +
        plan.cells.filter((cell: IAutoMovieBicubicAtlas64.ICell): boolean => cell.error > input.toleranceMm)
          .length,
      0,
    );
    const summary: IAutoMovieBicubicAtlasTessellation64.ISummary = {
      patches: plans.length,
      omittedPatches: plans.filter((p: IAutoMovieBicubicAtlas64.IPlan): boolean =>
        p.diagnostics.some(
          (message: string): boolean =>
            !message.startsWith("approximation-unqualified:"),
        ),
      ).length,
      approximationQualified: retainedCoarseCells === 0,
      retainedCoarseCells,
      vertices: 0,
      triangles: 0,
      diagnostics: [],
    };
    const unprocessed: Set<number> = new Set(
      plans.flatMap((plan: IAutoMovieBicubicAtlas64.IPlan, p: number): number[] =>
        plan.diagnostics.some(
          (message: string): boolean =>
            !message.startsWith("approximation-unqualified:"),
        )
          ? [p]
          : [],
      ),
    );

    return {
      edges,
      corners,
      patchEdges,
      occurrences,
      comparePhase,
      excessiveIncidence,
      summary,
      unprocessed,
    };
  }

  /**
   * Create the current patch vertex owner while reading the live generator
   * chunk for each allocation.
   */
  export function bicubicAtlasVertex64(
    input: IAutoMovieBicubicAtlasTessellation64.IInput,
    prepared: IAutoMovieBicubicAtlasPlan64.IResult,
    registered: IAutoMovieBicubicAtlasRegistry64.IResult,
    p: number,
    patch: IAutoMovieBicubicAtlas64.IPatch,
    phaseMaps: Map<number, IAutoMovieCanonicalBoundaryPhase64[]>[],
    local: Map<string, IAutoMovieBicubicAtlas64.IVertex>,
    cursor: IAutoMovieBicubicAtlasVertex64.ICursor,
    currentChunk: () => IAutoMovieBicubicAtlasTessellation64.IChunk,
    jet: IAutoMovieBicubicAtlasVertex64.IJet,
    edgeUV: (side: number, t: number) => [number, number],
    SIDES: readonly (readonly number[])[],
  ): (
    sample: IAutoMovieBicubicAtlas64.ISample,
  ) => IAutoMovieBicubicAtlas64.IVertex {
    const { plans, boundary, fanVertices }: IAutoMovieBicubicAtlasPlan64.IResult =
      prepared;
    const { root, canonicalPoint }: typeof boundary = boundary;
    const {
      corners,
      patchEdges,
      occurrences,
      summary,
    }: IAutoMovieBicubicAtlasRegistry64.IResult = registered;
    function vertex(
      sample: IAutoMovieBicubicAtlas64.ISample,
    ): IAutoMovieBicubicAtlas64.IVertex {
      const chunk: IAutoMovieBicubicAtlasTessellation64.IChunk = currentChunk();
      const { u, v }: IAutoMovieBicubicAtlas64.ISample = sample;
      const key: string = `${u}:${v}:${sample.phase?.key ?? "interior"}`,
        previous: IAutoMovieBicubicAtlas64.IVertex | undefined = local.get(key);
      if (previous) return previous;
      const isCorner: boolean = (u === 0 || u === 1) && (v === 0 || v === 1);
      const touchingSides: number[] = [
        v === 0 ? 0 : -1,
        u === 1 ? 1 : -1,
        v === 1 ? 2 : -1,
        u === 0 ? 3 : -1,
      ].filter((value: number): boolean => value >= 0);
      const side: number =
        sample.side ??
        touchingSides.find(
          (candidate: number): boolean =>
            occurrences[p]![candidate]?.binding !== undefined,
        ) ??
        touchingSides[0] ??
        -1;
      const cornerId: number = isCorner
        ? patch.controlIds[(v === 1 ? 12 : 0) + (u === 1 ? 3 : 0)]!
        : -1;
      const corner: IAutoMovieBicubicAtlas64.ICorner | undefined = isCorner
        ? corners.get(root(`control:${cornerId}`))
        : undefined;
      const edge: IAutoMovieBicubicAtlas64.IEdge | undefined = side >= 0
        ? patchEdges[p]![side]
        : undefined;
      const requested: IAutoMovieCanonicalBoundaryPhase64 | undefined =
        sample.phase ??
        (side >= 0
          ? phaseMaps[side]!.get(side % 2 === 0 ? u : v)?.[0]
          : undefined);
      if (
        side >= 0 &&
        (requested === undefined ||
          AutoMovieEngineMath.overflowsBinary64(requested.value))
      )
        throw new Error(
          "canonical edge phase is not representable in this chart",
        );
      const q: number = requested?.value ?? 0;
      const declared: IAutoMovieBicubicAtlas64.IOccurrence["binding"] =
        side >= 0 ? occurrences[p]![side]?.binding : undefined;
      if (declared && edge) {
        const phase: IAutoMovieCanonicalBoundaryPhase64 = requested!,
          identity: string = root(
            `authority:${declared.authority}:${phase.key}`,
          );
        const fans: Map<string, IAutoMovieBicubicAtlas64.IVertex> =
          fanVertices.get(identity) ?? new Map();
        fanVertices.set(identity, fans);
        const fan: string =
          declared.legacy === undefined
            ? `explicit:${declared.normalFan}`
            : `legacy:${declared.legacy}`;
        const shared: IAutoMovieBicubicAtlas64.IVertex | undefined = fans.get(
          fan,
        );
        if (shared) {
          local.set(key, shared);
          return shared;
        }
        const position: AutoMovieVector3Tuple = canonicalPoint(
          declared.authority,
          phase,
        ),
          value: ReturnType<typeof jet> = jet(p, u, v);
        // Evaluating finite controls can overflow binary64.
        if (
          position.some(AutoMovieEngineMath.overflowsBinary64) ||
          cursor.nextIndex + 1 > Number.MAX_SAFE_INTEGER
        )
          throw new Error("Unrepresentable canonical boundary vertex");
        const result: IAutoMovieBicubicAtlas64.IVertex = {
          index: cursor.nextIndex++,
          position: AutoMovieEngineCurveMath64.scale(position, 0.001),
        };
        chunk.positions.push(...result.position);
        chunk.normals.push(...value.normal);
        chunk.physicalVertexIds.push(`${input.topologyDomain}:${identity}`);
        chunk.counts.vertices++;
        summary.vertices++;
        if (!value.regular) chunk.counts.unresolvedVertexNormals++;
        fans.set(fan, result);
        local.set(key, result);
        return result;
      }
      const shared: IAutoMovieBicubicAtlas64.IVertex | undefined =
        corner?.vertex ?? (isCorner ? undefined : edge?.vertices.get(q));
      if (shared) {
        local.set(key, shared);
        return shared;
      }
      let owner: IBicubicAtlasVertex64Owner = { patch: p, u, v };
      let identity: string = `${input.topologyDomain}:patch:${patch.id}:u:${u}:v:${v}`;
      let position: AutoMovieVector3Tuple | undefined;
      if (corner) {
        owner = corner.owner;
        identity = `${input.topologyDomain}:${root(`control:${cornerId}`)}`;
        position = AutoMovieEngineCurveMath64.clone(corner.position);
      } else if (edge) {
        const uv: [number, number] = edgeUV(
          edge.owner.side,
          edge.owner.reverse ? 1 - q : q,
        );
        owner = { patch: edge.owner.patch, u: uv[0], v: uv[1] };
        identity = `${input.topologyDomain}:edge:${edge.key}:phase:${q}`;
        const net: AutoMovieBernsteinPolynomial64 = SIDES[edge.owner.side]!.map(
          (slot: number): AutoMovieVector3Tuple =>
            plans[edge.owner.patch]!.grid[Math.floor(slot / 4)]![slot % 4]!,
        );
        position = AutoMovieEngineBernsteinAlgebra64.value(edge.owner.reverse ? [...net].reverse() : net, q);
      }
      const value: ReturnType<typeof jet> = jet(owner.patch, owner.u, owner.v);
      position ??= value.position;
      if (position.some(AutoMovieEngineMath.overflowsBinary64))
        throw new Error("overflowed generated position");
      if (cursor.nextIndex + 1 > Number.MAX_SAFE_INTEGER)
        throw new Error("resource-unprocessed: global vertex index exhausted");
      const result: IAutoMovieBicubicAtlas64.IVertex = {
        index: cursor.nextIndex++,
        position: AutoMovieEngineCurveMath64.scale(position, 0.001),
      };
      chunk.positions.push(...result.position);
      chunk.normals.push(...value.normal);
      chunk.physicalVertexIds.push(identity);
      chunk.counts.vertices++;
      summary.vertices++;
      if (!value.regular) chunk.counts.unresolvedVertexNormals++;
      local.set(key, result);
      if (corner) corner.vertex = result;
      else if (edge) edge.vertices.set(q, result);
      return result;
    }

    return vertex;
  }

  /**
   * Admit a positive normalized piecewise phase chart without changing its
   * coefficients. Cumulative boundaries must be representably increasing; only
   * the final endpoint absorbs the declared binary64 summation roundoff.
   */
  export function compileNormalizedPhases64(
    widths: readonly number[],
    count: number,
  ): number[] {
    if (count < 1 || widths.length !== count)
      throw new Error("Phase widths must match the polynomial spans");
    const knots: number[] = [0];
    for (let i: number = 0; i < count; ++i) {
      const width: number = widths[i]!;
      const next: number = knots[i]! + width;
      if (width <= 0 || next <= knots[i]!)
        throw new Error("Phase widths require a resolvable positive partition");
      knots.push(next);
    }
    if (
      Math.abs(knots[count]! - 1) > 64 * count * Number.EPSILON ||
      knots[count - 1]! >= 1
    )
      throw new Error("Phase widths must cover one normalized turn");
    knots[count] = 1;
    return knots;
  }

  /**
   * Accumulate emitted contour-face area vectors and normalize each vertex
   * once. Positions remain in the original common millimetre chart. Opposing
   * areas can cancel; a zero accumulated vector stays zero without a substitute
   * normal.
   */
  export function computeContourNormals64(
    vertices: readonly Readonly<AutoMovieVector3Tuple>[],
    triangles: readonly (readonly [number, number, number])[],
  ): number[] {
    const geometricNormals: AutoMovieVector3Tuple[] = vertices.map(
      (): AutoMovieVector3Tuple => [0, 0, 0],
    );
    for (const t of triangles) {
      const n: AutoMovieVector3Tuple = cross(
        sub(vertices[t[1]], vertices[t[0]]),
        sub(vertices[t[2]], vertices[t[0]]),
      );
      for (const i of t) geometricNormals[i] = add(geometricNormals[i], n);
    }
    return geometricNormals.flatMap(
      (normal: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
        const length: number = Math.hypot(...normal);
        return length > 0 ? mul(normal, 1 / length) : [0, 0, 0];
      },
    );
  }

  /**
   * Evaluate one Bernstein piece and its local derivative at t in [0,1].
   *
   * The normalized parameter is finite and includes both endpoints. Position is
   * in millimetres and the derivative is per unit local t. Polynomial and
   * rational fields retain their declared degrees. A hybrid piece uses its
   * separate polynomial degree on Y.
   *
   * @param piece Complete generating coefficients with finite controls and
   *   positive finite weights for rational pieces.
   * @param t Finite local parameter, including 0 and 1.
   * @returns Owned position and local derivative triples.
   * @throws Error for invalid coefficients or domain, inconsistent cache or
   *   unrepresentable result arithmetic.
   */
  export function evaluateBernstein64(
    piece: IAutoMovieBernsteinCurvePiece64,
    t: number,
  ): IAutoMovieEvaluateBernstein64.IResult {
    if (t < 0 || t > 1 || piece.degree < 0)
      throw new Error("Invalid Bernstein degree or local parameter");
    const controls: readonly Readonly<AutoMovieVector3Tuple>[] =
      piece.primitive === "polynomialBezier"
        ? piece.controls
        : piece.homogeneousNumerator;
    if (controls.length !== piece.degree + 1)
      throw new Error("Declared degree disagrees with complete coefficients");
    if (
      piece.parameterDomain !== undefined &&
      (piece.parameterDomain[0] !== 0 || piece.parameterDomain[1] !== 1)
    )
      throw new Error("Only normalized local domain [0,1] is supported");
    if (piece.qInterval !== undefined && piece.qInterval[1] <= piece.qInterval[0])
      throw new Error("Invalid physical path interval");
    if (piece.primitive !== "polynomialBezier") {
      const weights: readonly number[] = piece.weights;
      if (weights.length !== controls.length)
        throw new Error("Complete positive Bernstein denominator required");
      for (const weight of weights)
        if (weight <= 0)
          throw new Error("Complete positive Bernstein denominator required");
      if (piece.controls !== undefined) {
        const cache: readonly Readonly<AutoMovieVector3Tuple>[] = piece.controls;
        if (cache.length !== controls.length)
          throw new Error("Derived rational control cache count mismatch");
        for (let i: number = 0; i < controls.length; i++) {
          for (let k: number = 0; k < 3; k++) {
            const numerator: number = controls[i]![k]!;
            const actual: number = numerator / weights[i]!;
            const alias: number = cache[i]![k]!;
            // An overflowed or underflowed quotient cannot confirm the cache.
            if (
              Math.abs(actual) === Infinity ||
              (numerator !== 0 && actual === 0)
            )
              throw new Error("Unresolved rational cache quotient");
            if (
              Math.abs(actual - alias) >
              32 *
                Number.EPSILON *
                Math.max(Math.abs(actual), Math.abs(alias), Number.MIN_VALUE)
            )
              throw new Error(
                "Derived cache contradicts actual numerator and denominator",
              );
          }
        }
      }
    }
    if (piece.primitive === "rationalXZPolynomialYBezier") {
      if (piece.polynomialYControls.length === 0)
        throw new Error("Complete scalar coefficients required");
    }
    /*
     * De Casteljau value of finite coefficients, or Infinity once a step
     * overflows. Each step is tested before it can meet another infinity.
     */
    function casteljau(a: readonly number[]): number {
      if (t === 0) return a[0]!;
      if (t === 1) return a[a.length - 1]!;
      const work: number[] = [...a];
      for (let n: number = work.length - 1; n > 0; n--)
        for (let i: number = 0; i < n; i++) {
          work[i] = work[i]! + t * (work[i + 1]! - work[i]!);
          // Detects overflow of this code's own step, not an invalid input.
          if (AutoMovieEngineMath.overflowsBinary64(work[i]!)) return Infinity;
        }
      return work[0]!;
    }
    function difference(a: readonly number[]): number[] {
      return a.length === 1
        ? [0]
        : a
            .slice(1)
            .map((x: number, i: number): number => (a.length - 1) * (x - a[i]!));
    }
    function sample(coefficients: readonly number[]): IBernsteinSample {
      const point: number = casteljau(coefficients);
      const differences: number[] = difference(coefficients);
      // Overflow of this code's own differences or evaluation, never an invalid
      // input, selects the rescaled retry.
      const derivative: number = differences.some(
        AutoMovieEngineMath.overflowsBinary64,
      )
        ? Infinity
        : casteljau(differences);
      if (point !== Infinity && derivative !== Infinity)
        return { point, derivative };
      // Both evaluation and differentiation are homogeneous in the
      // coefficients. Retry only arithmetic outside the ordinary range.
      let scale: number = 0;
      for (const coefficient of coefficients)
        scale = Math.max(scale, Math.abs(coefficient));
      const normalized: number[] = coefficients.map(
        (coefficient: number): number => coefficient / scale,
      );
      return {
        point: point !== Infinity ? point : scale * casteljau(normalized),
        derivative:
          derivative !== Infinity
            ? derivative
            : scale * casteljau(difference(normalized)),
      };
    }
    function product(a: number, b: number): number {
      const result: number = a * b;
      if (a !== 0 && b !== 0 && result === 0)
        throw new Error("Unresolved product underflow");
      return result;
    }
    function quotient(a: number, b: number): number {
      const result: number = a / b;
      if (a !== 0 && result === 0)
        throw new Error("Unresolved quotient underflow");
      return result;
    }
    const p: AutoMovieVector3Tuple = [0, 0, 0];
    const d: AutoMovieVector3Tuple = [0, 0, 0];
    for (const k of [0, 1, 2] as const) {
      const coefficients: readonly number[] =
        k === 1 && piece.primitive === "rationalXZPolynomialYBezier"
          ? piece.polynomialYControls
          : controls.map(
              (control: Readonly<AutoMovieVector3Tuple>): number => control[k],
            );
      const evaluated: IBernsteinSample = sample(coefficients);
      p[k] = evaluated.point;
      d[k] = evaluated.derivative;
    }
    if (piece.primitive !== "polynomialBezier") {
      const denominator: IBernsteinSample = sample(piece.weights);
      const q: number = denominator.point;
      const dq: number = denominator.derivative;
      // The upper bound detects overflow of this code's own denominator, not an
      // invalid input.
      if (q === Infinity || q <= 0)
        throw new Error("Unresolved positive denominator");
      const square: number = product(q, q);
      for (const k of [0, 1, 2] as const) {
        if (k === 1 && piece.primitive === "rationalXZPolynomialYBezier")
          continue;
        const point: number = quotient(p[k], q);
        // Overflow of this code's own products selects the divided form; these
        // tests never judge an input and run before opposite infinities meet.
        let numerator: number = Infinity;
        if (!AutoMovieEngineMath.overflowsBinary64(square)) {
          const forward: number = product(d[k], q);
          const backward: number = product(p[k], dq);
          if (
            !AutoMovieEngineMath.overflowsBinary64(forward) &&
            !AutoMovieEngineMath.overflowsBinary64(backward)
          )
            numerator = forward - backward;
        }
        // Divide by the positive denominator before combining terms when
        // homogeneous products exceed their binary64 range.
        d[k] = AutoMovieEngineMath.overflowsBinary64(numerator)
          ? quotient(d[k], q) - product(point, quotient(dq, q))
          : quotient(numerator, square);
        p[k] = point;
      }
    }
    // Detects overflow of this code's own evaluation, not an invalid input.
    if (
      p.some(AutoMovieEngineMath.overflowsBinary64) ||
      d.some(AutoMovieEngineMath.overflowsBinary64)
    )
      throw new Error("Bernstein point and derivative must remain finite");
    return { point: p, derivative: d };
  }

  /**
   * Evaluate a millimetre curve and its tangent in the declared phase chart.
   *
   * A finite nonnegative phase lies within the summed piece widths, or one turn
   * for an analytic oval. Interior seams select the following piece. The final
   * endpoint selects local 1 of the last piece. The tangent is millimetres per
   * declared parameter unit.
   *
   * @param curve Complete curve coefficients and phase chart.
   * @param parameter Finite phase on the curve's closed parameter interval.
   * @returns Curve point and phase derivative.
   * @throws Error for invalid input or unrepresentable point or tangent.
   */
  export function evaluateCurve64(
    curve: IAutoMovieCurvePrimitive64,
    parameter: number,
  ): IAutoMovieEvaluateCurve64.IResult {
    if (parameter < 0)
      throw new Error("A nonnegative curve parameter is required");
    assertCurve64(curve);
    if (curve.type === "analyticOval") {
      if (parameter > 1) throw new Error("An analytic oval uses one turn");
      // Bound inside the narrowed branch, so the hoisted readers below see the
      // oval variant.
      const oval: IAutoMovieAnalyticOvalCurve64 = curve;
      const angle: number = 2 * Math.PI * parameter;
      const cos: number = Math.cos(angle);
      const sin: number = Math.sin(angle);
      function at(k: 0 | 1 | 2): number {
        return (
          oval.center[k] +
          oval.radiusU * cos * oval.u[k] +
          oval.radiusV * sin * oval.v[k]
        );
      }
      function turn(k: 0 | 1 | 2): number {
        return (
          2 *
          Math.PI *
          (-oval.radiusU * sin * oval.u[k] + oval.radiusV * cos * oval.v[k])
        );
      }
      const point: AutoMovieVector3Tuple = [at(0), at(1), at(2)];
      const tangent: AutoMovieVector3Tuple = [turn(0), turn(1), turn(2)];
      // Detects overflow of this code's own oval evaluation, not an invalid
      // input.
      if (
        point.some(AutoMovieEngineMath.overflowsBinary64) ||
        tangent.some(AutoMovieEngineMath.overflowsBinary64)
      )
        throw new Error("Analytic oval point and tangent must remain finite");
      return { point, tangentPerParameter: tangent };
    }
    const pieces: readonly IAutoMovieBernsteinCurvePiece64[] =
      curve.type === "cubicBezier"
        ? curve.spans.map(
            (
              s: AutoMovieCubicBezierControls3,
            ): IAutoMovieBernsteinCurvePiece64 => ({
              primitive: "polynomialBezier",
              degree: 3,
              controls: s,
            }),
          )
        : curve.pieces;
    const cumulative: number[] = [0];
    for (const width of curve.phaseIntervals)
      cumulative.push(cumulative.at(-1)! + width);
    const total: number = cumulative.at(-1)!;
    if (
      pieces.length === 0 ||
      cumulative.length !== pieces.length + 1 ||
      parameter > total ||
      curve.phaseIntervals.some(
        (w: number, i: number): boolean =>
          w <= 0 || cumulative[i + 1]! <= cumulative[i]!,
      )
    )
      throw new Error("Unresolved parameter partition");
    const index: number =
      parameter === total
        ? pieces.length - 1
        : cumulative.findIndex(
            (x: number, i: number): boolean =>
              i < pieces.length &&
              parameter >= x &&
              parameter < cumulative[i + 1]!,
          );
    const width: number = curve.phaseIntervals[index]!;
    const t: number =
      parameter === total ? 1 : (parameter - cumulative[index]!) / width;
    const evaluated: IAutoMovieEvaluateBernstein64.IResult = evaluateBernstein64(
      pieces[index]!,
      t,
    );
    const tangent: AutoMovieVector3Tuple = [
      evaluated.derivative[0] / width,
      evaluated.derivative[1] / width,
      evaluated.derivative[2] / width,
    ];
    // Detects overflow of this code's own phase scaling, not an invalid input.
    if (tangent.some(AutoMovieEngineMath.overflowsBinary64))
      throw new Error("Curve tangent per parameter must remain finite");
    for (const k of [0, 1, 2] as const)
      if (evaluated.derivative[k] !== 0 && tangent[k] === 0)
        throw new Error("Unresolved physical parameter derivative underflow");
    return { point: evaluated.point, tangentPerParameter: tangent };
  }

  /**
   * Evaluate a rational Hermite transfinite chart and its analytic first
   * partials. Four boundary functions carry position, along-edge tangent, cross
   * derivative and its along-edge derivative, in bottom/right/top/left order.
   * Cross derivatives always follow increasing chart u or v, independently of
   * boundary walk. Corner positions and first derivatives must be compatible;
   * mixed derivatives may differ. Distance-weighted Gregory twists reconcile
   * those mixed corner values. The result is rational, with removable corner
   * limits, and is not a bicubic.
   */
  export function evaluateHermiteGregory64(
    edges: readonly IAutoMovieEvaluateHermiteGregory64.Boundary[],
    u: number,
    v: number,
  ): IAutoMovieEvaluateHermiteGregory64.IResult {
    if (edges.length !== 4 || u < 0 || u > 1 || v < 0 || v > 1)
      throw new Error(
        "Four compatible boundary jet fields on the unit square required",
      );
    type Jet = IAutoMovieEvaluateHermiteGregory64.IBoundaryJet;
    const atU: Jet[] = [edges[0]!(u), edges[2]!(u)];
    const atV: Jet[] = [edges[3]!(v), edges[1]!(v)];
    const horizontal: Jet[][] = [0, 2].map((side: number): Jet[] => [
      edges[side]!(0),
      edges[side]!(1),
    ]);
    const vertical: Jet[][] = [3, 1].map((side: number): Jet[] => [
      edges[side]!(0),
      edges[side]!(1),
    ]);
    const hu: number[][] = basis(u),
      hv: number[][] = basis(v);
    const result: IAutoMovieEvaluateHermiteGregory64.IResult = {
      point: [0, 0, 0],
      du: [0, 0, 0],
      dv: [0, 0, 0],
    };
    for (let end: number = 0; end < 2; ++end) {
      const i: number = 2 * end;
      add(atU[end]!.point, hv[0]![i]!, 0, hv[1]![i]!);
      add(atU[end]!.cross, hv[0]![i + 1]!, 0, hv[1]![i + 1]!);
      result.du = AutoMovieEngineCurveMath64.add(
        result.du,
        AutoMovieEngineCurveMath64.add(
          AutoMovieEngineCurveMath64.scale(atU[end]!.tangent, hv[0]![i]!),
          AutoMovieEngineCurveMath64.scale(atU[end]!.crossTangent, hv[0]![i + 1]!),
        ),
      );
      add(atV[end]!.point, hu[0]![i]!, hu[1]![i]!, 0);
      add(atV[end]!.cross, hu[0]![i + 1]!, hu[1]![i + 1]!, 0);
      result.dv = AutoMovieEngineCurveMath64.add(
        result.dv,
        AutoMovieEngineCurveMath64.add(
          AutoMovieEngineCurveMath64.scale(atV[end]!.tangent, hu[0]![i]!),
          AutoMovieEngineCurveMath64.scale(atV[end]!.crossTangent, hu[0]![i + 1]!),
        ),
      );
    }
    for (let x: number = 0; x < 2; ++x)
      for (let y: number = 0; y < 2; ++y) {
        const i: number = 2 * x,
          j: number = 2 * y;
        subtract(horizontal[y]![x]!.point, i, j);
        subtract(vertical[x]![y]!.cross, i + 1, j);
        subtract(horizontal[y]![x]!.cross, i, j + 1);
        const a: number = x === 0 ? u : 1 - u;
        const b: number = y === 0 ? v : 1 - v;
        const denominator: number = a + b;
        if (denominator === 0) continue; // Its Hermite product and both first derivatives vanish.
        const side: AutoMovieVector3Tuple = vertical[x]![y]!.crossTangent;
        const bottom: AutoMovieVector3Tuple = horizontal[y]![x]!.crossTangent;
        const twist: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.scale(
          AutoMovieEngineCurveMath64.add(
            AutoMovieEngineCurveMath64.scale(side, a),
            AutoMovieEngineCurveMath64.scale(bottom, b),
          ),
          1 / denominator,
        );
        const du: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.scale(
          AutoMovieEngineCurveMath64.sub(side, twist),
          (x === 0 ? 1 : -1) / denominator,
        );
        const dv: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.scale(
          AutoMovieEngineCurveMath64.sub(bottom, twist),
          (y === 0 ? 1 : -1) / denominator,
        );
        subtract(twist, i + 1, j + 1);
        result.du = AutoMovieEngineCurveMath64.sub(
          result.du,
          AutoMovieEngineCurveMath64.scale(du, hu[0]![i + 1]! * hv[0]![j + 1]!),
        );
        result.dv = AutoMovieEngineCurveMath64.sub(
          result.dv,
          AutoMovieEngineCurveMath64.scale(dv, hu[0]![i + 1]! * hv[0]![j + 1]!),
        );
      }
    return result;

    /*
     * Hermite endpoint position/derivative bases and their first derivatives.
     */
    function basis(t: number): number[][] {
      const t2: number = t * t,
        t3: number = t2 * t;
      return [
        [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2],
        [6 * t2 - 6 * t, 3 * t2 - 4 * t + 1, -6 * t2 + 6 * t, 3 * t2 - 2 * t],
      ];
    }
    /*
     * Accumulate one vector contribution and its explicit product derivatives.
     */
    function add(
      p: AutoMovieVector3Tuple,
      weight: number,
      du: number,
      dv: number,
    ): void {
      result.point = AutoMovieEngineCurveMath64.add(result.point, AutoMovieEngineCurveMath64.scale(p, weight));
      result.du = AutoMovieEngineCurveMath64.add(result.du, AutoMovieEngineCurveMath64.scale(p, du));
      result.dv = AutoMovieEngineCurveMath64.add(result.dv, AutoMovieEngineCurveMath64.scale(p, dv));
    }
    /*
     * The corner tensor uses the same basis and derivatives as both interpolants.
     */
    function subtract(p: AutoMovieVector3Tuple, i: number, j: number): void {
      add(
        p,
        -hu[0]![i]! * hv[0]![j]!,
        -hu[1]![i]! * hv[0]![j]!,
        -hu[0]![i]! * hv[1]![j]!,
      );
    }
  }

  /**
   * Continue an implicit level along one declared constant physical direction.
   * Seed and target first derivatives use the caller's same parameter domain.
   * Optional second derivatives are propagated analytically for curve
   * consumers. Four level homotopy steps start at the seed's own level. Newton
   * backtracking accepts only decreasing level residuals inside the caller's
   * physical search distance. A singular direction, unsupported query or failed
   * solve throws; the seed is never returned as replacement geometry after a
   * failed solve. This local continuation does not certify a unique root or an
   * embedded chart. Failed solves retain their physical query and bounded ray
   * samples in the error message. Those samples diagnose the selected ray; they
   * do not prove existence or absence of roots between samples or on another
   * ray.
   */
  export function evaluateImplicitProjection64(
    props: IAutoMovieEvaluateImplicitProjection64.IProps,
  ): IAutoMovieEvaluateImplicitProjection64.IResult {
    const count: number = props.partials.length;
    if (
      count < 1 ||
      count > 2 ||
      props.target.partials.length !== count ||
      props.maxDistanceMm <= 0 ||
      (props.seconds !== undefined &&
        (props.seconds.length !== count ||
          props.seconds.some(
            (row: readonly AutoMovieVector3Tuple[]): boolean =>
              row.length !== count,
          ) ||
          props.target.seconds?.length !== count ||
          props.target.seconds.some(
            (row: readonly number[]): boolean => row.length !== count,
          )))
    )
      throw new Error(
        "One or two implicit parameter jets and a positive physical search distance required",
      );
    const length: number = Math.hypot(...props.direction);
    if (length <= 0)
      throw new Error("A non-zero implicit projection direction is required");
    const direction: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.scale(
      props.direction,
      1 / length,
    );
    type Field = ReturnType<typeof props.field>;
    let offset: number = 0;
    let point: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.clone(
      props.point,
    );
    let jet: Field = props.field(point);
    const initial: number = jet.value;
    const tolerance: number = 1e-10;
    let currentStage: number = 0,
      currentIteration: number = 0,
      currentTarget: number = initial;
    let trials: IEvaluateImplicitProjection64Trial[] = [];
    for (let stage: number = 1; stage <= 4; ++stage) {
      const target: number =
        initial + ((props.target.value - initial) * stage) / 4;
      currentStage = stage;
      currentTarget = target;
      let converged: boolean = false;
      for (let iteration: number = 0; iteration < 12; ++iteration) {
        currentIteration = iteration;
        trials = [];
        const residual: number = jet.value - target;
        if (Math.abs(residual) <= tolerance) {
          converged = true;
          break;
        }
        const denominator: number = AutoMovieEngineSolidVector.dot(
          jet.gradient,
          direction,
        );
        if (Math.abs(denominator) <= 1e-12)
          fail("singular-continuation-direction");
        const step: number = residual / denominator;
        let accepted: boolean = false;
        for (let trial: number = 0; trial < 8; ++trial) {
          const candidate: number = offset - step / 2 ** trial;
          if (Math.abs(candidate) > props.maxDistanceMm) {
            trials.push({
              offsetMm: candidate,
              insideDomain: false,
              level: null,
              directionalDerivative: null,
            });
            continue;
          }
          const position: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.add(
            props.point,
            AutoMovieEngineCurveMath64.scale(direction, candidate),
          );
          const value: Field = props.field(position);
          trials.push({
            offsetMm: candidate,
            insideDomain: true,
            level: value.value,
            directionalDerivative: AutoMovieEngineSolidVector.dot(
              value.gradient,
              direction,
            ),
          });
          if (Math.abs(value.value - target) < Math.abs(residual)) {
            offset = candidate;
            point = position;
            jet = value;
            accepted = true;
            break;
          }
        }
        if (!accepted) fail("no-decreasing-step-in-domain");
      }
      if (!converged && Math.abs(jet.value - target) > tolerance)
        fail("bounded-iterations-exhausted");
    }
    const denominator: number = AutoMovieEngineSolidVector.dot(
      jet.gradient,
      direction,
    );
    if (Math.abs(denominator) <= 1e-12) fail("singular-final-jet-direction");
    const partials: AutoMovieVector3Tuple[] = props.partials.map(
      (p: AutoMovieVector3Tuple, axis: number): AutoMovieVector3Tuple =>
        AutoMovieEngineCurveMath64.add(
          p,
          AutoMovieEngineCurveMath64.scale(
            direction,
            (props.target.partials[axis]! -
              AutoMovieEngineSolidVector.dot(jet.gradient, p)) /
              denominator,
          ),
        ),
    );
    const seconds: AutoMovieVector3Tuple[][] =
      props.seconds === undefined
        ? []
        : props.seconds.map(
            (
              row: readonly AutoMovieVector3Tuple[],
              i: number,
            ): AutoMovieVector3Tuple[] =>
              row.map(
                (p: AutoMovieVector3Tuple, j: number): AutoMovieVector3Tuple => {
                  const h: AutoMovieVector3Tuple = [
                    AutoMovieEngineSolidVector.dot(jet.hessian[0]!, partials[j]!),
                    AutoMovieEngineSolidVector.dot(jet.hessian[1]!, partials[j]!),
                    AutoMovieEngineSolidVector.dot(jet.hessian[2]!, partials[j]!),
                  ];
                  const value: number =
                    (props.target.seconds![i]![j]! -
                      AutoMovieEngineSolidVector.dot(jet.gradient, p) -
                      AutoMovieEngineSolidVector.dot(partials[i]!, h)) /
                    denominator;
                  return AutoMovieEngineCurveMath64.add(p, AutoMovieEngineCurveMath64.scale(direction, value));
                },
              ),
          );
    return {
      point,
      partials,
      seconds,
      offsetMm: offset,
      residual: jet.value - props.target.value,
      directionalDerivative: denominator,
    };

    /*
     * Preserve the actual failed continuation before the caller rejects geometry.
     * Ray samples use the unchanged declared domain and never select replacement
     * roots. Sampling cannot certify a continuous polynomial's attainable range.
     */
    function fail(reason: string): never {
      const raySamples: IEvaluateImplicitProjection64RaySample[] = [];
      for (let i: number = 0; i <= 16; ++i) {
        const distance: number = props.maxDistanceMm * (i / 8 - 1);
        const value: Field = props.field(
          AutoMovieEngineCurveMath64.add(
            props.point,
            AutoMovieEngineCurveMath64.scale(direction, distance),
          ),
        );
        raySamples.push({
          offsetMm: distance,
          level: value.value,
          directionalDerivative: AutoMovieEngineSolidVector.dot(
            value.gradient,
            direction,
          ),
        });
      }
      throw new Error(
        `Implicit continuation failure ${JSON.stringify({
        schema: "implicit-continuation-failure-v1",
        reason,
        seedPointMm: props.point,
        seedPartialsMm: props.partials,
        direction,
        maxDistanceMm: props.maxDistanceMm,
        initialLevel: initial,
        targetLevel: props.target.value,
        targetPartials: props.target.partials,
        stage: currentStage,
        iteration: currentIteration,
        stageTargetLevel: currentTarget,
        pointMm: point,
        offsetMm: offset,
        level: jet.value,
        gradientPerMm: jet.gradient,
        directionalDerivative: AutoMovieEngineSolidVector.dot(
          jet.gradient,
          direction,
        ),
        stageResidual: jet.value - currentTarget,
        finalResidual: jet.value - props.target.value,
        trials,
        raySamples,
        qualification:
          "Bounded samples and one failed local continuation; no global root existence or absence certificate",
      })}`,
      );
    }
  }

  /**
   * Generate an indexed contour loft from actual cubic coefficients and
   * declared signed topology.
   *
   * Cubics are admitted and adaptively subdivided by the engine's Bernstein
   * operator. Optional complete interval groups supply exact continuation;
   * otherwise ordinary boundaries use legacy greedy nearest geometric
   * continuation. Critical incidence overrides the legacy policy. Unsupported
   * explicit groups remain local gaps without discarding other contours at the
   * same cut. Oriented slit walks support splits and cavity changes, with a
   * regular exterior seam before fixed-seam minimum-area elementary tiling
   * (Fuchs, Kedem and Uselton 1977,
   * https://www.cs.jhu.edu/~misha/Fall13b/Papers/Fuchs77.pdf). The fixed-seam
   * optimum is not a global cyclic optimum or an injectivity certificate. Only
   * an isolated declared minimum or maximum receives its explicit generating
   * terminal. Finite unmatched contours remain unresolved. Output callbacks
   * retain original face order; the sink owns actual normal accumulation and
   * publication. Empty sections exactly at declared critical coordinates have
   * no generating boundary and are omitted; the event's explicitly declared
   * before/after section brackets remain mandatory. Coordinates convert from
   * millimetres to metres exactly once at output publication. Unrepresentable
   * curve boundaries or source identities remain local unresolved groups.
   * Finite positive-area tiles remain displayable when incidence, links or
   * orientation are unqualified. Strip observations distinguish quality
   * diagnostics and computational work from missing geometry. A failed
   * millimetre cubic retains its dense endpoint in construction only; an
   * untrusted endpoint leaves empty construction. Addressable malformed events
   * remain local diagnostics. A closest polygon-chord slit selects a source
   * phase; its actual point and child restrictions come from that saved
   * polynomial. Child chord bounds and shared ring interactions are
   * re-established before emission. The final bridge is not certified globally
   * closest, nonintersecting or embedded.
   */
  export function generateContourLoft64(
    input: IAutoMovieContourLoft64,
    sink: IAutoMovieContourLoftSink64,
  ): IAutoMovieContourLoftEmission64 {
    const document: IAutoMoviePrepareContourDocument64Document =
      prepareContourDocument64(input);
    const events: IAutoMovieContourLoft64.IEvent[] = document.declaredEvents;
    let vertexCount: number = 0,
      triangleCount: number = 0,
      outputFailed: boolean = false;
    let outputFailure: unknown;
    function deliver(operation: () => void): void {
      try {
        operation();
      } catch (primary: unknown) {
        outputFailed = true;
        outputFailure = primary;
        throw primary;
      }
    }
    const unresolved: IAutoMovieContourLoft64.IResult["unresolved"] = [];
    const primitiveRanges: NonNullable<
      IAutoMovieContourLoft64.IResult["primitiveRanges"]
    > = [];
    const stripObservations: NonNullable<
      IAutoMovieContourLoft64.IResult["stripObservations"]
    > = [];
    const vertexMap: Map<string, number> = new Map();
    const owners: Map<AutoMovieVector3Tuple, IAutoMovieContourLoftWork64.IRing> = new Map();
    const keys: Map<AutoMovieVector3Tuple, string> = new Map();
    const phases: Map<Readonly<AutoMovieVector3Tuple>, number> = new Map();
    const leaves: Map<AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64.ILeaf> = new Map();
    function register(
      ring: IAutoMovieContourLoftWork64.IRing,
      knot: IAutoMovieContourLoftCurves64.IKnot,
    ): void {
      owners.set(knot.p, ring);
      phases.set(knot.p, knot.phase);
      keys.set(knot.p, `${ring.id}:phase:${knot.phase}`);
      if (knot.leaf !== undefined) leaves.set(knot.p, knot.leaf);
    }
    const sampleToleranceMm: number = input.chordToleranceMm;
    const allRings: IAutoMovieContourLoftWork64.IRing[][] = document.slices.map(
      (slice: GenerateContourLoft64Slice, si: number): IAutoMovieContourLoftWork64.IRing[] =>
        slice.loops.map((loop: Observation, li: number): IAutoMovieContourLoftWork64.IRing => {
          const sampled: IAutoMovieSampleContourRing64.IResult =
            sampleContourRing64(loop.curve, sampleToleranceMm);
          const { knots, unsupported }: typeof sampled = sampled;
          const points: AutoMovieVector3Tuple[] = knots.map(
            (knot: IAutoMovieContourLoftCurves64.IKnot): AutoMovieVector3Tuple => knot.p,
          );
          const ring: IAutoMovieContourLoftWork64.IRing = {
            id: `${sampled.name || "unresolved"}.section.${si}.loop.${li}`,
            points: loop.winding < 0 ? [...points].reverse() : points,
            winding: loop.winding,
            period: sampled.period,
            ...(unsupported === undefined ? {} : { unsupported }),
          };
          knots.forEach((k: IAutoMovieContourLoftCurves64.IKnot): void =>
            register(ring, k),
          );
          return ring;
        }),
    );

    function index(p: AutoMovieVector3Tuple): number {
      const key: string | undefined = keys.get(p);
      if (key === undefined)
        throw new Error(
          "A generated surface point has no declared curve or terminal identity",
        );
      if (!vertexMap.has(key)) {
        deliver((): void => sink.vertex(vertexCount, p));
        vertexMap.set(key, vertexCount);
        vertexCount++;
      }
      return vertexMap.get(key)!;
    }
    function triangle(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, c: AutoMovieVector3Tuple): void {
      const ia: number = index(a),
        ib: number = index(b),
        ic: number = index(c);
      deliver((): void => sink.triangle(ia, ib, ic));
      triangleCount++;
    }
    let contourMutable: boolean = true;
    function inserted(p: AutoMovieVector3Tuple, a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, t: number): void {
      const owner: IAutoMovieContourLoftWork64.IRing | undefined = owners.get(
        a,
      );
      if (!owner || owners.get(b) !== owner)
        throw new Error(
          "A branch slit selected an artificial bridge instead of a generating contour",
        );
      const positiveStart: AutoMovieVector3Tuple = owner.winding > 0 ? a : b;
      const source: IAutoMovieContourLoftCurves64.ILeaf | undefined =
        leaves.get(positiveStart);
      const start: number =
        source === undefined
          ? phases.get(a)!
          : owner.winding > 0
            ? source.start
            : source.end;
      let end: number =
        source === undefined
          ? phases.get(b)!
          : owner.winding > 0
            ? source.end
            : source.start;
      if (source === undefined && owner.winding > 0 && end < start)
        end += owner.period;
      if (source === undefined && owner.winding < 0 && end > start)
        end -= owner.period;
      const unwrapped: number = start + (end - start) * t;
      if (
        t > 0 &&
        t < 1 &&
        (unwrapped <= Math.min(start, end) || unwrapped >= Math.max(start, end))
      )
        throw new Error(
          "Interior contour slit exceeds the scalar phase representation",
        );
      const remainder: number = unwrapped % owner.period;
      const phase: number =
        t === 0
          ? start
          : t === 1
            ? phases.get(b)!
            : remainder < 0
              ? remainder + owner.period
              : remainder;
      if (phase < 0 || phase >= owner.period)
        throw new Error(
          "Interior contour slit exceeds the canonical scalar phase range",
        );
      const key: string = `${owner.id}:phase:${phase}`;
      const existing: AutoMovieVector3Tuple | undefined = owner.points.find(
        (q: AutoMovieVector3Tuple): boolean => keys.get(q) === key,
      );
      if (t > 0 && t < 1 && existing === undefined) {
        if (!contourMutable)
          throw new Error(
            "Shared branch boundary changed after surface emission started",
          );
        const at: number = owner.points.indexOf(a);
        if (at < 0 || owner.points[(at + 1) % owner.points.length] !== b)
          throw new Error("Generating contour subdivision lost adjacency");
        if (source === undefined)
          throw new Error(
            "Interior source slit has no retained polynomial restriction",
          );
        const split: IAutoMovieSplitContourLeaf64.IResult = splitContourLeaf64(
          source,
          unwrapped,
          sampleToleranceMm,
        );
        // join owns this fresh point. Its chord fraction chooses a phase, while
        // the source restriction owns the physical point used by every incident walk.
        for (let axis: number = 0; axis < 3; axis++) p[axis] = split.point[axis];
        const children: IAutoMovieContourLoftCurves64.ILeaf[] = [
          ...split.before,
          ...split.after,
        ];
        const knots: IAutoMovieContourLoftCurves64.IKnot[] = children.slice(1).map(
          (
            child: IAutoMovieContourLoftCurves64.ILeaf,
          ): IAutoMovieContourLoftCurves64.IKnot => ({
            p: child.start === unwrapped ? p : AutoMovieEngineCurveMath64.clone(AutoMovieEngineContourLoftCurves64.controls(child)[0]),
            phase: child.start,
            leaf: child,
          }),
        );
        for (const knot of knots) {
          const previous: AutoMovieVector3Tuple | undefined = owner.points.find(
            (point: AutoMovieVector3Tuple): boolean =>
              keys.get(point) === `${owner.id}:phase:${knot.phase}`,
          );
          if (previous !== undefined)
            throw new Error(
              "Source slit child phase already has a distinct contour occurrence",
            );
        }
        leaves.set(positiveStart, children[0]);
        for (const knot of knots) register(owner, knot);
        owner.points.splice(
          at + 1,
          0,
          ...(owner.winding > 0 ? knots : [...knots].reverse()).map(
            (knot: IAutoMovieContourLoftCurves64.IKnot): AutoMovieVector3Tuple => knot.p,
          ),
        );
      } else {
        if (
          existing !== undefined &&
          existing.some((x: number, k: number): boolean => x !== p[k])
        )
          throw new Error(
            "One contour source phase has conflicting physical slit points",
          );
        owners.set(p, owner);
        phases.set(p, phase);
        keys.set(p, key);
      }
    }
    const preparedWalks: Map<string, AutoMovieVector3Tuple[]> = new Map();
    const walks: IAutoMoviePlanContourWalks64Plans<IAutoMovieContourLoftWork64.IRing> = planContourWalks64(
      (point: AutoMovieVector3Tuple): IAutoMovieContourLoftWork64.IRing | undefined =>
        owners.get(point),
      (point: AutoMovieVector3Tuple): string | undefined => keys.get(point),
      inserted,
      preparedWalks,
    );
    const plans: IAutoMovieContourLoftWork64.ISlab[] = planContourSlabs64({
      slices: document.slices,
      rings: allRings,
      events: document.events,
      declaredEvents: events,
      intervals: input.intervals,
    });

    const prepared: IAutoMoviePrepareContourBoundaries64.IResult<IAutoMovieContourLoftWork64.IGroup> =
      prepareContourBoundaries64(
        plans,
        allRings,
        document.slices.map(
          (slice: GenerateContourLoft64Slice): number => slice.y,
        ),
        (p: AutoMovieVector3Tuple): IAutoMovieContourLoftCurves64.ILeaf | undefined =>
          leaves.get(p),
        register,
        (rings: IAutoMovieContourLoftWork64.IRing[], selection: number[]): void => {
          const walk: ReturnType<typeof walks.prepare> = walks.prepare(
            rings,
            selection,
          );
          if (walk !== undefined) preparedWalks.set(...walk);
        },
        sampleToleranceMm,
        input.observeWork ?? false,
      );

    contourMutable = false;
    for (const plan of plans)
      for (const [groupIndex, group] of plan.groups.entries()) {
        const a: IAutoMovieContourLoftWork64.IRing[] = allRings[plan.k - 1],
          b: IAutoMovieContourLoftWork64.IRing[] = allRings[plan.k];
        if (group.unsupported !== undefined) {
          unresolved.push({
            beforeMm: document.slices[plan.k - 1]!.y,
            afterMm: document.slices[plan.k]!.y,
            incoming: group.a.length,
            outgoing: group.b.length,
            reason: group.unsupported,
          });
          continue;
        }
        const pending: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple][] = [];
        const quality: Set<string> = new Set();
        let omitted: number = 0;
        let observation: StripObservation | undefined;
        const pendingFaces: Set<string> = new Set();
        const pendingEdges: Map<string, IGenerateContourLoft64PendingEdgesEntry> =
          new Map();
        function stage(p: AutoMovieVector3Tuple, q: AutoMovieVector3Tuple, r: AutoMovieVector3Tuple): void {
        const ids: (string | undefined)[] = [
          keys.get(p),
          keys.get(q),
          keys.get(r),
        ];
        const area: IAutoMovieMeasureContourFace64.IResult =
            measureContourFace64(p, q, r);
        if (
            ids.some((id: string | undefined): boolean => id === undefined) ||
            new Set(ids).size !== 3 ||
            area.millimetresSquared <= 0 ||
            area.metresSquared <= 0
          ) {
          omitted++;
          quality.add(
            "Unrenderable tile omitted: unresolved identity, repeated index, or nonpositive/overflowed published area",
          );
          return;
        }
        const face: string = JSON.stringify(
          [...ids].sort(
            (a: string | undefined, b: string | undefined): number =>
              AutoMovieEngineText.compareCodeUnits(a!, b!),
          ),
        );
        if (pendingFaces.has(face))
            quality.add("Displayable contour group repeats a sheet face");
        pendingFaces.add(face);
        for (let i: number = 0; i < 3; i++) {
          const a: string = ids[i]!,
              b: string = ids[(i + 1) % 3]!;
          const key: string = JSON.stringify(a < b ? [a, b] : [b, a]);
          if (!pendingEdges.has(key))
              pendingEdges.set(key, { uses: 0, orientation: 0 });
          const edge: IGenerateContourLoft64Edge = pendingEdges.get(key)!;
          edge.uses++;
          edge.orientation += a < b ? 1 : -1;
          if (edge.uses > 2 || (edge.uses === 2 && edge.orientation !== 0))
              quality.add(
                "Displayable contour group has unqualified oriented edge incidence",
              );
        }
        pending.push([p, q, r]);
      }
        try {
          if (group.a.length && group.b.length)
            tessellateContourStrip64(
              walks.resolve(a, group.a),
              walks.resolve(b, group.b),
              stage,
              (point: AutoMovieVector3Tuple): string | undefined => keys.get(point),
              (record: StripObservation): void => {
                observation = record;
              },
              input.observeWork ?? false,
            );
          else {
            const upward: boolean = group.a.length > 0;
            const extrema: Critical[] = group.critical.filter(
              (e: Critical): boolean =>
                e.manifoldLink &&
                (upward
                  ? e.upperLinkComponents === 0
                  : e.lowerLinkComponents === 0),
            );
            const rings: IAutoMovieContourLoftWork64.IRing[] = upward
              ? group.a.map(
                  (i: number): IAutoMovieContourLoftWork64.IRing => a[i],
                )
              : group.b.map(
                  (i: number): IAutoMovieContourLoftWork64.IRing => b[i],
                );
            if (extrema.length === 1 && rings.length === 1) {
              const p: AutoMovieVector3Tuple = extrema[0].point!;
              keys.set(p, `critical.${document.events!.indexOf(extrema[0])}`);
              for (let i: number = 0; i < rings[0].points.length; i++) {
                const q: AutoMovieVector3Tuple = rings[0].points[i],
                  r: AutoMovieVector3Tuple = rings[0].points[(i + 1) % rings[0].points.length];
                if (upward) stage(q, r, p);
                else stage(r, q, p);
              }
            } else
              unresolved.push({
                beforeMm: document.slices[plan.k - 1].y,
                afterMm: document.slices[plan.k].y,
                incoming: group.a.length,
                outgoing: group.b.length,
              });
          }
          // Geometry publication is independent of incidence and shading qualification.
          const firstTriangle: number = triangleCount;
          for (const tile of pending) triangle(...tile);
          if (pending.length)
            primitiveRanges.push({
              firstTriangle,
              triangleCount: pending.length,
              beforeMm: document.slices[plan.k - 1].y,
              afterMm: document.slices[plan.k].y,
              group: groupIndex,
              kind: group.a.length && group.b.length ? "strip" : "cap",
              eventNames: group.critical.map(
                (event: Critical): string =>
                  events[document.events.indexOf(event)].name,
              ),
            });
          if (observation !== undefined || quality.size) {
            const record: StripObservation = observation ?? {
              n: group.a.reduce(
                (sum: number, i: number): number => sum + a[i].points.length,
                0,
              ),
              m: group.b.reduce(
                (sum: number, i: number): number => sum + b[i].points.length,
                0,
              ),
              dpCalls: 0,
              expandedConflicts: 0,
              peakQueue: 0,
              elapsedMs: null,
              qualified: true,
              diagnostics: [],
            };
            stripObservations.push({
              beforeMm: document.slices[plan.k - 1].y,
              afterMm: document.slices[plan.k].y,
              group: groupIndex,
              ...record,
              qualified:
                record.qualified &&
                quality.size === 0 &&
                prepared.interactions.get(group)?.qualified !== false,
              diagnostics: [
                ...record.diagnostics,
                ...(prepared.interactions.get(group)?.diagnostics ?? []),
                ...quality,
                ...(omitted
                  ? [
                      `Unrenderable primitive count: ${omitted}; retained tile count: ${pending.length}`,
                    ]
                  : []),
              ],
            });
          }
        } catch (failure: unknown) {
          if (outputFailed) throw outputFailure;
          unresolved.push({
            beforeMm: document.slices[plan.k - 1].y,
            afterMm: document.slices[plan.k].y,
            incoming: group.a.length,
            outgoing: group.b.length,
            reason: `Contour group tiling unresolved: ${failure instanceof Error ? failure.message : String(failure)}`,
          });
        }
      }
    for (const rings of allRings)
      for (const ring of rings)
        deliver((): void =>
          sink.construction(
            ring.id,
            ring.points,
            (point: Readonly<AutoMovieVector3Tuple>): number =>
              phases.get(point)!,
          ),
        );
    return {
      vertices: vertexCount,
      triangles: triangleCount,
      primitiveRanges,
      interactionObservations: prepared.observations,
      stripObservations,
      unresolved,
    };
  }

  /**
   * Approximate a convex Fourier support function as a closed X/Z Bézier curve.
   *
   * Supply one through seventeen finite harmonic pairs in millimetres. The
   * zeroth has positive cosine and zero sine. The common angular partition is a
   * power of two from 4 through 4096, with phase in turns. The curve position
   * is h times the outward normal plus h' times the tangent. Its sampled radius
   * estimate must resolve positive h + h''.
   *
   * The analytic perimeter integrates the support function in millimetres. The
   * radius and Hermite remainder are finite numerical estimates of analytic
   * bounds. They qualify the chosen polynomial representation.
   *
   * @throws Error for invalid harmonics or partition size, unresolved positive
   *   curvature radius or qualifications and controls that overflow.
   */
  export function generateSupportCurve64(
    props: IAutoMovieGenerateSupportCurve64.IProps,
  ): IAutoMovieGenerateSupportCurve64.IResult {
    if (
      props.harmonics.length === 0 ||
      props.harmonics.length > 17 ||
      props.spans < 4 ||
      props.spans > 4096 ||
      (props.spans & (props.spans - 1)) !== 0
    )
      throw new Error(
        "Millimetre support harmonics and a bounded power-of-two partition required",
      );
    const coefficients: IAutoMovieGenerateSupportCurve64.IHarmonic[] = [];
    for (const pair of props.harmonics) {
      coefficients.push({ cosine: pair.cosine, sine: pair.sine });
    }
    if (coefficients[0]!.sine !== 0 || coefficients[0]!.cosine <= 0)
      throw new Error(
        "Support needs a positive zeroth cosine and zero zeroth sine",
      );

    const perimeter: number = 2 * Math.PI * coefficients[0]!.cosine;
    const width: number = (2 * Math.PI) / props.spans;
    const maximumSamples: number = 4096;
    const errorFactor: number = (Math.SQRT2 * width ** 4) / 384;
    let radiusRemainder: number = 0;
    let error: number = coefficients[0]!.cosine * errorFactor;
    for (let n: number = 2; n < coefficients.length; ++n) {
      const amplitude: number = Math.hypot(
        coefficients[n]!.cosine,
        coefficients[n]!.sine,
      );
      radiusRemainder +=
        amplitude * ((Math.PI / maximumSamples) * n * Math.abs(1 - n * n));
      // In complex coordinates X=(h+i*h')*exp(i*theta), the two frequencies
      // contributed by harmonic n are n+1 and 1-n. Translation (n=1) vanishes.
      const majorantFactor: number =
        (Math.abs(1 - n) * (n + 1) ** 4 + (n + 1) * Math.abs(1 - n) ** 4) / 2;
      error += amplitude * (errorFactor * majorantFactor);
    }
    // Detects overflow of this code's own qualification sums, not an invalid
    // input.
    if (
      perimeter === Infinity ||
      error === Infinity ||
      radiusRemainder === Infinity
    )
      throw new Error("Support curve qualifications must remain finite");
    let lower: number = -Infinity;
    for (let count: number = 16; count <= maximumSamples; count *= 2) {
      let minimum: number = Infinity;
      for (let i: number = 0; i < count; ++i) {
        const angle: number = (2 * Math.PI * i) / count;
        let radius: number = coefficients[0]!.cosine;
        for (let n: number = 2; n < coefficients.length; ++n) {
          radius +=
            (1 - n * n) *
            (coefficients[n]!.cosine * Math.cos(n * angle) +
              coefficients[n]!.sine * Math.sin(n * angle));
          // Detects overflow of this code's own radius sum, not an invalid
          // input.
          if (AutoMovieEngineMath.overflowsBinary64(radius))
            throw new Error("Support curve qualifications must remain finite");
        }
        minimum = Math.min(minimum, radius);
      }
      lower = minimum - radiusRemainder * (maximumSamples / count);
      if (lower > 0) break;
    }
    // The -Infinity start is this code's unresolved sentinel.
    if (lower <= 0)
      throw new Error(
        "Positive curvature radius remains unresolved for this support family",
      );
    const points: Readonly<AutoMovieVector3Tuple>[] = [];
    const tangents: Readonly<AutoMovieVector3Tuple>[] = [];
    for (let i: number = 0; i < props.spans; ++i) {
      const angle: number = width * i;
      let h: number = coefficients[0]!.cosine;
      let derivative: number = 0;
      let radius: number = h;
      for (let n: number = 1; n < coefficients.length; ++n) {
        const c: number = Math.cos(n * angle);
        const s: number = Math.sin(n * angle);
        const value: number =
          coefficients[n]!.cosine * c + coefficients[n]!.sine * s;
        h += value;
        derivative +=
          n * (-coefficients[n]!.cosine * s + coefficients[n]!.sine * c);
        radius += (1 - n * n) * value;
        // Detects overflow of this code's own Fourier sums, not an invalid
        // input, before opposite infinities can meet.
        if (
          AutoMovieEngineMath.overflowsBinary64(h) ||
          AutoMovieEngineMath.overflowsBinary64(derivative) ||
          AutoMovieEngineMath.overflowsBinary64(radius)
        )
          throw new Error("Support curve controls must remain finite");
      }
      const c: number = Math.cos(angle);
      const s: number = Math.sin(angle);
      points.push([h * c - derivative * s, 0, h * s + derivative * c]);
      tangents.push([-radius * s, 0, radius * c]);
    }
    const handleScale: number = width / 3;
    const spans: AutoMovieCubicBezierControls3[] = points.map(
      (
        a: Readonly<AutoMovieVector3Tuple>,
        i: number,
      ): AutoMovieCubicBezierControls3 => {
        const next: number = (i + 1) % props.spans;
        const b: Readonly<AutoMovieVector3Tuple> = points[next]!;
        const da: Readonly<AutoMovieVector3Tuple> = tangents[i]!;
        const db: Readonly<AutoMovieVector3Tuple> = tangents[next]!;
        const controls: AutoMovieCubicBezierControls3 = [
          a,
          [
            a[0] + handleScale * da[0],
            a[1] + handleScale * da[1],
            a[2] + handleScale * da[2],
          ],
          [
            b[0] - handleScale * db[0],
            b[1] - handleScale * db[1],
            b[2] - handleScale * db[2],
          ],
          b,
        ];
        // Detects overflow of this code's own handle arithmetic, not an invalid
        // input.
        if (
          controls.some((point: Readonly<AutoMovieVector3Tuple>): boolean =>
            point.some(AutoMovieEngineMath.overflowsBinary64),
          )
        )
          throw new Error("Support curve controls must remain finite");
        return controls;
      },
    );
    return {
      curve: {
        type: "cubicBezier",
        name: props.name,
        closed: true,
        unit: "mm",
        phaseUnit: "turn",
        phaseIntervals: Array.from(
          { length: props.spans },
          (): number => 1 / props.spans,
        ),
        spans,
      },
      analyticPerimeter: perimeter,
      minimumRadiusLowerEstimate: lower,
      approximationErrorEstimate: error,
    };
  }

  /** Preserve the contour stage's original millimetre and metre area predicates. */
  export function measureContourFace64(
    p: AutoMovieVector3Tuple,
    q: AutoMovieVector3Tuple,
    r: AutoMovieVector3Tuple,
  ): IAutoMovieMeasureContourFace64.IResult {
    const normal: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
      AutoMovieEngineCurveMath64.sub(q, p),
      AutoMovieEngineCurveMath64.sub(r, p),
    );
    const length: number = Math.hypot(...normal);
    const output: AutoMovieVector3Tuple[] = [p, q, r].map(
      (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
        AutoMovieEngineCurveMath64.scale(point, 0.001),
    );
    return {
      millimetresSquared: length,
      metresSquared: Math.hypot(
        ...AutoMovieEngineSolidVector.cross(
          AutoMovieEngineCurveMath64.sub(output[1], output[0]),
          AutoMovieEngineCurveMath64.sub(output[2], output[0]),
        ),
      ),
    };
  }

  /**
   * Estimate the millimetre length of an admitted cubic curve.
   *
   * Use a whole panel count from 1 to 1024, with one by default. Integrate each
   * span's local speed at eight interior Gauss–Legendre nodes per panel and
   * repeat at twice the panel count. Return the finer length and the absolute
   * difference of the two estimates. The comparison is a sampling diagnostic.
   * Only interior nodes contribute to this cubic measurement. An integrated
   * length that overflows raises an error.
   */
  export function measureCubicCurveLength64(
    curve: IAutoMovieCubicBezierCurve64,
    subdivisions: number = 1,
  ): IAutoMovieCurveLengthMeasurement64 {
    assertCurve64(curve);
    if (subdivisions < 1 || subdivisions > 1024)
      throw new Error("Cubic length subdivisions must be an integer in [1,1024]");
    const measured: IAutoMovieCurveLengthQuadrature64.IMeasureResult =
      AutoMovieEngineCurveLengthQuadrature64.measure(
        curve.spans.map(
          (
            p: AutoMovieCubicBezierControls3,
          ): [
            readonly {
              /*
               * Original closed parameter interval, admitted by the
               * caller.
               */
              domain: IAutoMovieMeasureCurveLength64.IPieces[number]["domain"];
              /*
               * Original world derivative in mm per interval-parameter unit.
               */
              derivative: (
                parameter: number,
              ) => readonly [number, number, number];
            }[],
            number,
            boolean,
          ][0][number] => ({
            domain: { start: 0, end: 1 },
            derivative: derivativeOf(p),
          }),
        ),
        subdivisions,
        false,
      );
    // Detects overflow of this code's own integration, not an invalid input.
    if (measured.fineMm === Infinity || measured.coarseMm === Infinity)
      throw new Error("Cubic speed integration overflow");
    return {
      lengthMm: measured.fineMm,
      differenceMm: Math.abs(measured.fineMm - measured.coarseMm),
    };
  }

  /**
   * Measure curve length from the original world derivatives in millimetres.
   *
   * Supply one or more finite increasing parameter charts, each with a
   * representable width and a pure derivative yielding three finite
   * coordinates. Each derivative uses millimetres per chart unit. The operation
   * reads both endpoints, then the interior quadrature nodes. Zero speed is
   * valid.
   *
   * The panel count is a whole number from 1 through 1024, default 1. The
   * eight-point Gauss-Legendre rule returns the finer estimate and the absolute
   * difference from the coarser estimate. The caller owns any convergence
   * criterion.
   *
   * @param pieces Original derivative readers with finite closed domains.
   * @param subdivisions Panels per piece in the coarse estimate.
   * @returns Finite finer length and observed difference, in millimetres.
   * @throws Error for invalid charts or unresolved arithmetic. A derivative
   *   callback's exception propagates unchanged.
   */
  export function measureCurveLength64(
    pieces: IAutoMovieMeasureCurveLength64.IPieces,
    subdivisions: number = 1,
  ): IAutoMovieCurveLengthMeasurement64 {
    if (subdivisions < 1 || subdivisions > 1024)
      throw new Error("Curve length subdivisions must be an integer in [1,1024]");
    if (pieces.length === 0)
      throw new Error("Curve length needs an original piece");

    // Closed derivative charts are admitted before either numerical observation.
    for (const piece of pieces) {
      const {
        start: a,
        end: b,
      }: IAutoMovieMeasureCurveLength64.IPieces[number]["domain"] = piece.domain;
      // A finite domain can still overflow its own width.
      if (b <= a || b - a === Infinity)
        throw new Error("Curve length needs increasing representable domains");
    }
    const measured: IAutoMovieCurveLengthQuadrature64.IMeasureResult =
      AutoMovieEngineCurveLengthQuadrature64.measure(
        pieces,
        subdivisions,
        true,
      );
    if (measured.overflowedDerivative)
      throw new Error(
        "Curve length original world derivatives or speed overflow",
      );
    if (measured.collapsedNode)
      throw new Error(
        "Curve length quadrature nodes are not representable inside their panels",
      );
    if (measured.overflowedContribution || measured.underflowingContribution)
      throw new Error(
        "Curve speed integration contribution is not representable",
      );
    // Detects overflow of this code's own integration, not an invalid input.
    if (measured.coarseMm === Infinity || measured.fineMm === Infinity)
      throw new Error("Curve speed integration overflow");
    return {
      lengthMm: measured.fineMm,
      differenceMm: Math.abs(measured.fineMm - measured.coarseMm),
    };
  }

  /**
   * Plan contour slabs from explicit incidence or the existing nearest legacy
   * policy. Explicit mode uses exact event brackets and local loop ordinals.
   * Missing or conflicting local partitions remain diagnosed gaps; independent
   * valid groups survive without rematching them. It supports ordinary
   * one-to-one strips and isolated regular simple events; sector order,
   * handles, critical clusters and injectivity are not inferred.
   */
  export function planContourSlabs64(
    props: IAutoMoviePlanContourSlabs64Props,
  ): IAutoMoviePlanContourSlabs64Slab[] {
    function separation(
      a: IAutoMoviePlanContourSlabs64Ring,
      b: IAutoMoviePlanContourSlabs64Ring,
    ): number {
      if (a.unsupported !== undefined || b.unsupported !== undefined)
        return Infinity;
      if (a === b) return 0;
      const ap: AutoMovieVector3Tuple[] = AutoMovieEngineContourLoftCurves64.sample(
        AutoMovieEngineContourLoftCurves64.curve(a.points),
        16,
      ),
        bp: AutoMovieVector3Tuple[] = AutoMovieEngineContourLoftCurves64.sample(
          AutoMovieEngineContourLoftCurves64.curve(b.points),
          16,
        );
      function directed(p: AutoMovieVector3Tuple[], q: AutoMovieVector3Tuple[]): number {
        return (
          p.reduce(
            (sum: number, v: AutoMovieVector3Tuple): number =>
              sum +
              Math.min(
                ...q.map(
                  (w: AutoMovieVector3Tuple, i: number): number =>
                    AutoMovieEngineContourSlit64.closest(v, w, q[(i + 1) % q.length]).distance,
                ),
              ),
            0,
          ) / p.length
        );
      }
      return (directed(ap, b.points) + directed(bp, a.points)) / 2;
    }
    const referenceSlice: Map<number, number> = new Map(
      props.slices.map(
        (s: PlanContourSlabs64Slice, i: number): [number, number] => [s.y, i],
      ),
    );
    const plans: IAutoMoviePlanContourSlabs64Slab[] = [];
    const explicit: Map<number, IAutoMovieContourLoft64.IInterval> | undefined =
      admitContourIntervals64(props);
    for (let k: number = 1; k < props.slices.length; k++) {
      const below: PlanContourSlabs64Slice = props.slices[k - 1],
        above: PlanContourSlabs64Slice = props.slices[k];
      const a: IAutoMoviePlanContourSlabs64Ring[] = props.rings[k - 1],
        b: IAutoMoviePlanContourSlabs64Ring[] = props.rings[k];
      if (explicit !== undefined) {
        plans.push({
          k,
          groups: explicitGroups(
            explicit.get(k)!,
            a,
            b,
            props.events,
            props.declaredEvents,
          ),
        });
        continue;
      }
      const parent: number[] = Array.from(
        { length: a.length + b.length },
        (_: unknown, i: number): number => i,
      );
      function root(i: number): number {
        while (parent[i] !== i) i = parent[i];
        return i;
      }
      function connect(i: number, j: number): void {
        parent[root(j)] = root(i);
      }
      const reserved: Set<number> = new Set();
      const critical: IAutoMoviePreparedContourEvent64[] = (
        props.events ?? []
      ).filter((e: IAutoMoviePreparedContourEvent64): boolean =>
        e.unsupported === undefined
          ? e.y > below.y && e.y <= above.y
          : e.y0 < above.y && e.y1 >= above.y,
      );
      const eventNodes: Map<IAutoMoviePreparedContourEvent64, number[]> =
        new Map();
      const invalidEvents: Set<IAutoMoviePreparedContourEvent64> = new Set();
      for (const event of critical) {
        const nodes: number[] = [];
        if (event.unsupported !== undefined) {
          // Exact boundary ordinals remain addressable. Within a wider invalid
          // bracket, no nearest tracing may invent the missing event authority.
          for (const [incidents, saved, current, coordinate, offset] of [
            [event.below, event.y0, a, below.y, 0],
            [event.above, event.y1, b, above.y, a.length],
          ] as [
            Incident[],
            number,
            IAutoMoviePlanContourSlabs64Ring[],
            number,
            number,
          ][])
            for (const id of saved === coordinate
              ? incidents.map((incident: Incident): number => incident.loop)
              : incidents.length
                ? current.map(
                    (_: IAutoMoviePlanContourSlabs64Ring, i: number): number => i,
                  )
                : [])
              if (!nodes.includes(id + offset)) nodes.push(id + offset);
          for (const node of nodes) {
            reserved.add(node);
            connect(nodes[0], node);
          }
          eventNodes.set(event, nodes);
          invalidEvents.add(event);
          continue;
        }
        for (const [incidents, refY, current, offset] of [
          [event.below, event.y0, a, 0],
          [event.above, event.y1, b, a.length],
        ] as [Incident[], number, IAutoMoviePlanContourSlabs64Ring[], number][]) {
          const ref: IAutoMoviePlanContourSlabs64Ring[] =
            props.rings[referenceSlice.get(refY)!];
          const assigned: Set<number> = new Set();
          for (const incident of incidents) {
            const original: IAutoMoviePlanContourSlabs64Ring = ref[incident.loop];
            const candidates: IPlanContourSlabs64Candidate[] = current
              .map(
                (
                  r: IAutoMoviePlanContourSlabs64Ring,
                  i: number,
                ): { i: number; error: number } => ({
                  i,
                  error:
                    !assigned.has(i) && r.winding === incident.winding
                      ? separation(original, r)
                      : Infinity,
                }),
              )
              .sort(
                (
                  x: { i: number; error: number },
                  y: { i: number; error: number },
                ): number => x.error - y.error,
              );
            if (!candidates.length) {
              invalidEvents.add(event);
              continue;
            }
            assigned.add(candidates[0].i);
            const node: number = candidates[0].i + offset;
            if (!nodes.includes(node)) nodes.push(node);
          }
        }
        for (const n of nodes) {
          reserved.add(n);
          connect(nodes[0], n);
        }
        eventNodes.set(event, nodes);
      }
      const candidates: IPlanContourSlabs64CandidatesCandidate[] = [];
      for (let i: number = 0; i < a.length; i++)
        for (let j: number = 0; j < b.length; j++)
          if (
            !reserved.has(i) &&
            !reserved.has(a.length + j) &&
            a[i].unsupported === undefined &&
            b[j].unsupported === undefined &&
            a[i].winding === b[j].winding
          )
            candidates.push({ i, j, error: separation(a[i], b[j]) });
      candidates.sort(
        (
          x: { i: number; j: number; error: number },
          y: { i: number; j: number; error: number },
        ): number => x.error - y.error,
      );
      const usedA: Set<number> = new Set(),
        usedB: Set<number> = new Set();
      for (const pair of candidates)
        if (!usedA.has(pair.i) && !usedB.has(pair.j)) {
          connect(pair.i, a.length + pair.j);
          usedA.add(pair.i);
          usedB.add(pair.j);
        }
      const groups: Map<number, IAutoMoviePlanContourSlabs64Group> = new Map();
      for (let i: number = 0; i < parent.length; i++) {
        const key: number = root(i);
        if (!groups.has(key)) groups.set(key, { a: [], b: [], critical: [] });
        if (i < a.length) groups.get(key)!.a.push(i);
        else groups.get(key)!.b.push(i - a.length);
      }
      for (const [event, nodes] of eventNodes)
        if (nodes.length) {
          const group: IAutoMoviePlanContourSlabs64Group = groups.get(
            root(nodes[0]),
          )!;
          group.critical.push(event);
          if (invalidEvents.has(event))
            group.unsupported =
              event.unsupported ??
              "Critical-event incident curve representation cannot be traced";
        } else if (invalidEvents.has(event))
          groups.set(-(groups.size + 1), {
            a: [],
            b: [],
            critical: [event],
            unsupported:
              event.unsupported ??
              "Critical-event incident curve representation cannot be traced",
          });
      plans.push({ k, groups: [...groups.values()] });
    }

    return plans;
  }

  /**
   * Freezes branch slit choices before emission and expands them through shared
   * contour refinements. All prepare calls must finish before the first
   * resolve; ring order and point identities remain fixed. Polygon-chord slit
   * parameters are chosen once; the insertion callback supplies the actual
   * source-authoritative endpoint. Subsequent cuts of the same sheet edge
   * enrich that walk without recomputing a nearest point or welding separate
   * sheets by their coordinates.
   * Record each returned walk in `walks` before preparing the next one.
   */
  export function planContourWalks64<R extends IAutoMoviePlanContourWalks64Ring>(
    owner: (point: AutoMovieVector3Tuple) => R | undefined,
    identity: (point: AutoMovieVector3Tuple) => string | undefined,
    inserted: (
      point: AutoMovieVector3Tuple,
      a: AutoMovieVector3Tuple,
      b: AutoMovieVector3Tuple,
      t: number,
    ) => void,
    walks: ReadonlyMap<string, AutoMovieVector3Tuple[]>,
  ): IAutoMoviePlanContourWalks64Plans<R> {
    const indices: Map<R, Map<string, number>> = new Map();
    let resolving: boolean = false;
    function name(rings: R[], selection: number[]): string {
      return JSON.stringify(
        selection.map((index: number): string => rings[index].id),
      );
    }
    function prepare(
      rings: R[],
      selection: number[],
    ): ReturnType<IAutoMoviePlanContourWalks64Plans<R>["prepare"]> {
      if (resolving)
        throw new Error("Contour walk preparation followed surface resolution");
      if (selection.length < 2) return undefined;
      const key: string = name(rings, selection);
      if (walks.has(key)) return undefined;
      let points: AutoMovieVector3Tuple[] = [...rings[selection[0]].points];
      for (let i: number = 1; i < selection.length; i++)
        points = AutoMovieEngineContourSlit64.join(
          [...points],
          [...rings[selection[i]].points],
          inserted,
        );
      return [key, points];
    }
    function resolve(rings: R[], selection: number[]): AutoMovieVector3Tuple[] {
      resolving = true;
      if (selection.length === 1) return rings[selection[0]].points;
      const walk: AutoMovieVector3Tuple[] | undefined = walks.get(
        name(rings, selection),
      );
      if (!walk)
        throw new Error("Branch contour walk was not prepared before emission");
      const output: AutoMovieVector3Tuple[] = [];
      for (let i: number = 0; i < walk.length; i++) {
        const p: AutoMovieVector3Tuple = walk[i];
        const q: AutoMovieVector3Tuple = walk[(i + 1) % walk.length];
        const ring: R | undefined = owner(p);
        output.push(p);
        if (!ring || owner(q) !== ring || identity(p) === identity(q)) continue;
        if (!indices.has(ring))
          indices.set(
            ring,
            new Map(
              ring.points.map(
                (
                  point: AutoMovieVector3Tuple,
                  index: number,
                ): [string, number] => {
                  const key: string | undefined = identity(point);
                  if (key === undefined)
                    throw new Error(
                      "Refined contour point has no sheet identity",
                    );
                  return [key, index];
                },
              ),
            ),
          );
        const lookup: Map<string, number> = indices.get(ring)!;
        const start: number | undefined = lookup.get(identity(p)!);
        const end: number | undefined = lookup.get(identity(q)!);
        if (start === undefined || end === undefined)
          throw new Error(
            "Prepared slit endpoint left its shared generating contour",
          );
        for (
          let j: number = (start + 1) % ring.points.length;
          j !== end;
          j = (j + 1) % ring.points.length
        )
          output.push(ring.points[j]);
      }
      return output;
    }
    return { prepare, resolve };
  }

  /**
   * Prepare a physical-station Hermite field and its bounded interval planner.
   *
   * The field borrows the supplied millimetre paths. Keep them unchanged
   * while reading or planning. A plan computes one interval on demand. An
   * unrepresentable derivative estimate or exhausted cell budget explains why
   * the interval has no retained leaves.
   *
   * @param input Named station run with finite positive tolerance, a positive
   *   safe integer cell cap and a safe integer chunk cap of at least three. The
   *   first vertex index is a nonnegative safe integer and defaults to zero.
   * @returns The prepared field and its interval planner.
   * @throws Error for inadmissible input or unsupported work limits.
   */
  export function planLocalHermite64(
    input: IAutoMovieLocalHermiteStream64.IInput,
  ): IAutoMoviePlanLocalHermite64.IResult {
    const vertexOffset: number = input.vertexOffset ?? 0;
    if (
      !input.name.trim() ||
      !input.topologyDomain.trim() ||
      input.toleranceMm <= 0 ||
      input.maxCellsPerInterval < 1 ||
      input.maxVerticesPerChunk < 3 ||
      vertexOffset < 0
    )
      throw new Error(
        "Named physical domain, positive tolerance and resource budgets required",
      );
    const field: IAutoMovieLocalHermiteField64.IPrepared = AutoMovieEngineLocalHermiteField64.prepare(
      input.stations,
      input.paths,
      input.stationInterpolation ?? "quadratic",
    );
    function plan(interval: number): IAutoMoviePlanLocalHermite64Plan {
      if (interval >= input.paths.length - 1) return { cells: [], leaves: [] };
      try {
        const cells: IAutoMovieLocalHermiteField64.ICell[] =
            field.interval(interval),
          leaves: IAutoMoviePlanLocalHermite64Leaf[] = [];
        const stack: IAutoMoviePlanLocalHermite64Leaf[] = cells
          .map(
            (
              cell: IAutoMovieLocalHermiteField64.ICell,
              k: number,
            ): IAutoMoviePlanLocalHermite64Leaf => ({
              ...cell,
              t0: 0,
              t1: 1,
              error: 0,
              patch: `${input.name}.interval.${interval}.cell.${k}`,
            }),
          )
          .reverse();
        while (stack.length) {
          if (stack.length + leaves.length > input.maxCellsPerInterval)
            return {
              cells: [],
              leaves: [],
              reason: "resource-unprocessed: maxCellsPerInterval",
            };
          const cell: IAutoMoviePlanLocalHermite64Leaf = stack.pop()!,
            b: [number, number, number] = boundBicubicSecondDerivatives64(
              cell.grid,
            );
          cell.error = b[0] + b[1] + b[2];
          if (cell.error <= input.toleranceMm) {
            leaves.push(cell);
            continue;
          }
          const alongU: boolean = b[0] >= b[2];
          const middle: number = alongU
            ? (cell.u0 + cell.u1) / 2
            : (cell.t0 + cell.t1) / 2;
          if (
            alongU
              ? middle <= cell.u0 || middle >= cell.u1
              : middle <= cell.t0 || middle >= cell.t1
          )
            throw new Error(
              "collapsed-subdivision: unresolvable subdivision chart",
            );
          const a: AutoMovieBernsteinGrid64 = [],
            z: AutoMovieBernsteinGrid64 = [];
          if (alongU)
            for (const row of cell.grid) {
              const pieces: [
                AutoMovieBernsteinPolynomial64,
                AutoMovieBernsteinPolynomial64,
              ] = AutoMovieEngineBernsteinSubdivision64.split(row, 0.5);
              a.push(pieces[0]);
              z.push(pieces[1]);
            }
          else {
            const columns: [
              AutoMovieBernsteinPolynomial64,
              AutoMovieBernsteinPolynomial64,
            ][] = [0, 1, 2, 3].map(
              (
                c: number,
              ): [
                AutoMovieBernsteinPolynomial64,
                AutoMovieBernsteinPolynomial64,
              ] =>
                AutoMovieEngineBernsteinSubdivision64.split(
                  cell.grid.map(
                    (
                      row: AutoMovieBernsteinPolynomial64,
                    ): AutoMovieVector3Tuple => row[c]!,
                  ),
                  0.5,
                ),
            );
            for (let r: number = 0; r < 4; r++) {
              a.push(
                columns.map(
                  (
                    p: [
                      AutoMovieBernsteinPolynomial64,
                      AutoMovieBernsteinPolynomial64,
                    ],
                  ): AutoMovieVector3Tuple => p[0][r]!,
                ),
              );
              z.push(
                columns.map(
                  (
                    p: [
                      AutoMovieBernsteinPolynomial64,
                      AutoMovieBernsteinPolynomial64,
                    ],
                  ): AutoMovieVector3Tuple => p[1][r]!,
                ),
              );
            }
          }
          stack.push(
            { ...cell, grid: z, ...(alongU ? { u0: middle } : { t0: middle }) },
            { ...cell, grid: a, ...(alongU ? { u1: middle } : { t1: middle }) },
          );
        }
        return { cells, leaves };
      } catch (error) {
        return {
          cells: [],
          leaves: [],
          reason: `arithmetic-unprocessed: ${error instanceof Error ? error.message : "unresolved interval"}`,
        };
      }
    }
    return { field, plan };
  }

  /**
   * Prepare declared canonical curves, coefficient identities and complete edge
   * uses. Matching four-ID tuples transport one explicit oriented interval to
   * unbound incident sides. Their legacy render-normal owner remains separate
   * from explicit normal fans. Every constructed coefficient is shared by its
   * declared ID before tessellation; independently evaluated conflicting
   * assignments omit only incident patches. Exact positions validate existing
   * relations and never create identities. Equal restricted nets with different
   * named intervals retain their finite fields; inter-authority tessellation
   * sharing remains an explicit unqualified relation. Authority control IDs are
   * safe integer registry addresses, and the endpoints of each binding are
   * distinct finite values in [0, 1]. Keep inputs immutable while using the
   * returned closures.
   */
  export function prepareBicubicAtlasBoundary64(
    input: IAutoMovieBicubicAtlasTessellation64.IInput,
    sides: readonly (readonly number[])[],
  ): IAutoMoviePrepareBicubicAtlasBoundary64.IResult {
    const authorities: Map<string, readonly number[]> = new Map();
    for (const authority of input.boundaryAuthorities ?? []) {
      if (
        !authority.id.trim() ||
        authorities.has(authority.id) ||
        authority.controlIds.length !== 4 ||
        Array.from(
          { length: 4 },
          (_: unknown, k: number): number => authority.controlIds[k]!,
        ).some((id: number): boolean => id < 0 || id >= input.controlsMm.length)
      )
        throw new Error(
          "A canonical cubic requires one name and four valid controls",
        );
      authorities.set(authority.id, authority.controlIds);
    }
    const explicit: Map<string, IAutoMoviePrepareBicubicAtlasBoundary64Binding> =
        new Map(),
      groups: Map<string, Use[]> = new Map(),
      uses: Map<string, Use> = new Map();
    for (const patch of input.boundaryBindings?.length ? input.patches : [])
      for (let side: number = 0; side < 4; side++) {
        const ids: number[] = sides[side]!.map(
          (slot: number): number => patch.controlIds[slot]!,
        );
        let reverse: boolean = false;
        for (let k: number = 0; k < 4; k++)
          if (ids[k] !== ids[3 - k]) {
            reverse = ids[k]! > ids[3 - k]!;
            break;
          }
        const key: string = (reverse ? [...ids].reverse() : ids).join(","),
          use: Use = {
            patch: patch.id,
            side: side as 0 | 1 | 2 | 3,
            ids,
            reverse,
          };
        const group: Use[] = groups.get(key) ?? [];
        group.push(use);
        groups.set(key, group);
        uses.set(`${patch.id}:${side}`, use);
      }
    const aliases: Map<string, string> = new Map();
    function root(key: string): string {
      let current: string = key;
      while (aliases.has(current)) current = aliases.get(current)!;
      while (aliases.has(key)) {
        const next: string = aliases.get(key)!;
        aliases.set(key, current);
        key = next;
      }
      return current;
    }
    function unite(a: string, b: string): void {
      a = root(a);
      b = root(b);
      if (a !== b) aliases.set(a < b ? b : a, a < b ? a : b);
    }
    const constraints: IPrepareBicubicAtlasBoundary64Constraint[] = [];
    for (const binding of input.boundaryBindings ?? []) {
      const key: string = `${binding.patch}:${binding.side}`,
        use: Use | undefined = uses.get(key);
      if (
        !use ||
        ![0, 1, 2, 3].includes(binding.side) ||
        !authorities.has(binding.authority) ||
        !binding.normalFan.trim() ||
        explicit.has(key)
      )
        throw new Error(
          "A patch side requires one valid oriented canonical binding",
        );
      const first: IAutoMovieCanonicalBoundaryPhase64 = AutoMovieEngineCanonicalBoundary64.phase(
        binding.start,
        binding.end,
        0,
      ),
        last: IAutoMovieCanonicalBoundaryPhase64 = AutoMovieEngineCanonicalBoundary64.phase(
          binding.start,
          binding.end,
          1,
        );
      explicit.set(key, binding);
      const controls: AutoMovieBernsteinPolynomial64 = authorities
        .get(binding.authority)!
        .map(
          (id: number): AutoMovieVector3Tuple => AutoMovieEngineCurveMath64.clone(input.controlsMm[id]!),
        );
      const net: AutoMovieBernsteinPolynomial64 = AutoMovieEngineBernsteinSubdivision64.restrict(
        controls,
        Math.min(binding.start, binding.end),
        Math.max(binding.start, binding.end),
      );
      if (binding.start > binding.end) net.reverse();
      net[0] = AutoMovieEngineBernsteinAlgebra64.value(controls, first.value);
      net[3] = AutoMovieEngineBernsteinAlgebra64.value(controls, last.value);
      unite(
        `control:${use.ids[0]}`,
        `authority:${binding.authority}:${first.key}`,
      );
      unite(
        `control:${use.ids[3]}`,
        `authority:${binding.authority}:${last.key}`,
      );
      for (let k: number = 0; k < 4; k++)
        constraints.push({ id: use.ids[k]!, point: net[k]! });
    }
    const bindings: Map<string, IAutoMoviePrepareBicubicAtlasBoundary64Binding> =
        new Map(),
      diagnostics: Map<string, string[]> = new Map();
    for (const [tuple, group] of groups) {
      const declared: IPrepareBicubicAtlasBoundary64DeclaredItem[] =
        group.flatMap(
          (
            use: Use,
          ): {
            binding: IAutoMoviePrepareBicubicAtlasBoundary64Binding;
            start: number;
            end: number;
          }[] => {
            const binding:
              | IAutoMoviePrepareBicubicAtlasBoundary64Binding
              | undefined = explicit.get(`${use.patch}:${use.side}`);
            return binding
              ? [
                  {
                    binding,
                    start: use.reverse ? binding.end : binding.start,
                    end: use.reverse ? binding.start : binding.end,
                  },
                ]
              : [];
          },
        );
      if (!declared.length) continue;
      declared.sort(
        (a: (typeof declared)[number], b: (typeof declared)[number]): number =>
          a.binding.authority < b.binding.authority
            ? -1
            : a.binding.authority > b.binding.authority
              ? 1
              : a.start - b.start || a.end - b.end,
      );
      const owner: (typeof declared)[number] = declared[0]!;
      const distinct: boolean = declared.some(
        (candidate: (typeof declared)[number]): boolean =>
          candidate.binding.authority !== owner.binding.authority ||
          candidate.start !== owner.start ||
          candidate.end !== owner.end,
      );
      for (const use of group) {
        const key: string = `${use.patch}:${use.side}`,
          original: IAutoMoviePrepareBicubicAtlasBoundary64Binding | undefined =
            explicit.get(key);
        bindings.set(
          key,
          original ?? {
            patch: use.patch,
            side: use.side,
            authority: owner.binding.authority,
            start: use.reverse ? owner.end : owner.start,
            end: use.reverse ? owner.start : owner.end,
            normalFan: tuple,
            legacy: tuple,
          },
        );
        if (distinct) {
          const messages: string[] = diagnostics.get(use.patch) ?? [];
          messages.push(
            "canonical-relation-unqualified: shared complete-edge coefficients have different authoritative intervals; consistent fields remain available, but inter-authority polygonal conformity is unverified",
          );
          diagnostics.set(use.patch, messages);
        }
        for (const endpoint of [0, 1]) {
          const phase: IAutoMovieCanonicalBoundaryPhase64 = AutoMovieEngineCanonicalBoundary64.phase(
            owner.start,
            owner.end,
            use.reverse ? 1 - endpoint : endpoint,
          );
          unite(
            `control:${use.ids[endpoint === 0 ? 0 : 3]}`,
            `authority:${owner.binding.authority}:${phase.key}`,
          );
        }
      }
    }
    const positions: Map<string, AutoMovieVector3Tuple> = new Map(),
      conflicts: Set<string> = new Set();
    for (const constraint of constraints) {
      const key: string = root(`control:${constraint.id}`),
        previous: AutoMovieVector3Tuple | undefined = positions.get(key);
      if (
        previous &&
        constraint.point.some(
          (value: number, axis: number): boolean => value !== previous[axis],
        )
      )
        conflicts.add(key);
      else positions.set(key, constraint.point);
    }
    function canonicalPoint(
      authority: string,
      phase: IAutoMovieCanonicalBoundaryPhase64,
    ): AutoMovieVector3Tuple {
      const key: string = root(`authority:${authority}:${phase.key}`),
        previous: AutoMovieVector3Tuple | undefined = positions.get(key);
      if (previous) return previous;
      const point: AutoMovieVector3Tuple = AutoMovieEngineBernsteinAlgebra64.value(
        authorities
          .get(authority)!
          .map(
            (id: number): AutoMovieVector3Tuple => AutoMovieEngineCurveMath64.clone(input.controlsMm[id]!),
          ),
        phase.value,
      );
      positions.set(key, point);
      return point;
    }
    return {
      authorities,
      bindings,
      root,
      canonicalPoint,
      positions,
      conflicts,
      diagnostics,
    };
  }

  /**
   * Reach one shared-boundary refinement state before choosing and freezing any
   * branch slit. A later interaction can refine a path shared with an earlier
   * group, so all groups are revisited until no source restriction changes.
   * Source-authoritative slit insertion can change chords again, so its final
   * rings pass through the same refinement fixed point. Slit phases remain
   * fixed while cached walks expand through these shared refinements. Every
   * incident slab then uses the same ring objects and inherited phase
   * identities; separate coordinates are never welded. Unresolved geometric
   * qualification remains diagnostic while finite geometry stays admissible.
   * Per-pass timings are opt-in observations and never influence refinement or
   * publication.
   */
  export function prepareContourBoundaries64<
    R extends IAutoMoviePrepareContourBoundaries64Ring,
    G extends IAutoMoviePrepareContourBoundaries64Group,
  >(
    plans: IAutoMoviePrepareContourBoundaries64.IPlans<G>,
    rings: R[][],
    coordinates: readonly number[],
    leaf: (
      point: AutoMovieVector3Tuple,
    ) => IAutoMovieContourLoftCurves64.ILeaf | undefined,
    register: (ring: R, knot: IAutoMovieContourLoftCurves64.IKnot) => void,
    prepareSlit: (rings: R[], selection: number[]) => void,
    toleranceMm: number,
    observeWork: boolean,
  ): IAutoMoviePrepareContourBoundaries64.IResult<G> {
    const interactions: Map<G, IPrepareContourBoundaries64InteractionsEntry> =
      new Map();
    const observations: NonNullable<
      IAutoMovieContourLoft64.IResult["interactionObservations"]
    > = [];
    for (const plan of plans)
      for (const group of plan.groups) {
        const invalid: R | undefined = [
          ...group.a.map((i: number): R => rings[plan.k - 1][i]),
          ...group.b.map((i: number): R => rings[plan.k][i]),
        ].find((ring: R): boolean => ring.unsupported !== undefined);
        if (invalid !== undefined && group.unsupported === undefined)
          group.unsupported = invalid.unsupported;
      }
    let pass: number = 0;
    function refine(): void {
      let refining: boolean;
      do {
        refining = false;
        pass++;
        for (const plan of plans)
          for (const [groupIndex, group] of plan.groups.entries()) {
            if (group.unsupported !== undefined) continue;
            try {
              const before: IAutoMovieRefineContourInteractions64.IResult =
                refineContourInteractions64(
                  rings[plan.k - 1],
                  group.a,
                  leaf,
                  register,
                  toleranceMm,
                  observeWork,
                );
              const after: IAutoMovieRefineContourInteractions64.IResult =
                refineContourInteractions64(
                  rings[plan.k],
                  group.b,
                  leaf,
                  register,
                  toleranceMm,
                  observeWork,
                );
              if (group.a.length > 1)
                observations.push({
                  beforeMm: coordinates[plan.k - 1],
                  afterMm: coordinates[plan.k],
                  group: groupIndex,
                  pass,
                  side: "before",
                  ...before,
                });
              if (group.b.length > 1)
                observations.push({
                  beforeMm: coordinates[plan.k - 1],
                  afterMm: coordinates[plan.k],
                  group: groupIndex,
                  pass,
                  side: "after",
                  ...after,
                });
              interactions.set(group, {
                qualified: before.qualified && after.qualified,
                diagnostics: [
                  ...new Set([
                    ...(interactions.get(group)?.diagnostics ?? []),
                    ...[...before.diagnostics, ...after.diagnostics].map(
                      (message: string): string =>
                        `Interaction pass ${pass}: ${message}`,
                    ),
                  ]),
                ],
              });
              refining ||= before.refinements + after.refinements > 0;
            } catch (failure: unknown) {
              interactions.set(group, {
                qualified: false,
                diagnostics: [
                  `Source interaction arithmetic unresolved: ${failure instanceof Error ? failure.message : String(failure)}; geometry retained; work observation incomplete`,
                ],
              });
            }
          }
      } while (refining);
    }
    refine();
    function knotCount(): number {
      return rings.reduce(
        (total: number, section: R[]): number =>
          total +
          section.reduce(
            (count: number, ring: R): number => count + ring.points.length,
            0,
          ),
        0,
      );
    }
    const beforeSlits: number = knotCount();
    for (const plan of plans)
      for (const group of plan.groups) {
        if (group.unsupported !== undefined) continue;
        try {
          if (group.a.length > 1) prepareSlit(rings[plan.k - 1], group.a);
          if (group.b.length > 1) prepareSlit(rings[plan.k], group.b);
        } catch (failure: unknown) {
          group.unsupported = `Contour slit preparation unresolved: ${failure instanceof Error ? failure.message : String(failure)}`;
        }
      }
    if (knotCount() !== beforeSlits) refine();
    return { interactions, observations };
  }

  /** Admit saved contour events and build the local physical section document. */
  export function prepareContourDocument64(
    input: IAutoMovieContourLoft64,
  ): IAutoMoviePrepareContourDocument64Document {
    if (input.chordToleranceMm <= 0)
      throw new Error("Positive physical curve chord tolerance required");
    if (
      input.sections.some(
        (section: IAutoMovieContourLoft64.ISection, i: number): boolean =>
          i > 0 && section.coordinateMm <= input.sections[i - 1]!.coordinateMm,
      )
    )
      throw new Error("Increasing section coordinates required");
    const admittedEvents: IAutoMovieAdmitContourEvents64.IResult =
      admitContourEvents64(input);
    const events: IAutoMovieContourLoft64.IEvent[] = admittedEvents.events;
    const document: IAutoMoviePrepareContourDocument64Document = {
      declaredEvents: events,
      slices: input.sections
        .filter(
          (section: IAutoMovieContourLoft64.ISection): boolean =>
            section.loops.length > 0 ||
            !events.some(
              (event: IAutoMovieContourLoft64.IEvent, i: number): boolean =>
                admittedEvents.unsupported[i] === undefined &&
                event.coordinateMm === section.coordinateMm,
            ),
        )
        .map(
          (
            section: IAutoMovieContourLoft64.ISection,
          ): IAutoMoviePrepareContourDocument64Slice => ({
            y: section.coordinateMm,
            loops: section.loops.map(
              (
                loop: IAutoMovieContourLoft64.ISection["loops"][number],
              ): IAutoMoviePrepareContourDocument64Observation => ({
                curve: loop.curve,
                winding: loop.winding,
              }),
            ),
          }),
        ),
      events: events.map(
        (
          event: IAutoMovieContourLoft64.IEvent,
          i: number,
        ): IAutoMoviePreparedContourEvent64 => ({
          y: event.coordinateMm,
          y0: event.beforeMm,
          y1: event.afterMm,
          point: event.terminal === null ? null : AutoMovieEngineCurveMath64.clone(event.terminal),
          below: event.before.map(
            (loop: number): IAutoMoviePreparedContourEvent64.IIncident => ({
              loop,
              winding: input.sections.find(
                (section: IAutoMovieContourLoft64.ISection): boolean =>
                  section.coordinateMm === event.beforeMm,
              )!.loops[loop]!.winding,
            }),
          ),
          above: event.after.map(
            (loop: number): IAutoMoviePreparedContourEvent64.IIncident => ({
              loop,
              winding: input.sections.find(
                (section: IAutoMovieContourLoft64.ISection): boolean =>
                  section.coordinateMm === event.afterMm,
              )!.loops[loop]!.winding,
            }),
          ),
          lowerLinkComponents: event.kind === "minimum" ? 0 : 1,
          upperLinkComponents: event.kind === "maximum" ? 0 : 1,
          manifoldLink: event.regular,
          equalHeightNeighbour: !event.regular,
          ...(admittedEvents.unsupported[i] === undefined
            ? {}
            : { unsupported: admittedEvents.unsupported[i] }),
        }),
      ),
    };
    return document;
  }

  /**
   * Refine interacting display chords from their retained Bernstein
   * restrictions before slit ownership freezes. A dominant-plane projection is
   * used for the common planar section; exact dyadic orientation tests detect
   * intersections of the represented binary64 chords. Only a contacted curved
   * source restriction is split, retaining its original physical tolerance,
   * parameter interval and existing endpoint identity. A genuine linear contact
   * or exhausted numeric subdivision remains explicit and keeps finite
   * geometry. This is not a certificate of source-curve simplicity, injectivity
   * or exact floating-point subdivision. Actual predicate/refinement counts are
   * returned; elapsed time is measured only on explicit request.
   */
  export function refineContourInteractions64<
    R extends IAutoMovieRefineContourInteractions64Ring,
  >(
    rings: R[],
    selection: number[],
    leaf: (
      point: AutoMovieVector3Tuple,
    ) => IAutoMovieContourLoftCurves64.ILeaf | undefined,
    register: (ring: R, knot: IAutoMovieContourLoftCurves64.IKnot) => void,
    toleranceMm: number,
    observeWork: boolean = false,
  ): IAutoMovieRefineContourInteractions64.IResult {
    const started: number | null = observeWork ? performance.now() : null;
    const diagnostics: string[] = [];
    let qualified: boolean = true;
    let refinements: number = 0,
      chordPairs: number = 0,
      exactOrientationTests: number = 0;
    if (selection.length < 2)
      return {
        qualified,
        diagnostics,
        refinements,
        chordPairs,
        exactOrientationTests,
        elapsedMs: started === null ? null : performance.now() - started,
      };
    const points: AutoMovieVector3Tuple[] = rings[selection[0]].points;
    const origin: AutoMovieVector3Tuple = points[0];
    const endpoint: AutoMovieVector3Tuple = points.find(
      (p: AutoMovieVector3Tuple): boolean =>
        p.some((x: number, k: number): boolean => x !== origin[k]),
    )!;
    const axis: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.sub(
      endpoint,
      origin,
    );
    let normal: AutoMovieVector3Tuple = [0, 0, 0];
    for (const point of points) {
      const p: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.sub(
        point,
        origin,
      );
      const candidate: AutoMovieVector3Tuple = [
        axis[1] * p[2] - axis[2] * p[1],
        axis[2] * p[0] - axis[0] * p[2],
        axis[0] * p[1] - axis[1] * p[0],
      ];
      if (Math.hypot(...candidate) > Math.hypot(...normal)) normal = candidate;
    }
    const drop: number = normal.reduce(
      (best: number, x: number, k: number): number =>
        Math.abs(x) > Math.abs(normal[best]) ? k : best,
      0,
    );
    const axes: number[] = [0, 1, 2].filter((k: number): boolean => k !== drop);
    function integer(x: number): bigint {
      // Every finite binary64 value scaled by 2^1074 is an integer, including
      // subnormals, whose decoded exponent is -1074.
      const { significand, exponent }: IAutoMovieBinary64Dyadic =
        AutoMovieEngineMath.decomposeFiniteBinary64(x);
      return significand << BigInt(exponent + 1074);
    }
    function encode(p: AutoMovieVector3Tuple): [bigint, bigint] {
      return [integer(p[axes[0]]), integer(p[axes[1]])];
    }
    function orient(
      a: AutoMovieVector3Tuple,
      b: AutoMovieVector3Tuple,
      c: AutoMovieVector3Tuple,
    ): bigint {
      exactOrientationTests++;
      const p: [bigint, bigint] = encode(a),
        q: [bigint, bigint] = encode(b),
        r: [bigint, bigint] = encode(c);
      const value: bigint =
        (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      return value < 0n ? -1n : value > 0n ? 1n : 0n;
    }
    function intersects(
      a: AutoMovieVector3Tuple,
      b: AutoMovieVector3Tuple,
      p: AutoMovieVector3Tuple,
      q: AutoMovieVector3Tuple,
    ): boolean {
      chordPairs++;
      if (
        axes.some(
          (k: number): boolean =>
            Math.max(a[k], b[k]) < Math.min(p[k], q[k]) ||
            Math.max(p[k], q[k]) < Math.min(a[k], b[k]),
        )
      )
        return false;
      return (
        orient(a, b, p) * orient(a, b, q) <= 0n &&
        orient(p, q, a) * orient(p, q, b) <= 0n
      );
    }
    function error(point: AutoMovieVector3Tuple): number {
      const source: IAutoMovieContourLoftCurves64.ILeaf | undefined = leaf(
        point,
      );
      if (source === undefined) return 0;
      const net: AutoMovieVector3Tuple[] = AutoMovieEngineContourLoftCurves64.controls(
        source,
      );
      return Math.max(
        AutoMovieEngineContourSlit64.closest(net[1], net[0], net[3]).distance,
        AutoMovieEngineContourSlit64.closest(net[2], net[0], net[3]).distance,
      );
    }
    function refine(ring: R, point: AutoMovieVector3Tuple): boolean {
      const source: IAutoMovieContourLoftCurves64.ILeaf | undefined = leaf(
        point,
      );
      if (source === undefined || source.depth >= 30 || error(point) <= 0)
        return false;
      const mid: number = (source.start + source.end) / 2;
      if (mid <= source.start || mid >= source.end) return false;
      let children: IAutoMovieContourLoftCurves64.ILeaf[];
      try {
        const halves: [
          AutoMovieBernsteinPolynomial64,
          AutoMovieBernsteinPolynomial64,
        ] = AutoMovieEngineBernsteinSubdivision64.split(
          AutoMovieEngineContourLoftCurves64.controls(source),
          0.5,
        );
        children = [
          ...AutoMovieEngineContourLoftCurves64.partition(
            {
              net: halves[0],
              start: source.start,
              end: mid,
              depth: source.depth + 1,
            },
            toleranceMm,
          ),
          ...AutoMovieEngineContourLoftCurves64.partition(
            {
              net: halves[1],
              start: mid,
              end: source.end,
              depth: source.depth + 1,
            },
            toleranceMm,
          ),
        ];
      } catch (failure: unknown) {
        diagnostics.push(
          `Bernstein interaction refinement unresolved: ${failure instanceof Error ? failure.message : String(failure)}`,
        );
        return false;
      }
      if (
        children.some((child: IAutoMovieContourLoftCurves64.ILeaf): boolean =>
          AutoMovieEngineContourLoftCurves64.controls(child).every((p: AutoMovieVector3Tuple): boolean =>
            p.every(
              (x: number, k: number): boolean => x === AutoMovieEngineContourLoftCurves64.controls(child)[0][k],
            ),
          ),
        )
      )
        return false;
      const at: number = ring.points.indexOf(point);
      if (at < 0)
        throw new Error("Interaction refinement lost shared source ownership");
      const knots: IAutoMovieContourLoftCurves64.IKnot[] = children.map(
        (
          child: IAutoMovieContourLoftCurves64.ILeaf,
          i: number,
        ): IAutoMovieContourLoftCurves64.IKnot => ({
          p: i === 0 ? point : AutoMovieEngineCurveMath64.clone(AutoMovieEngineContourLoftCurves64.controls(child)[0]),
          phase: child.start,
          leaf: child,
        }),
      );
      for (const knot of knots) register(ring, knot);
      const replacement: AutoMovieVector3Tuple[] = knots.map(
        (knot: IAutoMovieContourLoftCurves64.IKnot): AutoMovieVector3Tuple =>
          knot.p,
      );
      ring.points.splice(
        at,
        1,
        ...(ring.winding > 0 ? replacement : replacement.reverse()),
      );
      refinements++;
      diagnostics.push(
        `Bernstein source leaf split: ${ring.id}; interval ${source.start}..${source.end}; depth ${source.depth}; retained children ${children.length}`,
      );
      return true;
    }
    for (let first: number = 0; first < selection.length; first++)
      for (let second: number = first + 1; second < selection.length; second++) {
        const a: R = rings[selection[first]],
          b: R = rings[selection[second]];
        let changes: number = 0;
        for (;;) {
          let contact: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] | undefined;
          for (
            let i: number = 0;
            i < a.points.length && contact === undefined;
            i++
          )
            for (let j: number = 0; j < b.points.length; j++)
              if (
                intersects(
                  a.points[i],
                  a.points[(i + 1) % a.points.length],
                  b.points[j],
                  b.points[(j + 1) % b.points.length],
                )
              ) {
                contact = [
                  a.points[a.winding > 0 ? i : (i + 1) % a.points.length],
                  b.points[b.winding > 0 ? j : (j + 1) % b.points.length],
                ];
                break;
              }
          if (contact === undefined) {
            if (changes)
              diagnostics.push(
                `Bernstein interaction separated projected chords: ${a.id}; ${b.id}; refinement steps ${changes}; node counts ${a.points.length},${b.points.length}; dropped axis ${drop}`,
              );
            break;
          }
          diagnostics.push(
            `Projected chord contact: ${a.id}@${leaf(contact[0])?.start}..${leaf(contact[0])?.end}; ${b.id}@${leaf(contact[1])?.start}..${leaf(contact[1])?.end}; dropped axis ${drop}`,
          );
          const choices: [R, AutoMovieVector3Tuple][] = [
            [a, contact[0]],
            [b, contact[1]],
          ];
          choices.sort(
            (
              x: [R, AutoMovieVector3Tuple],
              y: [R, AutoMovieVector3Tuple],
            ): number => error(y[1]) - error(x[1]),
          );
          if (refine(...choices[0]) || refine(...choices[1])) {
            changes++;
            continue;
          }
          qualified = false;
          diagnostics.push(
            `Source interaction remains unresolved in projected chords: ${a.id}; ${b.id}; refinement steps ${changes}; geometry retained`,
          );
          break;
        }
      }
    return {
      qualified,
      diagnostics,
      refinements,
      chordPairs,
      exactOrientationTests,
      elapsedMs: started === null ? null : performance.now() - started,
    };
  }

  /**
   * Approximate the isolated roots of four finite scalar cubic Bernstein
   * coefficients on [0,1]. Critical points partition sign-monotone intervals;
   * near-zero values use 64 epsilon times max(1, coefficient magnitude), sign
   * changes receive 58 bisections, and roots within 1e-10 merge. The
   * identically zero polynomial returns no discrete roots. These are binary64
   * construction rules, not interval certificates.
   */
  export function rootsCubicBernstein64(q: readonly number[]): number[] {
    const a: number = -q[0]! + 3 * q[1]! - 3 * q[2]! + q[3]!;
    const b: number = 3 * q[0]! - 6 * q[1]! + 3 * q[2]!;
    const c: number = -3 * q[0]! + 3 * q[1]!;
    const d: number = q[0]!;
    if (a === 0 && b === 0 && c === 0 && d === 0) return [];
    function f(t: number): number {
      return ((a * t + b) * t + c) * t + d;
    }
    const scale: number = Math.max(
      ...q.map((v: number): number => Math.abs(v)),
      1,
    );
    const tolerance: number = 64 * Number.EPSILON * scale;
    const critical: number[] = [0, 1];
    const aa: number = 3 * a;
    const bb: number = 2 * b;
    if (Math.abs(aa) < Number.EPSILON * scale) {
      if (Math.abs(bb) > Number.EPSILON * scale) critical.push(-c / bb);
    } else {
      const disc: number = bb * bb - 4 * aa * c;
      if (disc >= 0) {
        const radical: number = Math.sqrt(disc);
        const numerator: number = -0.5 * (bb + (bb >= 0 ? radical : -radical));
        if (numerator === 0) critical.push(-bb / (2 * aa));
        else critical.push(numerator / aa, c / numerator);
      }
    }
    const cuts: number[] = critical
      .filter((v: number): boolean => v >= 0 && v <= 1)
      .sort((u: number, v: number): number => u - v);
    const result: number[] = [];
    function put(t: number): void {
      if (!result.some((v: number): boolean => Math.abs(t - v) < 1e-10))
        result.push(t);
    }
    for (const t of cuts) if (Math.abs(f(t)) <= tolerance) put(t);
    for (let i: number = 1; i < cuts.length; i++) {
      let lo: number = cuts[i - 1]!;
      let hi: number = cuts[i]!;
      if (
        f(lo) * f(hi) >= 0 ||
        Math.abs(f(lo)) <= tolerance ||
        Math.abs(f(hi)) <= tolerance
      )
        continue;
      const sign: number = Math.sign(f(lo));
      for (let k: number = 0; k < 58; k++) {
        const t: number = (lo + hi) / 2;
        if (Math.sign(f(t)) === sign) lo = t;
        else hi = t;
      }
      put((lo + hi) / 2);
    }
    return result.sort((u: number, v: number): number => u - v);
  }

  /**
   * Sample one declared closed polynomial without leaking a local refusal
   * downstream. An admitted curve retains its exact name and complete phase
   * period. A failed millimetre cubic retains its actual dense first endpoint
   * as construction only; an absent or untrusted physical endpoint produces
   * empty construction. Failed metadata is never evaluated again to obtain a
   * period or geometry.
   */
  export function sampleContourRing64(
    curve: IAutoMovieCubicBezierCurve64,
    toleranceMm: number,
  ): IAutoMovieSampleContourRing64.IResult {
    const name: string = curve.name;
    try {
      const knots: IAutoMovieContourLoftCurves64.IKnot[] = AutoMovieEngineContourLoftCurves64.tessellate(
        curve,
        toleranceMm,
      );
      const points: AutoMovieVector3Tuple[] = knots.map(
        (knot: IAutoMovieContourLoftCurves64.IKnot): AutoMovieVector3Tuple =>
          knot.p,
      );
      const period: number = curve.phaseIntervals.reduce(
        (sum: number, width: number): number => sum + width,
        0,
      );
      let unsupported: string | undefined;
      try {
        if (
          !AutoMovieEngineContourLoftCurves64.hasArea(points) ||
          points.some((point: AutoMovieVector3Tuple, i: number): boolean =>
            point.every(
              (value: number, axis: number): boolean =>
                value === points[(i + 1) % points.length][axis],
            ),
          )
        )
          unsupported =
            "Generating closed curve has no noncollapsed two-dimensional sampled boundary";
      } catch (failure: unknown) {
        unsupported = `Generating curve rank unresolved: ${failure instanceof Error ? failure.message : String(failure)}`;
      }
      return {
        name,
        knots,
        period,
        ...(unsupported === undefined ? {} : { unsupported }),
      };
    } catch (failure: unknown) {
      const endpoint: Readonly<AutoMovieVector3Tuple> | undefined =
        curve.type === "cubicBezier" && curve.unit === "mm"
          ? curve.spans[0]?.[0]
          : undefined;
      const knots: IAutoMovieContourLoftCurves64.IKnot[] =
        endpoint !== undefined && endpoint.length === 3
          ? [{ p: [endpoint[0], endpoint[1], endpoint[2]], phase: 0 }]
          : [];
      return {
        name,
        knots,
        period: 0,
        unsupported: `Generating curve representation unresolved: ${failure instanceof Error ? failure.message : String(failure)}`,
      };
    }
  }

  /**
   * Split a retained source restriction at its declared interior phase and
   * repartition both children under the same finite-segment chord bound. A
   * parent's bound need not hold against a child's different chord, even for a
   * straight geometric trace. The shared point is the Bernstein split endpoint,
   * never its proxy chord point. Ancestry depth and phase limits are inherited
   * without resetting subdivision. Already qualified explicit children need no
   * additional adaptive work, even if their exact restriction increases
   * ancestry beyond the adaptive depth limit.
   */
  export function splitContourLeaf64(
    source: IAutoMovieContourLoftCurves64.ILeaf,
    phase: number,
    toleranceMm: number,
  ): IAutoMovieSplitContourLeaf64.IResult {
    if (phase <= source.start || phase >= source.end)
      throw new Error("A source slit needs a strict interior generating phase");
    const parameter: number =
      (phase - source.start) / (source.end - source.start);
    if (parameter <= 0 || parameter >= 1)
      throw new Error("Interior source slit parameter is not representable");
    const halves: [AutoMovieVector3Tuple[], AutoMovieVector3Tuple[]] = AutoMovieEngineBernsteinSubdivision64.split(
      AutoMovieEngineContourLoftCurves64.controls(source),
      parameter,
    );
    const depth: number = source.depth + 1;
    const before: IAutoMovieContourLoftCurves64.ILeaf[] = AutoMovieEngineContourLoftCurves64.partition(
      { net: halves[0], start: source.start, end: phase, depth },
      toleranceMm,
    );
    const after: IAutoMovieContourLoftCurves64.ILeaf[] = AutoMovieEngineContourLoftCurves64.partition(
      { net: halves[1], start: phase, end: source.end, depth },
      toleranceMm,
    );
    return {
      point: AutoMovieEngineCurveMath64.clone(halves[0][3]),
      before,
      after,
    };
  }

  /**
   * Materialize the original contour kernel into its existing memory result.
   * Source-free coefficients and declared incidence retain their original
   * ordering. Normals use the original face/corner reduction, with no
   * source-normal fallback.
   */
  export function tessellateContourLoft64(
    input: IAutoMovieContourLoft64,
  ): IAutoMovieContourLoft64.IResult {
    const vertices: Readonly<AutoMovieVector3Tuple>[] = [],
      triangles: [number, number, number][] = [];
    const sources: [
      string,
      readonly Readonly<AutoMovieVector3Tuple>[],
      number[],
    ][] = [];
    const sink: IAutoMovieContourLoftSink64 = {
      vertex: (index: number, pointMm: Readonly<AutoMovieVector3Tuple>): void => {
        if (index !== vertices.length)
          throw new Error("Contour vertex order differs from its memory sink");
        vertices.push(pointMm);
      },
      triangle: (a: number, b: number, c: number): void => {
        triangles.push([a, b, c]);
      },
      construction: (
        id: string,
        pointsMm: readonly Readonly<AutoMovieVector3Tuple>[],
        phase: (pointMm: Readonly<AutoMovieVector3Tuple>) => number,
      ): void => {
        sources.push([id, pointsMm, pointsMm.map(phase)]);
      },
    };
    const generated: IAutoMovieContourLoftEmission64 =
      generateContourLoft64(input, sink);
    const normals: number[] = computeContourNormals64(vertices, triangles);
    return {
      primitiveRanges: generated.primitiveRanges,
      interactionObservations: generated.interactionObservations,
      stripObservations: generated.stripObservations,
      mesh: {
        positions: vertices.flatMap(
          (point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple =>
            AutoMovieEngineCurveMath64.scale(point, 0.001),
        ),
        indices: triangles.flat(),
        normals,
        uvs: null,
        skin: null,
      },
      construction: sources.map(
        ([id, points, phases]: [
          string,
          readonly Readonly<AutoMovieVector3Tuple>[],
          number[],
        ]): IAutoMovieContourLoft64.IResult["construction"][number] => ({
          id,
          closed: true,
          points: points.map(
            (point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple =>
              AutoMovieEngineCurveMath64.scale(point, 0.001),
          ),
          phases,
        }),
      ),
      unresolved: generated.unresolved,
    };
  }

  /**
   * Build an indexed strip from saved contour rings and their declared walks.
   *
   * Each ring lies at a finite Y station in world millimetres and has positive
   * projected XZ winding. Each pair advances both rings once with P and Q steps
   * from in-range safe integer vertex ordinals and increasing stations. P emits
   * (P_i,Q_j,P_next) and Q emits (Q_next,P_i,Q_j). An ordinary exterior slab
   * winds outward with these orders.
   *
   * Mesh positions and closed construction rings are in metres. Each retained
   * face has a finite positive area in square millimetres. The pair counts
   * omitted faces and reports retained area and its absolute discrepancy from
   * the nonnegative optimizer objective. Incidence warnings preserve retained
   * faces. Unresolved vertex normals are zero with a diagnostic. The
   * diagnostics qualify path arithmetic and incidence. The caller owns
   * optimizer correctness, source fidelity and geometric embedding.
   *
   * @throws Error for invalid rings or walks, or if a pair's retained areas
   *   overflow when summed.
   */
  export function tessellateContourPath64(
    input: IAutoMovieTessellateContourPath64.IInput,
  ): IAutoMovieTessellateContourPath64.IResult {
    if (!input.topologyDomain.trim())
      throw new Error("A generated physical identity domain is required");
    const polygons: Map<string, (typeof input.polygons)[number]> = new Map();
    for (const polygon of input.polygons) {
      if (!polygon.id || polygons.has(polygon.id) || polygon.pointsMm.length < 3)
        throw new Error("Unique Y-plane polygons are required");
      for (const point of polygon.pointsMm)
        if (point[1] !== polygon.stationMm)
          throw new Error("Unique Y-plane polygons are required");

      // Only the sign of twice the projected area is needed. Keep the
      // products in the saved coordinates so that neither translating the
      // ring nor rounding its area can change its admitted winding.
      const products: [number, number][] = [];
      for (const [i, point] of polygon.pointsMm.entries()) {
        const next: Readonly<AutoMovieVector3Tuple> =
          polygon.pointsMm[(i + 1) % polygon.pointsMm.length]!;
        if (point[0] === next[0] && point[2] === next[2])
          throw new Error("A polygon has a collapsed boundary edge");
        products.push([point[0], next[2]], [-next[0], point[2]]);
      }
      if (binary64SumProductsSign(products) !== 1)
        throw new Error("Polygons require a common positive projected XZ order");
      polygons.set(polygon.id, polygon);
    }
    const pairIds: Set<string> = new Set();
    for (const pair of input.pairs) {
      const p: (typeof input.polygons)[number] | undefined = polygons.get(
        pair.pId,
      ),
        q: (typeof input.polygons)[number] | undefined = polygons.get(pair.qId);
      if (
        !pair.id ||
        pairIds.has(pair.id) ||
        !p ||
        !q ||
        p.stationMm >= q.stationMm ||
        pair.startP < 0 ||
        pair.startP >= p.pointsMm.length ||
        pair.startQ < 0 ||
        pair.startQ >= q.pointsMm.length ||
        /[^PQ]/.test(pair.steps) ||
        pair.steps.length !== p.pointsMm.length + q.pointsMm.length ||
        [...pair.steps].filter((step: string): boolean => step === "P").length !==
          p.pointsMm.length ||
        pair.objectiveAreaMm2 < 0
      )
        throw new Error(
          "A complete path must advance each saved boundary exactly once",
        );
      pairIds.add(pair.id);
    }
    const mesh: IAutoMovieMesh = {
      positions: [],
      indices: [],
      normals: [],
      uvs: null,
      skin: null,
      physicalVertices: { sources: [], vertices: [] },
    };
    const offsets: Map<string, number> = new Map(),
      construction: IAutoMovieTessellateContourPath64.IConstructionPolygon[] = [];
    for (const polygon of input.polygons) {
      offsets.set(polygon.id, mesh.positions.length / 3);
      const points: [number, number, number][] = polygon.pointsMm.map(
        (point: Readonly<AutoMovieVector3Tuple>): [number, number, number] => [
          point[0] * 0.001,
          point[1] * 0.001,
          point[2] * 0.001,
        ],
      );
      for (const point of points) {
        const id: number = mesh.positions.length / 3;
        mesh.positions.push(...point);
        mesh.normals!.push(0, 0, 0);
        mesh.physicalVertices!.sources.push({
          domain: input.topologyDomain,
          id,
        });
        mesh.physicalVertices!.vertices.push(id);
      }
      construction.push({ id: polygon.id, points: [...points, points[0]!] });
    }
    const reports: IAutoMovieTessellateContourPath64.IPairResult[] = [];
    const edges: Map<string, ITessellateContourPath64EdgesEntry> = new Map(),
      faces: Set<string> = new Set(),
      diagnostics: string[] = [];
    for (const pair of input.pairs) {
      const p: (typeof input.polygons)[number] = polygons.get(pair.pId)!,
        q: (typeof input.polygons)[number] = polygons.get(pair.qId)!;
      const po: number = offsets.get(pair.pId)!,
        qo: number = offsets.get(pair.qId)!;
      const report: IAutoMovieTessellateContourPath64.IPairResult = {
        id: pair.id,
        firstTriangle: mesh.indices!.length / 3,
        triangles: 0,
        omittedTriangles: 0,
        areaMm2: 0,
        objectiveDiscrepancyMm2: 0,
        diagnostics: [],
      };
      let i: number = pair.startP,
        j: number = pair.startQ;
      for (const step of pair.steps) {
        const ids: [number, number, number] =
          step === "P"
            ? [po + i, qo + j, po + ((i + 1) % p.pointsMm.length)]
            : [qo + ((j + 1) % q.pointsMm.length), po + i, qo + j];
        if (step === "P") i = (i + 1) % p.pointsMm.length;
        else j = (j + 1) % q.pointsMm.length;
        const a: number[] = mesh.positions.slice(3 * ids[0], 3 * ids[0] + 3),
          b: number[] = mesh.positions.slice(3 * ids[1], 3 * ids[1] + 3),
          c: number[] = mesh.positions.slice(3 * ids[2], 3 * ids[2] + 3);
        const u: number[] = b.map((x: number, k: number): number => x - a[k]!),
          v: number[] = c.map((x: number, k: number): number => x - a[k]!);
        const products: number[] = [
          u[1]! * v[2]!,
          u[2]! * v[1]!,
          u[2]! * v[0]!,
          u[0]! * v[2]!,
          u[0]! * v[1]!,
          u[1]! * v[0]!,
        ];
        const normal: number[] = [
          products[0]! - products[1]!,
          products[2]! - products[3]!,
          products[4]! - products[5]!,
        ];
        // The norm is twice the area in square metres.
        const areaMm2: number = Math.hypot(...normal) * 500_000;
        // Detects overflow of this code's own edges, products and area, not an
        // invalid input, before opposite infinities can meet.
        if (
          u.some(AutoMovieEngineMath.overflowsBinary64) ||
          v.some(AutoMovieEngineMath.overflowsBinary64) ||
          products.some(AutoMovieEngineMath.overflowsBinary64) ||
          areaMm2 === Infinity ||
          areaMm2 === 0
        ) {
          report.omittedTriangles++;
          continue;
        }
        const pairAreaMm2: number = report.areaMm2 + areaMm2;
        // Detects overflow of this code's own area sum, not an invalid input.
        if (pairAreaMm2 === Infinity)
          throw new Error(`Contour pair "${pair.id}" area must remain finite`);
        report.areaMm2 = pairAreaMm2;
        mesh.indices!.push(...ids);
        report.triangles++;
        for (const id of ids)
          for (let k: number = 0; k < 3; k++)
            mesh.normals![3 * id + k] += normal[k]!;
        const face: string = [...ids]
          .sort((a: number, b: number): number => a - b)
          .join(":");
        if (faces.has(face)) report.diagnostics.push("Repeated generated face");
        faces.add(face);
        for (let k: number = 0; k < 3; k++) {
          const a: number = ids[k]!,
            b: number = ids[(k + 1) % 3]!,
            key: string = a < b ? `${a}:${b}` : `${b}:${a}`;
          const edge: ITessellateContourPath64Edge = edges.get(key) ?? {
            uses: 0,
            orientation: 0,
          };
          edge.uses++;
          edge.orientation += a < b ? 1 : -1;
          edges.set(key, edge);
        }
      }
      report.objectiveDiscrepancyMm2 = Math.abs(
        report.areaMm2 - pair.objectiveAreaMm2,
      );
      if (report.omittedTriangles)
        report.diagnostics.push(
          "Unrepresentable or collapsed generated triangles omitted",
        );
      reports.push(report);
    }
    for (let i: number = 0; i < mesh.normals!.length; i += 3) {
      const length: number = Math.hypot(
        mesh.normals![i]!,
        mesh.normals![i + 1]!,
        mesh.normals![i + 2]!,
      );
      // The upper bound detects overflow of this code's own normal sum, not an
      // invalid input.
      if (length > 0 && length !== Infinity)
        for (let k: number = 0; k < 3; k++) mesh.normals![i + k] /= length;
      else {
        mesh.normals![i] = 0;
        mesh.normals![i + 1] = 0;
        mesh.normals![i + 2] = 0;
        diagnostics.push(`Unresolved generated normal at vertex ${i / 3}`);
      }
    }
    const badEdges: number = [...edges.values()].filter(
      (edge: { uses: number; orientation: number }): boolean =>
        edge.uses > 2 || (edge.uses === 2 && edge.orientation !== 0),
    ).length;
    if (badEdges)
      diagnostics.push(
        `${badEdges} generated edges have unqualified oriented incidence`,
      );
    diagnostics.push(
      "Open pilot slab boundaries retained; polygon simplicity, self-intersection, source fidelity and optimizer correctness are not certified",
    );
    return { mesh, construction, pairs: reports, diagnostics };
  }

  /**
   * Emit a periodic triangle strip between two area-spanning walks.
   *
   * Choose the first seam on its exterior and the second at its nearest
   * existing knot. Among fixed-seam candidates the search minimizes total
   * triangle area. Separate identities can distinguish the two sides of a
   * doubled branch slit. The observer reports sheet qualification independently
   * from emitted geometry. If no candidate qualifies, finite positive-area
   * tiles can remain available with diagnostics. Supply work observation to
   * measure elapsed time. Slit identities remain separate even when their
   * points coincide.
   */
  export function tessellateContourStrip64(
    rawA: AutoMovieVector3Tuple[],
    rawB: AutoMovieVector3Tuple[],
    emit: (
      a: AutoMovieVector3Tuple,
      b: AutoMovieVector3Tuple,
      c: AutoMovieVector3Tuple,
    ) => void,
    identity?: (point: AutoMovieVector3Tuple) => string | undefined,
    observe?: (observation: IAutoMovieObservation) => void,
    observeWork: boolean = false,
  ): void {
    const started: number | null = observeWork ? performance.now() : null;
    let dpCalls: number = 0,
      expandedConflicts: number = 0,
      peakQueue: number = 0;
    const diagnostics: Set<string> = new Set();
    for (const ring of [rawA, rawB])
      if (!AutoMovieEngineContourLoftCurves64.hasArea(ring))
        throw new Error("A contour strip needs two area-spanning boundaries");
    const a: AutoMovieVector3Tuple[] =
      AutoMovieEngineContourLoftCurves64.exterior(rawA);
    let offset: number = 0;
    let best: number = Infinity;
    rawB.forEach((p: AutoMovieVector3Tuple, i: number): void => {
      const d: number = Math.hypot(
        p[0] - a[0][0],
        p[1] - a[0][1],
        p[2] - a[0][2],
      );
      if (d < best) {
        best = d;
        offset = i;
      }
    });
    const b: AutoMovieVector3Tuple[] = [
      ...rawB.slice(offset),
      ...rawB.slice(0, offset),
    ];
    const n: number = a.length;
    const m: number = b.length;
    const stride: number = m + 1;
    function area(
      p: AutoMovieVector3Tuple,
      q: AutoMovieVector3Tuple,
      r: AutoMovieVector3Tuple,
    ): number {
      const u: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.sub(q, p);
      const v: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.sub(r, p);
      const value: number =
        Math.hypot(
          u[1] * v[2] - u[2] * v[1],
          u[2] * v[0] - u[0] * v[2],
          u[0] * v[1] - u[1] * v[0],
        ) / 2;
      return value;
    }
    const areas: Float64Array = new Float64Array((n + 1) * stride * 2).fill(
      Infinity,
    );
    for (let i: number = 0; i <= n; i++)
      for (let j: number = 0; j <= m; j++) {
        if (i < n) {
          const value: number = area(a[i], a[(i + 1) % n], b[j % m]);
          if (value >= 0) areas[(i * stride + j) * 2] = value;
        }
        if (j < m) {
          const value: number = area(a[i % n], b[(j + 1) % m], b[j]);
          if (value >= 0) areas[(i * stride + j) * 2 + 1] = value;
        }
      }
    interface Path {
      tiles: [
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
      ][];
      steps: number[];
      forbidden: Set<number>;
      score: number;
      serial: number;
    }
    let serial: number = 0;
    function solve(forbidden: Set<number>): Path | undefined {
      dpCalls++;
      const cost: Float64Array = new Float64Array((n + 1) * stride * 4).fill(
        Infinity,
      );
      const way: Uint8Array = new Uint8Array(cost.length);
      cost[0] = 0;
      for (let i: number = 0; i <= n; i++)
        for (let j: number = 0; j <= m; j++) {
          for (let flags: number = 0; flags < 4; flags++) {
            const current: number = cost[(i * stride + j) * 4 + flags];
            for (const direction of [1, 2] as const) {
              if (direction === 1 ? i === n : j === m) continue;
              const step: number = (i * stride + j) * 2 + direction - 1;
              if (forbidden.has(step)) continue;
              const next: number =
                flags |
                (direction === 1
                  ? j > 0 && j < m
                    ? 1
                    : 0
                  : i > 0 && i < n
                    ? 2
                    : 0);
              const cell: number =
                ((i + (direction === 1 ? 1 : 0)) * stride +
                  j +
                  (direction === 2 ? 1 : 0)) *
                  4 +
                next;
              const candidate: number = current + areas[step];
              if (
                candidate < cost[cell] ||
                (candidate === cost[cell] &&
                  direction === 1 &&
                  way[cell] % 2 === 0)
              ) {
                cost[cell] = candidate;
                way[cell] = flags * 2 + direction;
              }
            }
          }
        }
      let i: number = n;
      let j: number = m;
      let flags: number = 3;
      const score: number = cost[(n * stride + m) * 4 + flags];
      const tiles: [
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
      ][] = [];
      const steps: number[] = [];
      while (i || j) {
        const predecessor: number = way[(i * stride + j) * 4 + flags];
        if (!predecessor)
          throw new Error("Periodic contour predecessor is unresolved");
        flags = Math.floor((predecessor - 1) / 2);
        if (predecessor % 2 === 1) {
          steps.push(((i - 1) * stride + j) * 2);
          tiles.push([a[(i - 1) % n], a[i % n], b[j % m]]);
          i--;
        } else {
          steps.push((i * stride + j - 1) * 2 + 1);
          tiles.push([a[i % n], b[j % m], b[(j - 1) % m]]);
          j--;
        }
      }
      return { tiles, steps, forbidden, score, serial: serial++ };
    }
    const nodes: Map<string | AutoMovieVector3Tuple, number> = new Map();
    const representatives: Map<number, AutoMovieVector3Tuple> = new Map();
    function node(p: AutoMovieVector3Tuple): number {
      const key: string | AutoMovieVector3Tuple | undefined =
        identity === undefined ? p : identity(p);
      if (key === undefined)
        throw new Error("A contour tile lacks its declared sheet identity");
      if (!nodes.has(key)) nodes.set(key, nodes.size);
      const id: number = nodes.get(key)!;
      const previous: AutoMovieVector3Tuple | undefined = representatives.get(
        id,
      );
      if (
        previous !== undefined &&
        previous.some((x: number, k: number): boolean => x !== p[k])
      )
        throw new Error(
          "One contour sheet identity has conflicting physical points",
        );
      representatives.set(id, p);
      return id;
    }
    function edgeKey(p: number, q: number): string {
      return p < q ? `${p},${q}` : `${q},${p}`;
    }
    const boundaries: Map<string, ITessellateContourStrip64BoundariesEntry> =
      new Map();
    const boundaryProblems: string[] = [];
    for (const [ring, orientation] of [
      [a, 1],
      [b, -1],
    ] as [AutoMovieVector3Tuple[], number][])
      ring.forEach((p: AutoMovieVector3Tuple, k: number): void => {
        const next: AutoMovieVector3Tuple = ring[(k + 1) % ring.length];
        const u: number = node(p),
          v: number = node(next);
        if (p.every((x: number, axis: number): boolean => x === next[axis]))
          boundaryProblems.push(
            "The supplied contour walk has a zero-length physical edge; distinct sheet identities remain separate",
          );
        if (u === v) return;
        const key: string = edgeKey(u, v);
        if (!boundaries.has(key))
          boundaries.set(key, { uses: 0, orientation: 0 });
        const edge: ITessellateContourStrip64Edge = boundaries.get(key)!;
        edge.uses++;
        edge.orientation += orientation * (u < v ? 1 : -1);
      });
    const boundaryVertices: Set<number> = new Set();
    for (const [key, boundary] of boundaries) {
      if (
        boundary.uses !== 1 &&
        !(boundary.uses === 2 && boundary.orientation === 0)
      )
        boundaryProblems.push(
          "The supplied contour walk has unqualified boundary incidence",
        );
      if (boundary.uses === 1)
        for (const id of key.split(",").map(Number)) boundaryVertices.add(id);
    }
    let conflict: number[] = [];
    function admit(path: Path): void {
      const tiles: Path["tiles"] = path.tiles;
      function fail(rows: number[], reason: string): never {
        conflict = [
          ...new Set(rows.map((row: number): number => path.steps[row])),
        ].sort((a: number, b: number): number => a - b);
        throw new Error(reason);
      }
      const faces: Map<string, number> = new Map();
      const edges: Map<string, ITessellateContourStrip64EdgesEntry> = new Map();
      const links: Map<number, Map<number, Set<number>>> = new Map();
      for (let ti: number = 0; ti < tiles.length; ti++) {
        const tile: Path["tiles"][number] = tiles[ti];
        const ids: number[] = tile.map(node);
        const face: string = [...ids]
          .sort((p: number, q: number): number => p - q)
          .join(",");
        const measure: number = area(...tile);
        if (new Set(ids).size !== 3 || measure <= 0)
          fail([ti], "A contour tiling has a repeated or unresolved-area face");
        const previous: number | undefined = faces.get(face);
        if (previous !== undefined)
          fail([previous, ti], "A contour tiling repeats a sheet face");
        faces.set(face, ti);
        for (let k: number = 0; k < 3; k++) {
          const p: number = ids[k],
            q: number = ids[(k + 1) % 3],
            r: number = ids[(k + 2) % 3];
          const key: string = edgeKey(p, q);
          if (!edges.has(key))
            edges.set(key, { uses: 0, orientation: 0, rows: [] });
          const edge: ITessellateContourStrip64EdgeShape = edges.get(key)!;
          edge.uses++;
          edge.orientation += p < q ? 1 : -1;
          edge.rows.push(ti);
          if (!links.has(p)) links.set(p, new Map());
          const link: Map<number, Set<number>> = links.get(p)!;
          if (!link.has(q)) link.set(q, new Set());
          if (!link.has(r)) link.set(r, new Set());
          link.get(q)!.add(r);
          link.get(r)!.add(q);
        }
      }
      for (const [key, edge] of edges) {
        const boundary: ITessellateContourStrip64Boundary | undefined =
          boundaries.get(key);
        const exterior: boolean = boundary?.uses === 1;
        const expected: number = exterior ? 1 : 2;
        if (edge.uses > expected)
          fail(
            edge.rows.slice(0, expected + 1),
            "A contour tiling repeats a sheet edge",
          );
        if (
          edge.uses !== expected ||
          edge.orientation !== (exterior ? boundary!.orientation : 0)
        )
          fail(
            edge.uses === expected
              ? edge.rows
              : tiles.map((_: unknown, i: number): number => i),
            "A contour tiling leaves an unpaired oriented sheet edge",
          );
      }
      for (const key of boundaries.keys())
        if (!edges.has(key))
          fail(
            tiles.map((_: unknown, i: number): number => i),
            "A contour walk has unsupported boundary incidence",
          );
      for (const [vertex, link] of links) {
        const first: number = link.keys().next().value!;
        const seen: Set<number> = new Set([first]),
          queue: number[] = [first];
        for (let k: number = 0; k < queue.length; k++)
          for (const next of link.get(queue[k])!)
            if (!seen.has(next)) {
              seen.add(next);
              queue.push(next);
            }
        const ends: number = [...link.values()].filter(
          (neighbors: Set<number>): boolean => neighbors.size === 1,
        ).length;
        if (
          seen.size !== link.size ||
          [...link.values()].some(
            (neighbors: Set<number>): boolean =>
              neighbors.size < 1 || neighbors.size > 2,
          ) ||
          ends !== (boundaryVertices.has(vertex) ? 2 : 0)
        )
          fail(
            tiles.map((_: unknown, i: number): number => i),
            "A contour tiling pinches its sheet vertex link",
          );
      }
    }
    const heap: Path[] = [];
    function before(a: Path, b: Path): boolean {
      return a.score < b.score || (a.score === b.score && a.serial < b.serial);
    }
    function push(path: Path): void {
      heap.push(path);
      let at: number = heap.length - 1;
      peakQueue = Math.max(peakQueue, heap.length);
      while (at > 0) {
        const parent: number = Math.floor((at - 1) / 2);
        if (!before(heap[at], heap[parent])) break;
        [heap[at], heap[parent]] = [heap[parent], heap[at]];
        at = parent;
      }
    }
    function pop(): Path {
      const first: Path = heap[0],
        last: Path = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let at: number = 0;
        while (at * 2 + 1 < heap.length) {
          let child: number = at * 2 + 1;
          if (child + 1 < heap.length && before(heap[child + 1], heap[child]))
            child++;
          if (!before(heap[child], heap[at])) break;
          [heap[at], heap[child]] = [heap[child], heap[at]];
          at = child;
        }
      }
      return first;
    }
    const initial: Path | undefined = solve(new Set());
    if (initial === undefined)
      throw new Error("No finite-area periodic contour path exists");
    function publish(path: Path, qualified: boolean): void {
      const finite: Path["tiles"] = path.tiles.filter(
        (_: Path["tiles"][number], i: number): boolean =>
          areas[path.steps[i]] > 0,
      );
      if (finite.length === 0)
        throw new Error("No positive-area contour primitive exists");
      const omitted: number = path.tiles.length - finite.length;
      if (omitted)
        diagnostics.add(
          `Zero-area contour primitive count omitted: ${omitted}; retained tile count: ${finite.length}`,
        );
      for (const tile of finite) emit(...tile);
      observe?.({
        n,
        m,
        dpCalls,
        expandedConflicts,
        peakQueue,
        elapsedMs: started === null ? null : performance.now() - started,
        qualified: qualified && omitted === 0,
        diagnostics: [...diagnostics],
      });
    }
    if (boundaryProblems.length) {
      for (const reason of boundaryProblems) diagnostics.add(reason);
      diagnostics.add("Candidate retained without a manifold boundary claim");
      publish(initial, false);
      return;
    }
    push(initial);
    const visited: Set<string> = new Set([""]);
    while (heap.length) {
      const path: Path = pop();
      conflict = [];
      let failure: Error | undefined;
      try {
        admit(path);
      } catch (error: unknown) {
        failure =
          error instanceof Error
            ? error
            : new Error(String(error), { cause: error });
      }
      if (failure === undefined) {
        publish(path, true);
        return;
      }
      expandedConflicts++;
      diagnostics.add(`Rejected search candidate: ${failure.message}`);
      if (!conflict.length) throw failure;
      for (const step of conflict) {
        const forbidden: Set<number> = new Set([...path.forbidden, step]);
        const key: string = [...forbidden]
          .sort((a: number, b: number): number => a - b)
          .join(",");
        if (visited.has(key)) continue;
        visited.add(key);
        const next: Path | undefined = solve(forbidden);
        if (next !== undefined) push(next);
      }
    }
    diagnostics.add(
      "No qualified periodic path exists; the candidate remains displayable and unqualified",
    );
    publish(initial, false);
  }

  /**
   * Tessellate a fixed parametric atlas using shared canonical boundary
   * samples.
   *
   * Supply integer lattice counts in [1, 128], finite chart positions and first
   * partials in millimetres, and four directed edges in bottom, right, top and
   * left order. Output positions use metres. Nonlinear restrictions supply
   * paired parameterize and localize callbacks. Chart requests keep their exact
   * phase keys and original local addresses.
   *
   * A callback failure omits its chart and releases its partial output and
   * vertex budget. Boundary planning discards requests supplied only by failed
   * charts. A conflict between finite boundary points omits the incident
   * charts. Shared positions can carry separate chart normal fans. An authored
   * finite limiting normal can resolve a zero cross product and is counted
   * separately. Keep chart and boundary owners immutable during the call.
   */
  export function tessellateParametricAtlas64(
    props: IAutoMovieTessellateParametricAtlas64.IProps,
  ): IAutoMovieTessellateParametricAtlas64.IResult {
    if (
      !props.domain.trim() ||
      props.maxVertices <= 0 ||
      props.patches.length > 4096
    )
      throw new Error(
        "A bounded parametric atlas and topology domain are required",
      );
    type Patch = (typeof props.patches)[number];
    type Phase = IAutoMovieCanonicalBoundaryPhase64;
    type PhaseRequest = { phase: Phase; owners: Set<string> };
    type UV = [number, number];
    type BoundarySample = { key: string; point: AutoMovieVector3Tuple };
    const names: Set<string> = new Set();
    for (const patch of props.patches) {
      if (
        !patch.id.trim() ||
        names.has(patch.id) ||
        patch.edges.length !== 4 ||
        ![patch.stepsU, patch.stepsV].every(
          (n: number): boolean => n >= 1 && n <= 128,
        )
      )
        throw new Error(
          "Unique named charts need four edges and lattice counts in [1,128]",
        );
      names.add(patch.id);
      for (const edge of patch.edges)
        if (
          !edge.authority.trim() ||
          edge.start < 0 ||
          edge.start > 1 ||
          edge.end < 0 ||
          edge.end > 1 ||
          edge.start === edge.end ||
          (edge.parameterize === undefined) !== (edge.localize === undefined)
        )
          throw new Error(
            `${patch.id}: directed restrictions and paired parameter maps required`,
          );
    }
    const requests: Map<string, Map<string, PhaseRequest>> = new Map();
    const originalLocals: Map<
      Patch["edges"][number],
      Map<string, number>
    > = new Map();
    const rejected: Map<string, string[]> = new Map();
    for (const patch of props.patches) {
      try {
        const authored = patch.edges.map((edge, side) => {
          const steps: number = side % 2 === 0 ? patch.stepsU : patch.stepsV;
          if (edge.parameterize === undefined)
            return Array.from({ length: steps + 1 }, (_, index) => {
              const local: number = index / steps;
              return { local, phase: AutoMovieEngineCanonicalBoundary64.phase(edge.start, edge.end, local) };
            });
          const first: Phase = AutoMovieEngineCanonicalBoundary64.phase(0, 1, edge.start);
          const last: Phase = AutoMovieEngineCanonicalBoundary64.phase(0, 1, edge.end);
          const direction: number = edge.end > edge.start ? 1 : -1;
          const parameterize = edge.parameterize;
          let previous: Phase | undefined;
          return Array.from({ length: steps + 1 }, (_, index) => {
            const local: number = index / steps;
            const phase: Phase = parameterize.call(edge, local);
            const afterFirst: number = direction * AutoMovieEngineCanonicalBoundary64.compare(phase, first);
            const beforeLast: number = direction * AutoMovieEngineCanonicalBoundary64.compare(last, phase);
            if (
              afterFirst < 0 ||
              beforeLast < 0 ||
              (index === 0 && afterFirst !== 0) ||
              (index === steps && beforeLast !== 0) ||
              (previous !== undefined &&
                direction * AutoMovieEngineCanonicalBoundary64.compare(phase, previous) <= 0)
            )
              throw new Error(
                "Nonlinear boundary map violates its directed restriction",
              );
            previous = phase;
            return { local, phase };
          });
        });
        patch.edges.forEach((edge, side) => {
          const phases =
            requests.get(edge.authority) ?? new Map<string, PhaseRequest>();
          const locals = originalLocals.get(edge) ?? new Map<string, number>();
          for (const { local, phase } of authored[side]!) {
            locals.set(phase.key, local);
            const owners = phases.get(phase.key)?.owners ?? new Set<string>();
            owners.add(patch.id);
            phases.set(phase.key, { phase, owners });
          }
          originalLocals.set(edge, locals);
          requests.set(edge.authority, phases);
        });
      } catch (error) {
        rejected.set(patch.id, [
          error instanceof Error ? error.message : String(error),
        ]);
      }
    }
    const mesh: IAutoMovieMesh = {
      positions: [],
      normals: [],
      uvs: [],
      indices: [],
      skin: null,
      physicalVertices: { sources: [], vertices: [] },
    };
    const physical: Map<string, ITessellateParametricAtlas64PhysicalEntry> =
      new Map();
    const counts: ITessellateParametricAtlas64Counts = {
      patches: 0,
      omittedPatches: 0,
      vertices: 0,
      triangles: 0,
      singularNormals: 0,
      limitingNormals: 0,
      zeroAreaTriangles: 0,
    };
    const diagnostics: string[] = [
      "Parametric lattice: field approximation, G1 continuity, immersion and intersection freedom remain unqualified",
    ];
    const retainedPatches: string[] = [];
    const schedules: Map<string, Phase[]> = new Map(
      [...requests].map(
        ([id, values]: [string, Map<string, PhaseRequest>]): [
          string,
          Phase[],
        ] => [
          id,
          Array.from(values.values(), ({ phase }) => phase).sort(AutoMovieEngineCanonicalBoundary64.compare),
        ],
      ),
    );
    const canonical: Map<string, AutoMovieVector3Tuple> = new Map();
    const conflicts: Set<string> = new Set();
    const incidents: Map<string, Set<string>> = new Map();

    interface IPlansEntryItemItem {
      t: number;
      phase: Phase;
      sample: BoundarySample;
    }
    const plans: Map<string, IPlansEntryItemItem[][]> = new Map();
    for (const patch of props.patches) {
      if (rejected.has(patch.id)) continue;
      try {
        interface ISideItem {
          t: number;
          phase: Phase;
          sample: BoundarySample;
        }
        const sides: ISideItem[][] = patch.edges.map(
          (
            edge: Patch["edges"][number],
            sideIndex: number,
          ): { t: number; phase: Phase; sample: BoundarySample }[] => {
            const low: Phase = AutoMovieEngineCanonicalBoundary64.phase(0, 1, Math.min(edge.start, edge.end)),
              high: Phase = AutoMovieEngineCanonicalBoundary64.phase(0, 1, Math.max(edge.start, edge.end));
            const phases: Phase[] = schedules
              .get(edge.authority)!
              .filter(
                (q: Phase): boolean =>
                  AutoMovieEngineCanonicalBoundary64.compare(q, low) >= 0 && AutoMovieEngineCanonicalBoundary64.compare(q, high) <= 0,
              );
            if (edge.start > edge.end) phases.reverse();

            interface IPlanItem {
              t: number;
              phase: Phase;
              sample: BoundarySample;
            }
            const plan: IPlanItem[] = phases.map(
              (
                phase: Phase,
              ): { t: number; phase: Phase; sample: BoundarySample } => {
                const { key, point }: BoundarySample = edge.sample(phase);
                if (!key.trim())
                  throw new Error("A named canonical point is required");
                const sample: BoundarySample = { key, point: AutoMovieEngineCurveMath64.clone(point) };
                const own: number | undefined = originalLocals
                  .get(edge)!
                  .get(phase.key);
                const t: number =
                  own ??
                  (edge.localize === undefined
                    ? AutoMovieEngineCanonicalBoundary64.local(edge.start, edge.end, phase)
                    : edge.localize(phase));
                if (t < 0 || t > 1)
                  throw new Error(
                    "Boundary inverse leaves its local restriction",
                  );
                return { t, phase, sample };
              },
            );
            for (let index: number = 1; index < plan.length; ++index) {
              const previous: (typeof plan)[number] = plan[index - 1]!,
                current: (typeof plan)[number] = plan[index]!;
              if (current.t <= previous.t)
                throw new Error(
                  `Boundary inverse does not preserve the scheduled direction: ${JSON.stringify({ authority: edge.authority, side: sideIndex, start: edge.start, end: edge.end, previous: { phase: previous.phase, local: previous.t, authored: originalLocals.get(edge)!.has(previous.phase.key) }, current: { phase: current.phase, local: current.t, authored: originalLocals.get(edge)!.has(current.phase.key) } })}`,
                );
            }
            return plan;
          },
        );
        plans.set(patch.id, sides);
      } catch (error) {
        rejected.set(patch.id, [
          error instanceof Error ? error.message : String(error),
        ]);
      }
    }
    for (const patch of props.patches) {
      const sides = plans.get(patch.id);
      if (sides === undefined) continue;
      if (rejected.size !== 0)
        for (let i: number = 0; i < sides.length; i++) {
          const byKey = requests.get(patch.edges[i]!.authority)!;
          sides[i] = sides[i]!.filter(({ phase }) => {
            for (const owner of byKey.get(phase.key)!.owners)
              if (!rejected.has(owner)) return true;
            return false;
          });
        }
      for (const side of sides)
        for (const { sample } of side) {
          const previous: AutoMovieVector3Tuple | undefined = canonical.get(
            sample.key,
          );
          if (previous === undefined) canonical.set(sample.key, sample.point);
          else if (previous.some((value, axis) => value !== sample.point[axis]))
            conflicts.add(sample.key);
          const owners: Set<string> = incidents.get(sample.key) ?? new Set();
          owners.add(patch.id);
          incidents.set(sample.key, owners);
        }
    }
    for (const key of conflicts)
      for (const id of incidents.get(key) ?? []) {
        const messages: string[] = rejected.get(id) ?? [];
        messages.push(`Inconsistent canonical point ${key}`);
        rejected.set(id, messages);
      }
    for (const patch of props.patches) {
      const rejection: string[] | undefined = rejected.get(patch.id);
      if (rejection !== undefined) {
        ++counts.omittedPatches;
        diagnostics.push(`${patch.id}: ${rejection.join("; ")}`);
        continue;
      }
      const checkpoint = { ...counts };
      const physicalStart: number = mesh.physicalVertices!.sources.length;
      const addedPhysical: string[] = [];
      try {
        interface ITessellateParametricAtlas64SideItem {
          t: number;
          phase: Phase;
          sample: BoundarySample;
        }
        const sides: ITessellateParametricAtlas64SideItem[][] = plans.get(
          patch.id,
        )!;
        const local: Map<string, number> = new Map();
        const polygon: UV[][] = [];
        for (let y: number = 0; y < patch.stepsV; ++y)
          for (let x: number = 0; x < patch.stepsU; ++x) {
            const u0: number = x / patch.stepsU,
              u1: number = (x + 1) / patch.stepsU;
            const v0: number = y / patch.stepsV,
              v1: number = (y + 1) / patch.stepsV;
            const vertices: UV[] = [[u0, v0]];
            if (y === 0)
              vertices.push(
                ...sides[0]!
                  .filter((q: { t: number }): boolean => q.t > u0 && q.t < u1)
                  .map((q: { t: number }): UV => [q.t, v0]),
              );
            vertices.push([u1, v0]);
            if (x + 1 === patch.stepsU)
              vertices.push(
                ...sides[1]!
                  .filter((q: { t: number }): boolean => q.t > v0 && q.t < v1)
                  .map((q: { t: number }): UV => [u1, q.t]),
              );
            vertices.push([u1, v1]);
            if (y + 1 === patch.stepsV)
              vertices.push(
                ...sides[2]!
                  .filter((q: { t: number }): boolean => q.t > u0 && q.t < u1)
                  .slice()
                  .reverse()
                  .map((q: { t: number }): UV => [q.t, v1]),
              );
            vertices.push([u0, v1]);
            if (x === 0)
              vertices.push(
                ...sides[3]!
                  .filter((q: { t: number }): boolean => q.t > v0 && q.t < v1)
                  .slice()
                  .reverse()
                  .map((q: { t: number }): UV => [u0, q.t]),
              );
            polygon.push(vertices);
          }
        // Each side's schedule repeats its own steps + 1 lattice samples; only
        // the samples beyond them, such as a finer neighbour's seam points, add
        // vertices.
        const estimate: number =
          (patch.stepsU + 1) * (patch.stepsV + 1) +
          polygon.filter((p: UV[]): boolean => p.length > 4).length +
          sides.reduce(
            (sum: number, side: unknown[], index: number): number =>
              sum +
              side.length -
              ((index % 2 === 0 ? patch.stepsU : patch.stepsV) + 1),
            0,
          );
        if (counts.vertices + estimate > props.maxVertices)
          throw new Error("Render vertex budget would be exceeded");
        const triangles: number[] = [];
        for (const p of polygon) {
          const ids: number[] = p.map(([u, v]: UV): number => vertex(u, v));
          if (p.length === 4)
            triangles.push(ids[0]!, ids[1]!, ids[2]!, ids[0]!, ids[2]!, ids[3]!);
          else {
            const centre: UV = p.reduce(
              (sum: UV, uv: UV): UV => [
                sum[0] + uv[0] / p.length,
                sum[1] + uv[1] / p.length,
              ],
              [0, 0],
            );
            const id: number = vertex(...centre);
            for (let i: number = 0; i < ids.length; ++i)
              triangles.push(id, ids[i]!, ids[(i + 1) % ids.length]!);
          }
        }
        const firstTriangle: number = counts.triangles;
        for (let index: number = 0; index < triangles.length; index += 3) {
          const ids: number[] = triangles.slice(index, index + 3);
          const p: AutoMovieVector3Tuple[] = ids.map(
            (id: number): AutoMovieVector3Tuple =>
              mesh.positions.slice(3 * id, 3 * id + 3) as AutoMovieVector3Tuple,
          );
          const a: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.sub(
            p[1]!,
            p[0]!,
          ),
            b: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.sub(
              p[2]!,
              p[0]!,
            );
          const scaleA: number = Math.max(...a.map(Math.abs)),
            scaleB: number = Math.max(...b.map(Math.abs));
          const aa: AutoMovieVector3Tuple =
            scaleA === 0
              ? [0, 0, 0]
              : (a.map(
                  (value: number): number => value / scaleA,
                ) as AutoMovieVector3Tuple);
          const bb: AutoMovieVector3Tuple =
            scaleB === 0
              ? [0, 0, 0]
              : (b.map(
                  (value: number): number => value / scaleB,
                ) as AutoMovieVector3Tuple);
          const area: number = Math.hypot(
            aa[1] * bb[2] - aa[2] * bb[1],
            aa[2] * bb[0] - aa[0] * bb[2],
            aa[0] * bb[1] - aa[1] * bb[0],
          );
          if (area === 0) ++counts.zeroAreaTriangles;
          else {
            mesh.indices!.push(...ids);
            ++counts.triangles;
          }
        }
        if (counts.triangles > firstTriangle) {
          ++counts.patches;
          retainedPatches.push(patch.id);
        } else {
          ++counts.omittedPatches;
          diagnostics.push(`${patch.id}: no nonzero-area triangle survived`);
        }

        /*
         * Canonical owners determine position; the actual chart determines its
         * normal.
         */
        function vertex(u: number, v: number): number {
          const localKey: string = `${u}:${v}`;
          const previous: number | undefined = local.get(localKey);
          if (previous !== undefined) return previous;
          const jet: ReturnType<Patch["evaluate"]> = patch.evaluate(u, v);
          let point: AutoMovieVector3Tuple = jet.point;
          let key: string = `${patch.id}:interior:${localKey}`;
          const side: number =
            v === 0 ? 0 : u === 1 ? 1 : v === 1 ? 2 : u === 0 ? 3 : -1;
          if (side >= 0) {
            const t: number = side % 2 === 0 ? u : v;

            interface IRequest {
              t: number;
              phase: Phase;
              sample: BoundarySample;
            }
            const request: IRequest | undefined = sides[side]!.find(
              (q: { t: number }): boolean => q.t === t,
            );
            if (request === undefined)
              throw new Error("Missing declared boundary phase");
            const sample: BoundarySample = request.sample;
            key = sample.key;
            point = sample.point;
          }
          const held: ITessellateParametricAtlas64Held | undefined =
            physical.get(key);
          if (
            held !== undefined &&
            held.point.some((q: number, k: number): boolean => q !== point[k])
          )
            throw new Error(`Inconsistent canonical point ${key}`);
          const source: ITessellateParametricAtlas64Source = held ?? {
            id: physical.size,
            point: AutoMovieEngineCurveMath64.clone(point),
          };
          if (held === undefined) {
            addedPhysical.push(key);
            physical.set(key, source);
            mesh.physicalVertices!.sources.push({
              domain: props.domain,
              id: source.id,
            });
          }
          const scaleU: number = Math.max(...jet.du.map(Math.abs)),
            scaleV: number = Math.max(...jet.dv.map(Math.abs));
          const du: AutoMovieVector3Tuple =
            scaleU === 0
              ? [0, 0, 0]
              : (jet.du.map(
                  (value: number): number => value / scaleU,
                ) as AutoMovieVector3Tuple);
          const dv: AutoMovieVector3Tuple =
            scaleV === 0
              ? [0, 0, 0]
              : (jet.dv.map(
                  (value: number): number => value / scaleV,
                ) as AutoMovieVector3Tuple);
          const normal: AutoMovieVector3Tuple = [
            du[1] * dv[2] - du[2] * dv[1],
            du[2] * dv[0] - du[0] * dv[2],
            du[0] * dv[1] - du[1] * dv[0],
          ];
          let length: number = Math.hypot(...normal);
          if (length === 0) ++counts.singularNormals;
          if (length === 0 && jet.normalLimit !== undefined) {
            const scale: number = Math.max(...jet.normalLimit.map(Math.abs));
            if (scale > 0) {
              for (let axis: number = 0; axis < 3; ++axis)
                normal[axis] = jet.normalLimit[axis]! / scale;
              length = Math.hypot(...normal);
              ++counts.limitingNormals;
            }
          }
          const id: number = counts.vertices++;
          mesh.positions.push(
            ...AutoMovieEngineCurveMath64.scale(source.point, 0.001),
          );
          mesh.normals!.push(
            ...(length > 0 ? AutoMovieEngineCurveMath64.scale(normal, 1 / length) : [0, 0, 0]),
          );
          mesh.uvs!.push(u, v);
          mesh.physicalVertices!.vertices.push(source.id);
          local.set(localKey, id);
          return id;
        }
      } catch (error) {
        for (const key of addedPhysical) physical.delete(key);
        mesh.positions.length = checkpoint.vertices * 3;
        mesh.normals!.length = checkpoint.vertices * 3;
        mesh.uvs!.length = checkpoint.vertices * 2;
        mesh.indices!.length = checkpoint.triangles * 3;
        mesh.physicalVertices!.vertices.length = checkpoint.vertices;
        mesh.physicalVertices!.sources.length = physicalStart;
        Object.assign(counts, checkpoint);
        ++counts.omittedPatches;
        diagnostics.push(
          `${patch.id}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    if (counts.singularNormals)
      diagnostics.push(
        `Singular chart cross products: ${counts.singularNormals}; authored analytic limits used: ${counts.limitingNormals}; unresolved: ${counts.singularNormals - counts.limitingNormals}`,
      );
    if (counts.zeroAreaTriangles)
      diagnostics.push(
        `Omitted exact zero-area triangles: ${counts.zeroAreaTriangles}`,
      );
    return { mesh, diagnostics, counts, retainedPatches };
  }

  /**
   * Triangulate a parameter rectangle using its existing perimeter samples
   * only. The immutable perimeter starts at the bottom-left corner and
   * traverses bottom, right, top and left counterclockwise. Each side is
   * monotone and includes its corners. Equal numeric coordinates may carry
   * distinct authoritative samples; their perimeter order and object references
   * remain intact.
   *
   * A monotone zipper joins the bottom and top chains. Additional left and
   * right samples split their owning exterior triangle edge. No analytic
   * cell-center point is introduced. Matching bottom/top u samples therefore
   * retain vertical fiber edges, including when those fibers have side
   * subdivisions. For identical translated curves this preserves extruded
   * polygon face planes in exact arithmetic. Unequal boundary sample sets and
   * arbitrary curved fields have no normal-error guarantee. The caller retains
   * its field approximation and arithmetic diagnostics. Zero-area parameter
   * triangles remain for the caller to count and omit.
   */
  export function triangulateParameterCell64<T>(
    boundary: readonly T[],
    coordinates: (point: T) => readonly [number, number],
  ): [T, T, T][] {
    const points: Point<T>[] = [];
    let u0: number = Infinity,
      u1: number = -Infinity,
      v0: number = Infinity,
      v1: number = -Infinity;
    for (const value of boundary) {
      const uv: readonly [number, number] = coordinates(value);
      points.push({ value, u: uv[0], v: uv[1] });
      u0 = Math.min(u0, uv[0]);
      u1 = Math.max(u1, uv[0]);
      v0 = Math.min(v0, uv[1]);
      v1 = Math.max(v1, uv[1]);
    }
    if (
      points.length < 4 ||
      u0 >= u1 ||
      v0 >= v1 ||
      points.some(
        (p: Point<T>): boolean =>
          p.u !== u0 && p.u !== u1 && p.v !== v0 && p.v !== v1,
      )
    )
      throw new Error("A nonempty rectangular parameter perimeter required");
    const bottom: Point<T>[] = points.filter(
      (p: Point<T>): boolean => p.v === v0,
    );
    const top: Point<T>[] = points
      .filter((p: Point<T>): boolean => p.v === v1)
      .reverse();
    const sides: Point<T>[][] = [
      points
        .filter((p: Point<T>): boolean => p.u === u0 && p.v > v0 && p.v < v1)
        .reverse(),
      points.filter((p: Point<T>): boolean => p.u === u1 && p.v > v0 && p.v < v1),
    ];
    if (
      [bottom, top].some(
        (row: Point<T>[]): boolean =>
          row.length < 2 ||
          row[0]!.u !== u0 ||
          row.at(-1)!.u !== u1 ||
          row.some(
            (p: Point<T>, i: number): boolean => i > 0 && row[i - 1]!.u > p.u,
          ),
      ) ||
      sides.some((row: Point<T>[]): boolean =>
        row.some(
          (p: Point<T>, i: number): boolean => i > 0 && row[i - 1]!.v > p.v,
        ),
      )
    )
      throw new Error("Counterclockwise monotone rectangle sides required");
    const triangles: [Point<T>, Point<T>, Point<T>][] = [];
    let i: number = 0,
      j: number = 0;
    while (i + 1 < bottom.length || j + 1 < top.length) {
      if (
        j + 1 === top.length ||
        (i + 1 < bottom.length && bottom[i + 1]!.u <= top[j + 1]!.u)
      ) {
        triangles.push([bottom[i]!, bottom[i + 1]!, top[j]!]);
        i++;
      } else {
        triangles.push([bottom[i]!, top[j + 1]!, top[j]!]);
        j++;
      }
    }
    for (let side: number = 0; side < 2; side++) {
      const inner: Point<T>[] = sides[side]!,
        u: number = side === 0 ? u0 : u1;
      if (!inner.length) continue;
      let found: boolean = false;
      for (let f: number = 0; f < triangles.length && !found; f++)
        for (let k: number = 0; k < 3 && !found; k++) {
          const triangle: [Point<T>, Point<T>, Point<T>] = triangles[f]!,
            a: Point<T> = triangle[k]!,
            b: Point<T> = triangle[(k + 1) % 3]!,
            c: Point<T> = triangle[(k + 2) % 3]!;
          // Rounded-coincident corner samples can create a degenerate triangle on
          // this side. Split the actual rectangle edge, not that zero-area record.
          if (a.u !== u || b.u !== u || a.v === b.v || c.u === u) continue;
          const chain: Point<T>[] = [
            a,
            ...(a.v < b.v ? inner : [...inner].reverse()),
            b,
          ];
          triangles[f] = [chain[0]!, chain[1]!, c];
          for (let n: number = 1; n + 1 < chain.length; n++)
            triangles.push([chain[n]!, chain[n + 1]!, c]);
          found = true;
        }
      if (!found)
        throw new Error("An exterior rectangle edge could not be resolved");
    }
    return triangles.map(
      (triangle: [Point<T>, Point<T>, Point<T>]): [T, T, T] => [
        triangle[0].value,
        triangle[1].value,
        triangle[2].value,
      ],
    );
  }
  /**
   * Tessellate complete bicubic patches with explicit shared control
   * identities. Sixteen controls are row-major: v rows, u columns, all in
   * millimetres. Matching four-ID boundary tuples, including reversals, own one
   * edge; matching endpoint control IDs own one corner. Different IDs at equal
   * positions stay separate. Output positions are metres, indices are
   * append-only global indices from vertexOffset, and a chunk may reference
   * earlier vertices. Inputs remain immutable until completion. Optional
   * triangle-corner parameters retain each accepted triangle's actual chart
   * coordinates independently of shared render vertices and normal fans. They
   * follow emitted triangle order, including after local omissions.
   *
   * Exact Bernstein restrictions refine each unit cell using the same-parameter
   * Taylor estimate Muu/8+Muv/4+Mvv/8. Second-partial coefficient norms bound
   * these derivatives in exact arithmetic; binary64 estimates are not
   * outward-rounded certificates. Every incident patch registers boundary
   * requests before emission. Line registries add hanging corners to
   * parameter-boundary triangulations without a global grid. Bottom/top chains
   * are zipped before exterior hanging edges are split, using their existing
   * samples rather than an analytic cell-center vertex. Matching translated
   * boundary polygons retain station-parallel face planes in exact arithmetic.
   * Unequal samples and general fields acquire no normal-error bound. Source
   * fidelity, immersion, orientability and absence of intersections are
   * unproved.
   *
   * MaxCells bounds allocated leaf slots across the atlas. A cell needing
   * refinement after the budget is exhausted follows cellBudgetPolicy: the
   * strict default leaves an explicit gap, while retain-coarse emits that
   * existing leaf once with its actual error estimate and
   * approximationQualified=false. A split parent is never retained with its
   * children. All retained leaves enter the same edge-request union, so coarse
   * budget retention does not bypass boundary conformity. Legacy four-ID edges
   * share the first retained incident patch's normal. Explicit canonical
   * bindings instead construct the edge coefficients before bounds, union exact
   * dyadic phase requests and alias hanging corners by declared endpoints.
   * Distinct exact phases retain separate identities even when their binary64
   * views coincide; zero-area triangles remain counted omissions. An inverse
   * that cannot represent an interior coordinate omits that request with a
   * local diagnostic, preserving other requests and patches without welding or
   * altering coefficients. Optional coefficient retention copies the actual
   * post-binding root grids into the terminal summary and streamed chunks in
   * mm. Omission or false allocates no snapshot and leaves emitted geometry
   * unchanged. A prepared grid can exist for an omitted region; the public
   * realizer separately filters snapshots to retained triangle owners. Position
   * owners are independent of render normal fans, preserving both crease banks'
   * analytic normals without averaging. This establishes no G1 certificate.
   * Canonical endpoint values must agree exactly across declared corner
   * aliases. Conflicting classes omit only their incident patches with explicit
   * diagnostics. Consistent bindings construct the shared corner in every
   * incident chart before derivative bounds, including charts that retain an
   * unbound side at that corner. Complete legacy edge tuples consume that same
   * constructed edge, including reversal. Equivalent nets under different
   * authoritative intervals retain finite geometry with an explicit
   * inter-authority polygon-conformity limitation. Exact zero or nonfinite
   * normals remain zero with counts; finite positive-area geometry survives
   * normal qualifications. Malformed global policy, retention flags or
   * coefficient registry addresses throw before the first chunk.
   */
  export function* tessellateBicubicAtlas64(
    input: IAutoMovieBicubicAtlasTessellation64.IInput,
  ): Generator<
    IAutoMovieBicubicAtlasTessellation64.IChunk,
    IAutoMovieBicubicAtlasTessellation64.ISummary,
    void
  > {
    const prepared: IAutoMovieBicubicAtlasPlan64.IResult =
      AutoMovieEngineCurve.bicubicAtlasPlan64(
        input,
        ATLAS_SIDES,
        ATLAS_CORNERS,
      );
    const registered: IAutoMovieBicubicAtlasRegistry64.IResult =
      AutoMovieEngineCurve.bicubicAtlasRegistry64(
        input,
        prepared,
        ATLAS_SIDES,
        ATLAS_CORNERS,
      );
    const summary: IAutoMovieBicubicAtlasTessellation64.ISummary =
      yield* AutoMovieEngineCurveBicubicAtlasEmit64.emit(
        input,
        prepared,
        registered,
        ATLAS_SIDES,
        ATLAS_CORNERS,
      );
    return {
      ...summary,
      ...(input.retainPatchCoefficients
        ? {
            patchCoefficients: prepared.plans.flatMap(
              (
                plan: (typeof prepared.plans)[number],
                i: number,
              ): NonNullable<
                IAutoMovieBicubicAtlasTessellation64.ISummary["patchCoefficients"]
              > =>
                plan.grid.length === 4
                  ? [
                      {
                        patch: input.patches[i]!.id,
                        gridMm: plan.grid.map(
                          (
                            row: number[][],
                          ): Readonly<AutoMovieVector3Tuple>[] =>
                            row.map(
                              (
                                p: number[],
                              ): Readonly<AutoMovieVector3Tuple> => [
                                p[0]!,
                                p[1]!,
                                p[2]!,
                              ],
                            ),
                        ),
                      },
                    ]
                  : [],
            ),
          }
        : {}),
    };
  }

  /**
   * Stream a conforming open mesh of the local linear physical Hermite field.
   * Input paths are complete millimetre cubic curves with common normalized
   * phase; their direction and ordinary-run graph authority are supplied by the
   * caller. Positions/construction are published in metres. Indices are global,
   * beginning at vertexOffset, and may reference vertices published in earlier
   * chunks of this run. Every shared station uses the same actual vertex index
   * and authoritative source jet.
   *
   * Exact tensor restrictions are refined until Muu/8+Muv/4+Mvv/8 <=
   * toleranceMm, using maxima of Bernstein second-derivative coefficient norms
   * on each local unit cell. Taylor's formula and barycentric coordinate
   * variances <=1/4 bound the same-parameter affine error of each parameter
   * triangle in exact arithmetic. Binary64 estimates are not outward-rounded
   * certificates. This bound concerns the new Hermite field, not source-surface
   * distance, monotonicity or injectivity. Bottom/top boundary chains are
   * zipped and exterior hanging edges subdivided using existing samples only.
   * Identical translated polygons with matching phase samples retain
   * station-parallel face planes; general normal error is unbounded.
   *
   * Corners use right-sided analytic normals (u=1 left-sided); unresolved
   * normals remain zero with diagnostics. Zero-area triangles are counted and
   * omitted. Resource limits or unresolved interval arithmetic leave a
   * diagnostic gap while other intervals survive. Input admission failures
   * reject the run. Ruled station interpolation is C0 only and chooses right
   * incident station normals, with the final station left-sided. Quadratic mode
   * C1 requires same-chart C1 input paths; crease/G1 input does not acquire
   * parametric C1 from station interpolation.
   */
  export function* tessellateLocalHermite64(
    input: IAutoMovieLocalHermiteStream64.IInput,
  ): Generator<
    IAutoMovieLocalHermiteStream64.IChunk,
    IAutoMovieLocalHermiteStream64.ISummary,
    void
  > {
    const prepared: IAutoMoviePlanLocalHermite64.IResult =
      AutoMovieEngineCurve.planLocalHermite64(input);
    const field: IAutoMovieLocalHermiteField64.IPrepared = prepared.field;
    const plan: (interval: number) => HermitePlan = prepared.plan;
    function norm(p: AutoMovieVector3Tuple): number {
      return Math.hypot(...p);
    }
    function edgeParameters(p: HermitePlan, end: boolean): number[] {
      return p.leaves
        .filter((c: HermiteLeaf): boolean => (end ? c.t1 === 1 : c.t0 === 0))
        .flatMap((c: HermiteLeaf): number[] => [c.u0, c.u1]);
    }
    function zeros(): HermiteCounts {
      return {
        cells: 0,
        vertices: 0,
        triangles: 0,
        omittedZeroAreaTriangles: 0,
        unresolvedVertexNormals: 0,
        maxErrorBoundMm: 0,
      };
    }
    let current: HermitePlan = plan(0),
      incoming: Map<number, HermiteVertex> = new Map(),
      nextIndex: number = input.vertexOffset ?? 0;
    const summary: IAutoMovieLocalHermiteStream64.ISummary = {
      intervals: input.paths.length - 1,
      omittedIntervals: 0,
      vertices: 0,
      triangles: 0,
      diagnostics: [],
    };
    for (let j: number = 0; j < summary.intervals; j++) {
      const next: HermitePlan = plan(j + 1);
      const endParameters: number[] = [
        ...new Set([
          ...edgeParameters(current, true),
          ...edgeParameters(next, false),
        ]),
      ].sort((a: number, b: number): number => a - b);
      const outgoing: Map<number, HermiteVertex> = new Map();
      function fresh(): IAutoMovieLocalHermiteStream64.IChunk {
        return {
          interval: j,
          vertexStart: nextIndex,
          positions: [],
          normals: [],
          physicalVertexIds: [],
          indices: [],
          construction: [],
          diagnostics: [],
          counts: zeros(),
          faceRanges: [],
        };
      }
      let chunk: IAutoMovieLocalHermiteStream64.IChunk = fresh();
      function qualify(): void {
        chunk.diagnostics.push(
          input.stationInterpolation === "ruled"
            ? "Ruled intervals have station C0 only. Shared station normals use the right incident secant, with the last station left-sided; normal display does not establish C1, immersion, injectivity or source fidelity."
            : "Analytic normals use right-sided path derivatives at knots; C1, immersion, injectivity and source-surface fidelity require separate qualification.",
        );
        if (chunk.counts.unresolvedVertexNormals)
          chunk.diagnostics.push(
            `Unresolved analytic vertex normals: ${chunk.counts.unresolvedVertexNormals}`,
          );
        if (chunk.counts.omittedZeroAreaTriangles)
          chunk.diagnostics.push(
            `Omitted zero-area triangles: ${chunk.counts.omittedZeroAreaTriangles}`,
          );
      }
      if (current.reason) {
        const reason: string = `interval.${j}: ${current.reason}`;
        chunk.diagnostics.push(reason);
        summary.diagnostics.push(reason);
        summary.omittedIntervals++;
        yield chunk;
        incoming = outgoing;
        current = next;
        continue;
      }
      try {
        const horizontal: Map<number, Set<number>> = new Map(),
          vertical: Map<number, Set<number>> = new Map();
        for (const cell of current.leaves)
          for (const u of [cell.u0, cell.u1])
            for (const t of [cell.t0, cell.t1]) {
              addLineStation(horizontal, t, u);
              addLineStation(vertical, u, t);
            }
        for (const u of incoming.keys()) addLineStation(horizontal, 0, u);
        for (const u of endParameters) addLineStation(horizontal, 1, u);
        const hs: Map<number, number[]> = new Map(
          [...horizontal].map(
            ([k, v]: [number, Set<number>]): [number, number[]] => [
              k,
              [...v].sort((a: number, b: number): number => a - b),
            ],
          ),
        );
        const vs: Map<number, number[]> = new Map(
          [...vertical].map(
            ([k, v]: [number, Set<number>]): [number, number[]] => [
              k,
              [...v].sort((a: number, b: number): number => a - b),
            ],
          ),
        );
        function between(xs: number[], a: number, b: number): number[] {
          let lo: number = 0,
            hi: number = xs.length;
          while (lo < hi) {
            const m: number = (lo + hi) >>> 1;
            if (xs[m]! < a) lo = m + 1;
            else hi = m;
          }
          const out: number[] = [];
          for (let k: number = lo; k < xs.length && xs[k]! <= b; k++)
            out.push(xs[k]!);
          return out;
        }
        const vertices: Map<string, HermiteVertex> = new Map();
        function jet(u: number, t: number): IAutoMovieLocalHermiteField64.IJet {
          if (t === 0 || t === 1) return field.station(j + t, u);
          let lo: number = 0,
            hi: number = current.cells.length - 1;
          while (lo < hi) {
            const m: number = Math.floor((lo + hi + 1) / 2);
            if (current.cells[m]!.u0 <= u) lo = m;
            else hi = m - 1;
          }
          const cell: IAutoMovieLocalHermiteField64.ICell = current.cells[lo]!,
            x: number = (u - cell.u0) / (cell.u1 - cell.u0);
          const poly: AutoMovieBernsteinPolynomial64 =
            AutoMovieEngineBernsteinGrid64.gridValue(cell.grid, t);
          return {
            position: AutoMovieEngineBernsteinAlgebra64.value(poly, x),
            pathPartial: AutoMovieEngineBernsteinAlgebra64.value(
              AutoMovieEngineBernsteinAlgebra64.tangent(
                poly,
                1 / (cell.u1 - cell.u0),
              ),
              x,
            ),
            stationPartial: AutoMovieEngineBernsteinAlgebra64.value(
              AutoMovieEngineBernsteinGrid64.gridValue(
                AutoMovieEngineBernsteinGrid64.gridTangent(
                  cell.grid,
                  1 / (input.stations[j + 1]! - input.stations[j]!),
                ),
                t,
              ),
              x,
            ),
          };
        }
        function vertex(u: number, t: number): HermiteVertex {
          const key: string = `${u}:${t}`;
          const existing: HermiteVertex | undefined =
            vertices.get(key) ??
            (t === 0 ? incoming.get(u) : t === 1 ? outgoing.get(u) : undefined);
          if (existing) return existing;
          const value: IAutoMovieLocalHermiteField64.IJet = jet(u, t),
            n: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
              value.pathPartial,
              value.stationPartial,
            ),
            length: number = norm(n);
          const regular: boolean = length > 0;
          const result: HermiteVertex = {
            index: nextIndex++,
            position: AutoMovieEngineCurveMath64.scale(value.position, 0.001),
            normal: regular
              ? AutoMovieEngineCurveMath64.scale(n, 1 / length)
              : [0, 0, 0],
            identity:
              t === 0 || t === 1
                ? `${input.topologyDomain}:station:${j + t}:u:${u}`
                : `${input.topologyDomain}:interval:${j}:u:${u}:t:${t}`,
          };
          vertices.set(key, result);
          if (t === 1) outgoing.set(u, result);
          chunk.positions.push(...result.position);
          chunk.normals.push(...result.normal);
          chunk.physicalVertexIds.push(result.identity);
          chunk.counts.vertices++;
          summary.vertices++;
          if (!regular) chunk.counts.unresolvedVertexNormals++;
          return result;
        }
        for (const cell of current.leaves) {
          let counted: boolean = false;
          const boundary: [number, number][] = [
            ...between(hs.get(cell.t0)!, cell.u0, cell.u1).map(
              (u: number): [number, number] => [u, cell.t0],
            ),
            ...between(vs.get(cell.u1)!, cell.t0, cell.t1)
              .slice(1)
              .map((t: number): [number, number] => [cell.u1, t]),
            ...between(hs.get(cell.t1)!, cell.u0, cell.u1)
              .reverse()
              .slice(1)
              .map((u: number): [number, number] => [u, cell.t1]),
            ...between(vs.get(cell.u0)!, cell.t0, cell.t1)
              .reverse()
              .slice(1, -1)
              .map((t: number): [number, number] => [cell.u0, t]),
          ];
          for (const samples of AutoMovieEngineCurve.triangulateParameterCell64(
            boundary,
            (sample: [number, number]): [number, number] => sample,
          )) {
            if (chunk.counts.vertices + 3 > input.maxVerticesPerChunk) {
              qualify();
              yield chunk;
              chunk = fresh();
            }
            const a: HermiteVertex = vertex(...samples[0]),
              b: HermiteVertex = vertex(...samples[1]),
              c: HermiteVertex = vertex(...samples[2]);
            let range: HermiteFaceRange | undefined = chunk.faceRanges.at(-1);
            if (
              !range ||
              range.patch !== cell.patch ||
              range.u0 !== cell.u0 ||
              range.u1 !== cell.u1 ||
              range.t0 !== cell.t0 ||
              range.t1 !== cell.t1
            ) {
              range = {
                patch: cell.patch,
                u0: cell.u0,
                u1: cell.u1,
                t0: cell.t0,
                t1: cell.t1,
                triangleStart: chunk.indices.length / 3,
                triangleCount: 0,
                omittedZeroAreaTriangles: 0,
              };
              chunk.faceRanges.push(range);
              if (!counted) {
                chunk.counts.cells++;
                counted = true;
              }
              chunk.counts.maxErrorBoundMm = Math.max(
                chunk.counts.maxErrorBoundMm,
                cell.error,
              );
            }
            const area: number = norm(
              AutoMovieEngineSolidVector.cross(
                AutoMovieEngineCurveMath64.sub(b.position, a.position),
                AutoMovieEngineCurveMath64.sub(c.position, a.position),
              ),
            );
            if (area === 0) {
              range.omittedZeroAreaTriangles++;
              chunk.counts.omittedZeroAreaTriangles++;
            } else {
              chunk.indices.push(a.index, b.index, c.index);
              range.triangleCount++;
              chunk.counts.triangles++;
              summary.triangles++;
            }
          }
        }
        const lines: [number, Map<number, HermiteVertex>][] =
          incoming.size === 0
            ? [
                [
                  j,
                  new Map(
                    [...vertices]
                      .filter(([key]: [string, HermiteVertex]): boolean =>
                        key.endsWith(":0"),
                      )
                      .map(
                        ([key, value]: [string, HermiteVertex]): [
                          number,
                          HermiteVertex,
                        ] => [Number(key.slice(0, -2)), value],
                      ),
                  ),
                ],
                [j + 1, outgoing],
              ]
            : [[j + 1, outgoing]];
        for (const [station, edge] of lines)
          chunk.construction.push({
            id: input.paths[station]!.name,
            closed: false,
            points: [...edge]
              .sort(
                (
                  [a]: [number, HermiteVertex],
                  [b]: [number, HermiteVertex],
                ): number => a - b,
              )
              .map(
                ([, v]: [number, HermiteVertex]): AutoMovieVector3Tuple =>
                  AutoMovieEngineCurveMath64.clone(v.position),
              ),
          });
        qualify();
        yield chunk;
      } catch (error) {
        const message: string =
          error instanceof Error ? error.message : "unresolved emission";
        const reason: string = `interval.${j}: ${message.startsWith("resource-unprocessed:") ? message : `arithmetic-unprocessed: ${message}`}`;
        chunk.diagnostics.push(reason);
        summary.diagnostics.push(reason);
        summary.omittedIntervals++;
        qualify();
        yield chunk;
      }
      incoming = outgoing;
      current = next;
    }
    return summary;
  }
}

type Ring = IAutoMoviePlanContourSlabs64Props["rings"][number][number];

type Slice = IAutoMoviePlanContourSlabs64Props["slices"][number];

interface IAdmitContourIntervals64Group {
  before: number[];
  after: number[];
  supported: boolean;
  reason: string | null;
}

/*
 * Require a nonempty coefficient row, of the expected count when one applies.
 */
function assertCurve64Count(row: readonly unknown[], expected?: number): void {
  if (row.length === 0 || (expected !== undefined && row.length !== expected))
    throw new Error("Complete dense coefficients required");
}

interface IBicubicAtlasRegistry64Part {
  n: bigint;
  e: number;
}

interface IBicubicAtlasVertex64Owner {
  patch: number;
  u: number;
  v: number;
}

function cross(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/*
 * One scalar coefficient row's value and first derivative at the local t.
 */
interface IBernsteinSample {
  point: number;
  derivative: number;
}

interface IEvaluateImplicitProjection64Trial {
  offsetMm: number;
  insideDomain: boolean;
  level: number | null;
  directionalDerivative: number | null;
}

interface IEvaluateImplicitProjection64RaySample {
  offsetMm: number;
  level: number;
  directionalDerivative: number;
}

/*
 * Strip work and quality before attaching its slab and group address.
 */
type StripObservation = Omit<
  NonNullable<IAutoMovieContourLoft64.IResult["stripObservations"]>[number],
  "beforeMm" | "afterMm" | "group"
>;

type GenerateContourLoft64Slice = IAutoMoviePrepareContourDocument64Document["slices"][number];

type Observation = GenerateContourLoft64Slice["loops"][number];

type Critical = IAutoMoviePrepareContourDocument64Document["events"][number];

interface IGenerateContourLoft64PendingEdgesEntry {
  uses: number;
  orientation: number;
}

interface IGenerateContourLoft64Edge {
  uses: number;
  orientation: number;
}

/*
 * The Bernstein derivative of one span in local t, from its three control
 * differences, each computed once.
 */
function derivativeOf(
  p: AutoMovieCubicBezierControls3,
): (t: number) => Readonly<AutoMovieVector3Tuple> {
  const differences: number[][] = [0, 1, 2].map((i: number): number[] =>
    [0, 1, 2].map((axis: number): number => p[i + 1]![axis]! - p[i]![axis]!),
  );
  // Detects overflow of this code's own control differences, which leaves the
  // speed unreadable.
  if (
    differences.some((d: number[]): boolean =>
      d.some(AutoMovieEngineMath.overflowsBinary64),
    )
  )
    throw new Error("Cubic speed integration overflow");
  return (t: number): Readonly<AutoMovieVector3Tuple> => {
    const s: number = 1 - t;
    function component(axis: number): number {
      return (
        3 *
        (s * s * differences[0]![axis]! +
          2 * s * t * differences[1]![axis]! +
          t * t * differences[2]![axis]!)
      );
    }
    return [component(0), component(1), component(2)];
  };
}

/*
 * Retained saved-section coordinate.
 */
interface PlanContourSlabs64Slice {
  y: number;
}

/*
 * Local declared incident curve.
 */
interface Incident {
  loop: number;
  winding: number;
}

/*
 * Map events by exact local incidence; unsupported groups are never repaired.
 */
function explicitGroups(
  interval: IAutoMovieContourLoft64.IInterval,
  a: IAutoMoviePlanContourSlabs64Ring[],
  b: IAutoMoviePlanContourSlabs64Ring[],
  critical: IAutoMoviePreparedContourEvent64[],
  events: readonly IAutoMovieContourLoft64.IEvent[],
): IAutoMoviePlanContourSlabs64Group[] {
  const groups: IAutoMoviePlanContourSlabs64Group[] = interval.groups.map(
    (
      group: IAutoMovieContourLoft64.IInterval["groups"][number],
    ): IAutoMoviePlanContourSlabs64Group => {
      const selected: number[] = [];
      events.forEach(
        (event: IAutoMovieContourLoft64.IEvent, i: number): void => {
          if (
            event.beforeMm === interval.beforeMm &&
            event.afterMm === interval.afterMm &&
            (event.before.some((id: number): boolean =>
              group.before.includes(id),
            ) ||
              event.after.some((id: number): boolean =>
                group.after.includes(id),
              ))
          )
            selected.push(i);
        },
      );
      let reason: string | undefined = group.supported
        ? undefined
        : group.reason!;
      const invalid: number | undefined = selected.find(
        (i: number): boolean => critical[i].unsupported !== undefined,
      );
      if (invalid !== undefined) reason = critical[invalid].unsupported;
      if (reason === undefined) {
        if (selected.length === 0) {
          if (
            group.before.length !== 1 ||
            group.after.length !== 1 ||
            a[group.before[0]!]!.winding !== b[group.after[0]!]!.winding
          )
            reason =
              "Ordinary continuation requires one same-winding loop on each side";
        } else if (selected.length !== 1)
          reason = "Critical clusters require explicit sector topology";
        else {
          const event: IAutoMovieContourLoft64.IEvent = events[selected[0]!]!;
          function same(x: readonly number[], y: readonly number[]): boolean {
            return (
              x.length === y.length &&
              x.every((id: number): boolean => y.includes(id)) &&
              y.every((id: number): boolean => x.includes(id))
            );
          }
          if (
            !event.regular ||
            !same(event.before, group.before) ||
            !same(event.after, group.after)
          )
            reason =
              "Critical incidence is nonregular or differs from the declared group";
          else if (
            event.kind === "saddle"
              ? group.before.length + group.after.length !== 3 ||
                group.before.length === 0 ||
                group.after.length === 0
              : event.terminal === null ||
                group.before.length + group.after.length !== 1 ||
                (event.kind === "minimum"
                  ? group.before.length !== 0
                  : group.after.length !== 0)
          )
            reason =
              "Critical event requires unsupported sector or terminal topology";
        }
      }
      return {
        a: [...group.before],
        b: [...group.after],
        critical: selected.map(
          (i: number): IAutoMoviePreparedContourEvent64 => critical[i]!,
        ),
        ...(reason === undefined ? {} : { unsupported: reason }),
      };
    },
  );
  // Invalid incidence with no surviving IDs still owns an explicit local
  // diagnostic; it cannot consume or rematch independent declared groups.
  for (const [i, event] of events.entries())
    if (
      critical[i].unsupported !== undefined &&
      event.beforeMm === interval.beforeMm &&
      event.afterMm === interval.afterMm &&
      event.before.length + event.after.length === 0
    )
      groups.push({
        a: [],
        b: [],
        critical: [critical[i]],
        unsupported: critical[i].unsupported,
      });
  return groups;
}

interface IPlanContourSlabs64Candidate {
  i: number;
  error: number;
}

interface IPlanContourSlabs64CandidatesCandidate {
  i: number;
  j: number;
  error: number;
}

type Use = {
  patch: string;
  side: 0 | 1 | 2 | 3;
  ids: number[];
  reverse: boolean;
};

interface IPrepareBicubicAtlasBoundary64Constraint {
  id: number;
  point: AutoMovieVector3Tuple;
}

interface IPrepareBicubicAtlasBoundary64DeclaredItem {
  binding: IAutoMoviePrepareBicubicAtlasBoundary64Binding;
  start: number;
  end: number;
}

interface IPrepareContourBoundaries64InteractionsEntry {
  qualified: boolean;
  diagnostics: string[];
}

interface ITessellateContourPath64EdgesEntry {
  uses: number;
  orientation: number;
}

interface ITessellateContourPath64Edge {
  uses: number;
  orientation: number;
}

interface ITessellateContourStrip64BoundariesEntry {
  uses: number;
  orientation: number;
}

interface ITessellateContourStrip64Edge {
  uses: number;
  orientation: number;
}

interface ITessellateContourStrip64EdgesEntry {
  uses: number;
  orientation: number;
  rows: number[];
}

interface ITessellateContourStrip64Boundary {
  uses: number;
  orientation: number;
}

interface ITessellateContourStrip64EdgeShape {
  uses: number;
  orientation: number;
  rows: number[];
}

interface ITessellateParametricAtlas64PhysicalEntry {
  id: number;
  point: AutoMovieVector3Tuple;
}

interface ITessellateParametricAtlas64Counts {
  patches: number;
  omittedPatches: number;
  vertices: number;
  triangles: number;
  singularNormals: number;
  limitingNormals: number;
  zeroAreaTriangles: number;
}

interface ITessellateParametricAtlas64Held {
  id: number;
  point: AutoMovieVector3Tuple;
}

interface ITessellateParametricAtlas64Source {
  id: number;
  point: AutoMovieVector3Tuple;
}

type Point<T> = { value: T; u: number; v: number };

const ATLAS_SIDES: readonly (readonly number[])[] = [
  [0, 1, 2, 3],
  [3, 7, 11, 15],
  [12, 13, 14, 15],
  [0, 4, 8, 12],
];

const ATLAS_CORNERS: readonly (readonly [number, number, number])[] = [
  [0, 0, 0],
  [3, 1, 0],
  [15, 1, 1],
  [12, 0, 1],
];

type HermitePlan = ReturnType<IAutoMoviePlanLocalHermite64.IResult["plan"]>;

type HermiteLeaf = HermitePlan["leaves"][number];

type HermiteVertex = {
  index: number;
  position: AutoMovieVector3Tuple;
  normal: AutoMovieVector3Tuple;
  identity: string;
};

type HermiteCounts = IAutoMovieLocalHermiteStream64.IChunk["counts"];

type HermiteFaceRange =
  IAutoMovieLocalHermiteStream64.IChunk["faceRanges"][number];
