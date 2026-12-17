import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import { locateSpanArchetype } from "./locateSpanArchetype";

/** A span's ends and slack in a pose. */
export function stateSpanArchetype(
  archetype: string,
  span: AutoMovieArchetypeSpan.ISpan,
  parts: readonly IAutoMovieModelPart[],
  affordances: readonly IAutoMovieAffordance[],
  partIndices?: ReadonlyMap<string, number>,
  affordanceIndices?: ReadonlyMap<string, number>,
): AutoMovieArchetype.IAdmission<AutoMovieArchetypeSpan.IState> {
  const anchoredStart = locateSpanArchetype(
    archetype,
    span.from,
    parts,
    affordances,
    partIndices,
    affordanceIndices,
  );
  const anchoredEnd = locateSpanArchetype(
    archetype,
    span.to,
    parts,
    affordances,
    partIndices,
    affordanceIndices,
  );
  const fromExtension = overhang(archetype, span.id, span.from);
  const toExtension = overhang(archetype, span.id, span.to);
  if (
    !anchoredStart.success ||
    !anchoredEnd.success ||
    !fromExtension.success ||
    !toExtension.success
  )
    return {
      success: false,
      value: null,
      errors: [anchoredStart, anchoredEnd, fromExtension, toExtension]
        .flatMap((result) => result.success ? [] : result.errors),
    };
  const start: IAutoMovieVector3 = anchoredStart.value;
  const end: IAutoMovieVector3 = anchoredEnd.value;
  const fromOverhang: number = fromExtension.value;
  const toOverhang: number = toExtension.value;
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(end, start);
  const distance: number = Math.hypot(offset.x, offset.y, offset.z);
  if (
    !Number.isFinite(span.radius) || span.radius <= 0 ||
    (span.length !== null &&
      (!Number.isFinite(span.length) ||
      span.length < 0)) ||
    distance === 0 ||
    !Number.isFinite(distance)
  )
    return refuse(
      archetype,
      span.id,
      distance,
      "span geometry and held overhang need distinct anchors for an extension",
    );
  let from: IAutoMovieVector3 = start;
  let to: IAutoMovieVector3 = end;
  let length: number = distance;
  if (fromOverhang > 0 || toOverhang > 0) {
    const direction: IAutoMovieVector3 = {
      x: offset.x / distance,
      y: offset.y / distance,
      z: offset.z / distance,
    };
    if (fromOverhang > 0)
      from = AutoMovieCoreVector3.subtract(
        start,
        AutoMovieCoreVector3.scale(direction, fromOverhang),
      );
    if (toOverhang > 0)
      to = AutoMovieCoreVector3.add(
        end,
        AutoMovieCoreVector3.scale(direction, toOverhang),
      );
    length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    if (length === 0 || !Number.isFinite(length))
      return refuse(
        archetype,
        span.id,
        length,
        "the extended span cannot be represented as geometry",
      );
  }
  return {
    success: true,
    value: {
      from,
      to,
      length,
      slack: span.length !== null && length < span.length,
    },
  };
}

/**
   * A held extension is a physical length, never a missing or negative anchor.
   */
function overhang(
  archetype: string,
  id: string,
  end: AutoMovieArchetypeSpan.IEnd,
): AutoMovieArchetype.IAdmission<number> {
  const value: number = end.overhang === undefined ? 0 : end.overhang;
  if (
    !Number.isFinite(value) || value < 0 ||
    (end.affordance === undefined && end.overhang !== undefined)
  )
    return refuse(
      archetype,
      id,
      value,
      "held overhang must be a nonnegative affordance-end length",
    );
  return { success: true, value };
}

/**
   * One existing refusal type carries the original physical request.
   */
function refuse(
  archetype: string,
  id: string,
  value: unknown,
  reason: string,
): ReturnType<typeof refuseArchetypeOperation> {
  return refuseArchetypeOperation({
    kind: "parameter",
    archetype,
    axis: id,
    value,
    feasible: null,
    reason,
    fix: "supply distinct anchors and compatible explicitly held line directions",
  });
}
