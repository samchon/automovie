import { nclose } from "@automovie/config";

import type { IPlaceReading } from "./IPlaceReading";
import type { IPlaceRelation } from "./IPlaceRelation";

/**
 * Name each relation that a change broke. A relation that cannot be measured counts as
 * broken, so that a wrong path never passes.
 *
 * @param options.kept The same relations under the names after the change.
 * @param options.scale Factor by which the change scaled every length.
 */
export function listBrokenRelations(
  before: IPlaceReading,
  after: IPlaceReading,
  relations: readonly IPlaceRelation[],
  {
    kept = relations,
    scale = 1,
  }: { readonly kept?: readonly IPlaceRelation[]; readonly scale?: number } = {},
): string[] {
  return relations.flatMap(({ name, read }, i): string[] => {
    const expected: number[] | undefined = read(before)?.map(
      ({ value, power }) => value * [1, scale, scale * scale][power]!,
    );
    const actual: number[] | undefined = kept[i]!.read(after)?.map(({ value }) => value);
    if (
      expected &&
      actual?.length === expected.length &&
      actual.every((value, k) => nclose(value, expected[k]!, 1e-9))
    )
      return [];
    return [`${name}: ${show(expected)} became ${show(actual)}`];
  });
}

function show(values: readonly number[] | undefined): string {
  return values?.map((value) => Number(value.toFixed(6))).join(", ") ?? "nothing";
}
