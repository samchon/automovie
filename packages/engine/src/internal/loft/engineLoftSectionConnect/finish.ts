import type { IAutoMovieFamily, IAutoMovieLoftChain, IAutoMovieLoftSectionBoundary, IAutoMovieLoftSectionConnect, IAutoMovieLoftViewRead, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieEngineLoftSectionBoundary } from "../../../geometry/AutoMovieEngineLoftSectionBoundary";
import { AutoMovieEngineLoftSectionSource } from "../../../geometry/AutoMovieEngineLoftSectionSource";

import { capture } from "./capture";
import { bounds } from "./bounds";
import type { Basis } from "./Basis";
import type { Layer } from "./Layer";

/**
 * Connect every layer span touching a section source by an explicit law.
 *
 * Returns the chain unchanged when no span changes. Throws when an endpoint
 * cannot be captured.
 */
export function finish(chain: IAutoMovieLoftChain): IAutoMovieLoftChain {
  let spans: IAutoMovieLoftSectionConnect.ISpan[] =
    chain.sectionSpans?.slice() ?? [];
  let changed: boolean = false;
  for (let index: number = 0; index + 1 < chain.layers.length; index++) {
    const a: Layer = chain.layers[index]!;
    const b: Layer = chain.layers[index + 1]!;
    if (a.sectionSource === undefined && b.sectionSource === undefined)
      continue;
    const first: IAutoMovieResult<IAutoMovieFamily> = capture(chain, a.y);
    const last: IAutoMovieResult<IAutoMovieFamily> = capture(chain, b.y);
    if (!first.success) throw new Error(first.reason);
    if (!last.success) throw new Error(last.reason);
    const law: IAutoMovieResult<IAutoMovieLoftSectionConnect.ISpan> = create(
      first.value,
      a,
      last.value,
      b,
    );
    if (!law.success) throw new Error(law.reason);
    spans = spans.filter(
      (old: IAutoMovieLoftSectionConnect.ISpan): boolean => {
        const [low, high]: readonly [number, number] = bounds(old);
        if (low === a.y && high === b.y) return false;
        if (low < b.y && high > a.y)
          throw new Error(
            "A changed native boundary overlaps an existing composed span without re-expression.",
          );
        return true;
      },
    );
    spans.push(law.value);
    changed = true;
  }
  return changed ? { ...chain, sectionSpans: spans } : chain;
}

/**
 * Connect two endpoint families by a span law.
 *
 * A native end extends as a constant.
 */
function create(
  first: IAutoMovieFamily,
  lower: IAutoMovieLoftChain.ILayer,
  last: IAutoMovieFamily,
  upper: IAutoMovieLoftChain.ILayer,
): IAutoMovieResult<IAutoMovieLoftSectionConnect.ISpan> {
  const from: number = lower.y;
  const to: number = upper.y;
  if (to <= from)
    return {
      success: false,
      reason: "A continuation span needs increasing physical bounds.",
    };
  if (first.kind === "basis" && last.kind === "basis")
    return { success: true, value: { kind: "basis", from, to } };
  const nativeEnd: "bottom" | "top" =
    first.kind === "native" ? "bottom" : "top";
  const native: Extract<IAutoMovieFamily, { kind: "native" }> =
    first.kind === "native"
      ? first
      : (last as Extract<IAutoMovieFamily, { kind: "native" }>);
  const start: IAutoMovieLoftViewRead.IJets =
    first.kind === "native" ? first.inputs : constant(native.inputs);
  const end: IAutoMovieLoftViewRead.IJets =
    last.kind === "native" ? last.inputs : constant(native.inputs);
  const law: IAutoMovieResult<IAutoMovieLoftSectionBoundary.IBridge> =
    AutoMovieEngineLoftSectionBoundary.create(
      { station: from, inputs: start },
      { station: to, inputs: end },
    );
  if (!law.success) return law;
  if (first.kind === "native" && last.kind === "native")
    return { success: true, value: { kind: "native", law: law.value } };
  const other: Basis = first.kind === "basis" ? first : (last as Basis);
  return {
    success: true,
    value: {
      kind: "mixed",
      from,
      to,
      native: law.value,
      nativeEnd,
      basis: AutoMovieEngineLoftSectionSource.bind(
        nativeEnd === "bottom" ? upper : lower,
        other,
      ),
    },
  };
}

/** Zero the station derivatives that define a free constant extension. */
function constant(
  inputs: IAutoMovieLoftViewRead.IJets,
): IAutoMovieLoftViewRead.IJets {
  return {
    extents: inputs.extents.map(
      (jet: readonly number[]): [number, number, number] => [jet[0]!, 0, 0],
    ),
    shoulders: inputs.shoulders.map(
      (jet: readonly number[]): [number, number, number] => [jet[0]!, 0, 0],
    ),
  };
}
