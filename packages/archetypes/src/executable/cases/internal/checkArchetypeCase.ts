import type {
  IAutoMovieArchetypeError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { IArchetypeCase } from "../IArchetypeCase";
import type { IArchetypePromise } from "../IArchetypePromise";
import { inspectArchetypeModel } from "./inspectArchetypeModel";
import { expandArchetypePromise } from "./expandArchetypePromise";
import { readArchetypeMeasure } from "./readArchetypeMeasure";

/**
 * Compile one case, inspect the model and read its promises.
 *
 * @returns One line per finding; empty when the case holds.
 */
export function checkArchetypeCase(one: IArchetypeCase): string[] {
  const built: AutoMovieArchetype.IAdmission<AutoMovieArchetype> = one.create();
  if (one.refused === true)
    return built.success && pose(built.value, one).success
      ? ["the model accepts what it must refuse"]
      : [];
  const model: AutoMovieArchetype = requireArchetypeFixture(built);
  const posed: AutoMovieArchetype = requireArchetypeFixture(pose(model, one));
  return [
    ...inspectArchetypeModel(model),
    ...one.promises.flatMap((promise: IArchetypePromise): string[] =>
      expandArchetypePromise(posed, promise).flatMap(
        (each: IArchetypePromise): string[] => keep(posed, each),
      ),
    ),
  ];
}

function pose(
  model: AutoMovieArchetype,
  { state }: IArchetypeCase,
): IAutoMovieResult<AutoMovieArchetype, IAutoMovieArchetypeError> {
  return state === undefined
    ? { success: true, value: model }
    : model.articulate(state);
}

function keep(
  model: AutoMovieArchetype,
  { name, read, equals, least, most, within = 1e-9 }: IArchetypePromise,
): string[] {
  if (equals === undefined && least === undefined && most === undefined)
    return [`${name}: it states no bound`];
  function resolve(bound: IArchetypePromise.Bound): number {
    return typeof bound === "number"
      ? bound
      : readArchetypeMeasure(model, bound.read) * (bound.times ?? 1) +
          (bound.plus === undefined ? 0 : resolve(bound.plus));
  }
  try {
    const measured: number = readArchetypeMeasure(model, read);
    const findings: string[] = [];
    if (equals !== undefined) {
      const expected: number = resolve(equals);
      if (!(Math.abs(measured - expected) <= within))
        findings.push(
          `${name}: measured ${measured}, not ${expected} within ${within}`,
        );
    }
    if (least !== undefined) {
      const expected: number = resolve(least);
      if (!(measured >= expected))
        findings.push(`${name}: measured ${measured}, below ${expected}`);
    }
    if (most !== undefined) {
      const expected: number = resolve(most);
      if (!(measured <= expected))
        findings.push(`${name}: measured ${measured}, above ${expected}`);
    }
    return findings;
  } catch (error) {
    // Each other promise of the case still reports.
    return [`${name}: ${error instanceof Error ? error.message : error}`];
  }
}
