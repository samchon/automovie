import type { IAutoMovieFurnishingRelation } from "@automovie/interface";

import type { AutoMovieCoreEnvironmentCompiler } from "../../environment/AutoMovieCoreEnvironmentCompiler";
import { fitsModelValue } from "../model-compiler/fitsModelValue";

/** Admit active room relations in declaration order before lowering them. */
export function checkFurnishingRelations(
  pieces: Readonly<Record<string, { readonly place: IAutoMovieFurnishingRelation }>>,
  overrides: Readonly<Record<string, unknown>>,
): AutoMovieCoreEnvironmentCompiler.IRelationFinding[] {
  const roles = Object.keys(pieces);
  const refusals: AutoMovieCoreEnvironmentCompiler.IRelationFinding[] = [];
  roles.forEach((role, at) => {
    if (!isOverridden(role)) check(role, at, pieces[role]!.place);
  });
  return refusals;

  function isOverridden(role: string): boolean {
    return Object.hasOwn(overrides, role);
  }

  function refuse(
    role: string,
    field: string,
    value: unknown,
    reason: string,
    fix: string,
  ): void {
    refusals.push({
      kind: "parameter",
      axis: `${role}.place.${field}`,
      value,
      reason,
      fix,
    });
  }

  /** Whether another piece stands before this one in record order. */
  function isEarlier(
    role: string,
    at: number,
    field: string,
    name: string,
  ): boolean {
    const found: number = roles.indexOf(name);
    if (found !== -1 && found < at) return true;
    refuse(
      role,
      field,
      name,
      found === -1
        ? `"${name}" names no piece of the room`
        : `"${name}" is a later piece; a relation names only an earlier one`,
      "Name a piece that is placed earlier in the room.",
    );
    return false;
  }

  function check(
    role: string,
    at: number,
    place: IAutoMovieFurnishingRelation,
  ): void {
    if (place.kind === "at") return;
    if (place.kind === "facing") {
      if (!fitsModelValue(place.distance, { minimum: 0 }))
        refuse(
          role,
          "distance",
          place.distance,
          "the piece needs a nonnegative distance",
          "Give the distance from the target in nonnegative metres.",
        );
      isEarlier(role, at, "target", place.target);
      return;
    }
    const { wall, after, offset, gap, elevation } = place;
    if (elevation !== undefined && !fitsModelValue(elevation, { minimum: 0 }))
      refuse(
        role,
        "elevation",
        elevation,
        "the piece needs a nonnegative elevation",
        "Place the piece at or above the room floor.",
      );
    if (after === undefined) {
      if (gap !== undefined)
        refuse(
          role,
          "gap",
          gap,
          "gap applies only with after",
          "Use offset to set the distance from the start of the wall.",
        );
      return;
    }
    if (offset !== undefined)
      refuse(
        role,
        "offset",
        offset,
        "offset applies only without after",
        "Use gap to set the distance from the earlier piece.",
      );
    if (!isEarlier(role, at, "after", after)) return;
    const before: IAutoMovieFurnishingRelation = pieces[after]!.place;
    if (isOverridden(after) || before.kind !== "wall" || before.wall !== wall)
      refuse(
        role,
        "after",
        after,
        `"${after}" is not on wall ${wall}`,
        "Name an earlier piece on the same wall.",
      );
  }
}
