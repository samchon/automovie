import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IArchetypeRoundHull } from "../path-clearance/IArchetypeRoundHull";
import type { IAssemblyContactEvidence } from "./IAssemblyContactEvidence";
import type { IAssemblyContactKernel } from "./IAssemblyContactKernel";
import type { IAssemblyContactModel } from "./IAssemblyContactModel";
import type { IAssemblyContactPart } from "./IAssemblyContactPart";
import type { IAssemblyContactPlaced } from "./IAssemblyContactPlaced";
import type { IAssemblyContactReader } from "./IAssemblyContactReader";
import type { IAssemblyContactRelation } from "./IAssemblyContactRelation";
import type { IAssemblyContactResult } from "./IAssemblyContactResult";
import type { IAssemblyContactStep } from "./IAssemblyContactStep";
import { matchesAssemblyContactKernel } from "./matchesAssemblyContactKernel";
import { measureAssemblyContact } from "./measureAssemblyContact";
import { prepareAssemblyContactKernel } from "./prepareAssemblyContactKernel";
import { readAssemblyContactPart } from "./readAssemblyContactPart";
import { reportAssemblyContact } from "./reportAssemblyContact";

/**
 * Compile declared model-space pairs, without inferring intent from a coupling.
 * Each declared path can also reuse its last primitive across publications
 * after checking its shape and every dimension. Meshes require the same cell.
 * Every pose rebinds names and recomputes its own witnesses.
 *
 * @param relations Ordered part relations, copied before any model is read.
 * @returns A reader limited by distinct unordered pair measurements. A
 *   skipped or unsupported pair makes the report incomplete and never clean.
 * @throws {RangeError} For an invalid measurement budget.
 */
