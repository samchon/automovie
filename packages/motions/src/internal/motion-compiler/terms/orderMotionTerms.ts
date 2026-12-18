import { AutoMovieCoreDependency } from "@automovie/core";
import type {
  IAutoMovieDependencyError,
  IAutoMovieDependencyPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IMotionTerm } from "./IMotionTerm";
import type { IMotionTermOrder } from "./IMotionTermOrder";

/**
 * Order one performer's terms by what they read: a term follows every term that
 * moves a bone or a prop it reads.
 *
 * The edges are Drake's `DiagramBuilder::Connect`, from an output to the input
 * that reads it. Terms that read each other have no order, so they form one
 * group and are solved together. Another performer is an input here, whatever it
 * reads in turn.
 *
 * @param terms The performer's terms, in the order their operations are stated.
 * @returns The groups and their order, in which the earlier stated one goes
 *   first among groups that do not read each other.
 */
export function orderMotionTerms(
  terms: readonly Pick<IMotionTerm, "bones" | "props" | "reads">[],
): IMotionTermOrder {
  const writers: Map<string, number[]> = new Map();
  for (const [at, { bones, props }] of terms.entries()) {
    for (const bone of bones) write(`bone:${bone}`, at);
    for (const prop of props ?? []) write(`entity:${prop}`, at);
  }
  const rows: readonly number[][] = terms.map(({ reads }, at: number): number[] =>
    [
      ...reads.bones.map((bone: string): string => `bone:${bone}`),
      ...reads.entities.map((entity: string): string => `entity:${entity}`),
    ]
      .flatMap((read: string): readonly number[] => writers.get(read) ?? [])
      .filter((writer: number): boolean => writer !== at));

  const coupled: readonly number[] = AutoMovieCoreDependency.couple(rows);
  // The terms of each coupled label, labels in the order they first appear.
  const members: Map<number, number[]> = new Map();
  for (const [at, label] of coupled.entries()) {
    const list: number[] | undefined = members.get(label);
    if (list === undefined) members.set(label, [at]);
    else list.push(at);
  }
  const places: Map<number, number> = new Map(
    [...members.keys()].map((label: number, place: number): [number, number] =>
      [label, place]),
  );
  const prepared: IAutoMovieResult<
    IAutoMovieDependencyPlan,
    IAutoMovieDependencyError,
    null
  > = AutoMovieCoreDependency.prepare(
    [...members].map(([label, group]: [number, number[]]): number[] =>
      group
        .flatMap((at: number): number[] => rows[at]!)
        .filter((read: number): boolean => coupled[read] !== label)
        .map((read: number): number => places.get(coupled[read]!)!)),
  );
  if (!prepared.success)
    throw new Error("Terms that read each other must already be one group.");
  const { value: plan }: typeof prepared = prepared;
  return { groups: [...members.values()], plan };

  function write(resource: string, at: number): void {
    const known: number[] | undefined = writers.get(resource);
    if (known === undefined) writers.set(resource, [at]);
    else known.push(at);
  }
}
