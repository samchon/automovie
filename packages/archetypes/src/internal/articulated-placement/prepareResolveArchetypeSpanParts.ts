import { AutoMovieCoreDependency, AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";

/**
 * Resolve flexible line parts in attachment order, including lines on lines.
 *
 * @param archetype Producer identity used in physical dependency refusals.
 * @param spans Complete declarations with unique cylinder ids.
 * @param rest Model parts before flexible lines are rebuilt.
 * @returns A resolver retaining the part index and the order for this
 *   declaration. Independent lines run in first-ready order. Invalid
 *   declarations and cycles fail together at preparation, with part findings
 *   first and span findings in declaration, then id, from and to order.
 */
export function prepareResolveArchetypeSpanParts(
  archetype: string,
  spans: readonly AutoMovieArchetypeSpan.ISpan[],
  rest: readonly IAutoMovieModelPart[],
): AutoMovieArchetype.IAdmission<ResolveArchetypeSpanParts> {
  const indices: Map<string, number> = new Map();
  const partIndices: Map<string, number> = new Map();
  // Allocate a bucket only for a failing source. A cycle may be discovered
  // later than a missing reference but close on an earlier endpoint.
  const errors: IAutoMovieArchetypeError[][] = [];
  let rejected: Set<string> | undefined;
  for (const [index, part] of rest.entries()) {
    const id: string = part.id;
    if (partIndices.has(id)) {
      (rejected ??= new Set()).add(id);
      report(
        index,
        id,
        `parts[${index}].id`,
        "a span carrier must have a unique part id",
      );
    } else partIndices.set(id, index);
  }
  const places: number[] = [];
  for (let index: number = 0; index < spans.length; index++) {
    const span: AutoMovieArchetypeSpan.ISpan = spans[index]!;
    const path: string = `spans[${index}]`;
    if (indices.has(span.id)) {
      (rejected ??= new Set()).add(span.id);
      report(
        slot(index),
        span.id,
        `${path}.id`,
        "a span id must be declared only once",
      );
    } else indices.set(span.id, index);
    const partIndex: number | undefined = partIndices.get(span.id);
    const part: IAutoMovieModelPart | undefined =
      partIndex === undefined ? undefined : rest[partIndex];
    if (
      part?.geometry.type !== "primitive" ||
      part.geometry.shape.type !== "cylinder"
    ) {
      (rejected ??= new Set()).add(span.id);
      report(
        slot(index),
        span.id,
        `${path}.id`,
        "a declared span requires its actual cylinder part",
      );
    } else places[index] = partIndex!;
    for (const side of ["from", "to"] as const) {
      const carrier: string | undefined = span[side].part ?? undefined;
      if (carrier !== undefined && !partIndices.has(carrier))
        record(slot(index, side), createArchetypeError({
          kind: "parameter", archetype, axis: "span", value: carrier,
          path: `${path}.${side}.part`,
          feasible: { kind: "alternatives", values: [...partIndices.keys()] },
          reason: `a span ends on the part "${carrier}", which the model does not have`,
          fix: "end the span on a part the model has",
        }));
    }
  }
  // Never use an ambiguous or unbound cylinder as an operation or a carrier.
  // An invalid endpoint elsewhere must not mask a real, independent cycle.
  if (rejected !== undefined) for (const id of rejected) indices.delete(id);
  // Independent lines need only their original declaration order.
  let edges: number[][] | undefined;
  for (let index: number = 0; index < spans.length; index++) {
    if (rejected?.has(spans[index]!.id)) continue;
    const { from, to } = spans[index]!;
    const a: number | undefined = from.part === undefined || from.part === null
      ? undefined
      : indices.get(from.part);
    const b: number | undefined = to.part === undefined || to.part === null
      ? undefined
      : indices.get(to.part);
    if (a !== undefined || b !== undefined) {
      edges ??= spans.map((): number[] => []);
      if (a !== undefined) edges[index]!.push(a);
      if (b !== undefined && b !== a) edges[index]!.push(b);
    }
  }
  let ready: readonly number[] | undefined;
  if (edges !== undefined) {
    const plan: ReturnType<typeof AutoMovieCoreDependency.prepare> =
      AutoMovieCoreDependency.prepare(edges, "fifo");
    if (plan.success && errors.length === 0) {
      const all: ReturnType<typeof plan.value.select> = plan.value.select([
        ...edges.keys(),
      ]);
      if (!all.success) throw new Error("Invalid generated span ordinals");
      ready = all.value;
    } else if (!plan.success) {
      for (const error of plan.errors) {
        const index: number = error.witness.at(-2)!;
        const carrier: string = spans[error.witness.at(-1)!]!.id;
        const side: "from" | "to" = spans[index]!.from.part === carrier
          ? "from"
          : "to";
        report(
          slot(index, side),
          "span",
          `spans[${index}].${side}.part`,
          "cyclic span attachments have no independent current-frame solution",
          carrier,
        );
      }
    }
  }
  if (errors.length !== 0) return refusedArchetypeConstruction(errors.flat());
  const value: ResolveArchetypeSpanParts = (
    parts: IAutoMovieModelPart[],
    read: Parameters<ResolveArchetypeSpanParts>[1],
  ): ReturnType<ResolveArchetypeSpanParts> => {
    if (places.length === 0)
      return { success: true, value: { parts: [...parts], states: [] } };
    const current: IAutoMovieModelPart[] = [];
    const states: AutoMovieArchetypeSpan.IState[] = [];
    // An output can stay in place while its carrier moves or becomes
    // ambiguous. Check all live names while copying, before reading any end.
    let rebound: Map<string, number> | undefined = parts.length === partIndices.size
      ? undefined
      : new Map();
    for (const part of parts) {
      const i: number = current.length;
      const id: string = part.id;
      if (rebound === undefined && partIndices.get(id) !== i) {
        rebound = new Map();
        // The matching prefix already has the prepared declaration order.
        for (const [name, index] of partIndices) {
          if (index === i) break;
          rebound.set(name, index);
        }
      }
      if (rebound !== undefined) {
        if (rebound.has(id))
          return refuse(id, "a span carrier must have a unique part id");
        rebound.set(id, i);
      }
      current.push(part);
    }
    for (let cursor: number = 0; cursor < places.length; ++cursor) {
      const index: number = ready === undefined ? cursor : ready[cursor]!;
      const span: AutoMovieArchetypeSpan.ISpan = spans[index]!;
      const place: number = places[index]!;
      const partIndex: number | undefined = rebound === undefined
        ? place
        : rebound.get(span.id);
      const part: IAutoMovieModelPart | undefined = partIndex === undefined
        ? undefined
        : current[partIndex];
      if (
        partIndex === undefined ||
        part?.geometry.type !== "primitive" ||
        part.geometry.shape.type !== "cylinder"
      )
        return refuse(
          span.id,
          "the line's admitted primitive was lost during dependency resolution",
        );
      const outcome: ReturnType<typeof read> = read(
        span,
        current,
        rebound ?? partIndices,
      );
      if (!outcome.success) return outcome;
      const state: AutoMovieArchetypeSpan.IState = outcome.value;
      const from: IAutoMovieVector3 = state.from;
      const to: IAutoMovieVector3 = state.to;
      current[partIndex] = {
        ...part,
        geometry: {
          ...part.geometry,
          shape: {
            ...part.geometry.shape,
            radius: span.radius,
            height: state.length,
          },
        },
        transform: {
          translation: {
            x: midpoint(from.x, to.x),
            y: midpoint(from.y, to.y),
            z: midpoint(from.z, to.z),
          },
          rotation: AutoMovieCoreMath.rotationBetween(
            { x: 0, y: 1, z: 0 },
            {
              x: (to.x - from.x) / state.length,
              y: (to.y - from.y) / state.length,
              z: (to.z - from.z) / state.length,
            },
          ),
          scale: { x: 1, y: 1, z: 1 },
        },
      };
      states[index] = state;
    }
    return { success: true, value: { parts: current, states } };
  };
  return { success: true, value };

  /** Each span has three structural sources after the rest part declarations. */
  function slot(index: number, side?: "from" | "to"): number {
    return rest.length +
      3 * index +
      (side === undefined ? 0 : side === "from" ? 1 : 2);
  }

  function record(place: number, error: IAutoMovieArchetypeError): void {
    (errors[place] ??= []).push(error);
  }

  function report(
    place: number,
    axis: string,
    path: string,
    reason: string,
    input: string = axis,
  ): void {
    record(place, createArchetypeError({
      kind: "parameter", archetype, axis, value: input, path, reason,
      fix: "declare unique cylinder spans with existing carriers and an acyclic attachment graph",
    }));
  }

  /**
   * Preserve ordinary arithmetic order while avoiding an overflowing same-sign
   * sum.
   */
  function midpoint(a: number, b: number): number {
    const sum: number = a + b;
    // An overflowing sum halves each term instead.
    return Math.abs(sum) === Infinity ? a / 2 + b / 2 : sum / 2;
  }

  /**
   * A malformed physical dependency is a producer/request error, never a
   * fallback pose.
   */
  function refuse(
    id: string,
    reason: string,
  ): ReturnType<typeof refuseArchetypeOperation> {
    return refuseArchetypeOperation({
      kind: "parameter",
      archetype,
      axis: id,
      value: id,
      feasible: null,
      reason,
      fix: "declare unique cylinder spans with existing carriers and an acyclic attachment graph",
    });
  }
}

type ResolveArchetypeSpanParts = (
  parts: IAutoMovieModelPart[],
  read: (
    span: AutoMovieArchetypeSpan.ISpan,
    current: readonly IAutoMovieModelPart[],
    partIndices: ReadonlyMap<string, number>,
  ) => AutoMovieArchetype.IAdmission<AutoMovieArchetypeSpan.IState>,
) => AutoMovieArchetype.IAdmission<IResolveArchetypeSpanPartsResult>;

/** The model with its flexible lines rebuilt. */
interface IResolveArchetypeSpanPartsResult {
  /** The model's parts, each line's cylinder rebuilt between its ends. */
  parts: IAutoMovieModelPart[];

  /** Each span's resolved state, in declaration order. */
  states: AutoMovieArchetypeSpan.IState[];
}