export function prepareAssemblyContacts(
  relations: readonly IAssemblyContactRelation[],
): IAssemblyContactReader {
  const paths: Map<string, IAssemblyContactKernel | undefined> = new Map();
  const pairs: Map<string, Map<string, number>> = new Map();
  let size: number = 0;
  const plan: IAssemblyContactStep[] = relations.map((
    input: IAssemblyContactRelation,
  ): IAssemblyContactStep => {
    const { type, surface, a, b } = input;
    const relation: IAssemblyContactRelation = type === "join"
      ? { type, surface, a, b, inset: input.inset }
      : { type, surface, a, b, minimum: input.minimum };
    const threshold: number = relation.type === "join" ? relation.inset : relation.minimum;
    if ((type !== "join" && type !== "clearance") ||
      (surface !== "solid" && surface !== "collider") ||
      !Number.isFinite(threshold) || threshold < 0 || a === b)
      return { relation, slot: null, reversed: false };
    paths.set(a, undefined);
    paths.set(b, undefined);
    const reversed: boolean = b < a;
    const first: string = reversed ? b : a;
    const second: string = reversed ? a : b;
    let row: Map<string, number> | undefined = pairs.get(first);
    if (row === undefined) pairs.set(first, (row = new Map()));
    let slot: number | undefined = row.get(second);
    if (slot === undefined) row.set(second, (slot = size++));
    return { relation, slot, reversed };
  });
  const kernels: WeakMap<object, IAssemblyContactKernel> = new WeakMap();
  return (
    model: IAssemblyContactModel,
    maxPairs: number = Number.MAX_SAFE_INTEGER,
  ): ReturnType<IAssemblyContactReader> => {
    if (!Number.isSafeInteger(maxPairs) || maxPairs < 0)
      throw new RangeError("A contact budget must be a nonnegative safe integer");
    const producer: string = model.archetype;
    const parts: Map<string, IAutoMovieModelPart | null> = new Map();
    if (paths.size !== 0 && maxPairs > 0)
      for (const part of model.parts) {
        const { id } = part;
        if (paths.has(id)) parts.set(id, parts.has(id) ? null : part);
      }
    let cells: typeof model.convexCells | undefined;
    const selected: Map<string, IAssemblyContactPart | string> = new Map();
    const placed: Map<string, IAssemblyContactPlaced> = new Map();
    let rims: Map<string, IArchetypeRoundHull> | undefined;
    const measured: Map<number, IAssemblyContactEvidence | null> = new Map();
    const results: IAssemblyContactResult[] = [];
    let preparations: number = 0;
    let complete: boolean = true;
    let clean: boolean = true;

    function bind(path: string): IAssemblyContactPart | string {
      const known: IAssemblyContactPart | string | undefined = selected.get(
        path,
      );
      if (known !== undefined) return known;
      const part: IAutoMovieModelPart | null | undefined = parts.get(path);
      if (part !== undefined && part !== null) cells ??= model.convexCells;
      const owner: IAssemblyContactPart | string = readAssemblyContactPart(
        path,
        part,
        cells,
      );
      selected.set(path, owner);
      return owner;
    }

    function place(
      part: IAssemblyContactPart,
    ): IAssemblyContactPlaced | undefined {
      const known: IAssemblyContactPlaced | undefined = placed.get(part.id);
      if (known !== undefined) return known;
      const primitive: boolean = part.geometry.type === "primitive";
      const shared: IAssemblyContactKernel | undefined = kernels.get(
        part.generation,
      );
      let kernel: IAssemblyContactKernel | undefined = shared ??
        (primitive ? paths.get(part.id) : undefined);
      if (
        kernel === undefined ||
        !matchesAssemblyContactKernel(kernel.geometry, part.geometry)
      ) {
        kernel = prepareAssemblyContactKernel(part, rims ??= new Map());
        if (kernel === undefined) return undefined;
        ++preparations;
      }
      if (shared !== kernel) kernels.set(part.generation, kernel);
      if (primitive) paths.set(part.id, kernel);
      const value: IAssemblyContactPlaced = {
        kernel,
        pose: part.pose,
        bounds: kernel.contact.bounds(part.pose),
      };
      placed.set(part.id, value);
      return value;
    }

    for (const step of plan) {
      const relation: IAssemblyContactRelation = { ...step.relation };
      const { slot, reversed } = step;
      if (slot === null) {
        results.push({
          relation,
          status: "unsupported",
          reasons: ["Invalid contact relation"],
        });
        complete = false;
        continue;
      }
      let evidence: IAssemblyContactEvidence | null | undefined = measured.get(
        slot,
      );
      if (evidence === undefined && measured.size >= maxPairs) {
        results.push({ relation, status: "skipped", reason: "limit" });
        complete = false;
        continue;
      }
      const a: IAssemblyContactPart | string = bind(relation.a);
      const b: IAssemblyContactPart | string = bind(relation.b);
      const proxies: string[] = [];
      const reasons: string[] = [];
      for (const part of [a, b])
        if (typeof part === "string") reasons.push(part);
        else if (part.proxy) {
          proxies.push(part.id);
          if (relation.surface === "solid")
            reasons.push(`Collider only on ${part.id}`);
        }
      if (
        typeof a === "string" ||
        typeof b === "string" ||
        reasons.length !== 0
      ) {
        results.push({ relation, status: "unsupported", reasons });
        complete = false;
        continue;
      }
      if (evidence === undefined) {
        const first: IAssemblyContactPlaced | undefined = place(
          reversed ? b : a,
        );
        const second: IAssemblyContactPlaced | undefined = place(
          reversed ? a : b,
        );
        if (first === undefined || second === undefined) {
          results.push({
            relation,
            status: "unsupported",
            reasons: ["Degenerate collider"],
          });
          complete = false;
          continue;
        }
        evidence = measureAssemblyContact(first, second) ?? null;
        measured.set(slot, evidence);
      }
      if (evidence === null) {
        results.push({
          relation,
          status: "unsupported",
          reasons: ["Invalid contact measurement"],
        });
        complete = false;
        continue;
      }
      const result: ReturnType<typeof reportAssemblyContact> =
        reportAssemblyContact(relation, evidence, reversed, proxies);
      if (result.verdict !== "clear" && result.verdict !== "join")
        clean = false;
      results.push(result);
    }
    return {
      producer,
      complete,
      clean: complete && clean,
      measurements: measured.size,
      preparations,
      results,
    };
  };
}
