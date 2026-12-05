import type { IAutoMovieLoftSectionBoundary, IAutoMovieLoftSectionBoundaryControls, IAutoMovieResult } from "@automovie/interface";

import { CHAIN } from "./CHAIN";
import { chained } from "./chained";
import { valid } from "./valid";
import { control } from "./control";
import { copy } from "./copy";
import { transform } from "./transform";

/**
 * Bridge two section endpoints by a scalar Hermite law.
 *
 * Refuses chain sources, inverted stations and endpoints without scalar
 * second-order jets.
 */
export function create(
  first: IAutoMovieLoftSectionBoundary.IEnd,
  last: IAutoMovieLoftSectionBoundary.IEnd,
): IAutoMovieResult<IAutoMovieLoftSectionBoundary.IBridge> {
  if (chained(first?.inputs) || chained(last?.inputs))
    return { success: false, reason: CHAIN };
  if (
    first === null ||
    first === undefined ||
    last === null ||
    last === undefined ||
    last.station <= first.station ||
    !valid(first.inputs) ||
    !valid(last.inputs)
  )
    return {
      success: false,
      reason:
        "A native continuation needs two increasing stations and actual positive extent/effective shoulder source2.",
    };
  const a: IAutoMovieLoftSectionBoundaryControls = transform(first.inputs);
  const b: IAutoMovieLoftSectionBoundaryControls = transform(last.inputs);
  if (!control(a) || !control(b))
    return {
      success: false,
      reason:
        "The native continuation's log/logit endpoint2 is not finitely representable.",
    };
  return {
    success: true,
    value: {
      kind: "native",
      ends: [
        { station: first.station, inputs: copy(first.inputs) },
        { station: last.station, inputs: copy(last.inputs) },
      ],
      controls: [a, b],
    },
  };
}
