import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

import type { StatementFields } from "./StatementFields";

/**
 * What one field of a statement holds.
 *
 * - `value`: text, a choice or plain data that nothing looks up. With `sided` it is the
 *   pieces of a route or a place on a surface, which tell left from right.
 * - `number`: a number or what it depends on. `scalar` may also be a curve, and `duration`
 *   also a reach. Text and `null` in their place are left alone.
 * - `until`: the moment at which something is over, or the seconds that it takes.
 * - `vector`: a place, a direction or a turning speed in the axes of the frame that the
 *   field `axes` of an enclosing record names. With `unit` its length is 1.
 * - `rotation` and `transform`: the attitude, or the whole place, of what `of` names in the
 *   axes of `axes`. Absent, the root link of the body.
 * - `values`: values of coordinates of the statement's own body.
 * - `bounds`: the least and the greatest value of the measure beside it.
 */
export type StatementField =
  | { readonly type: "value"; readonly sided?: boolean }
  | { readonly type: "number" | "scalar" | "duration" | "until"; readonly bounds: AutoMovieGeometryRigReadingOperations.INumberBounds }
  | { readonly type: "vector"; readonly holds: "place" | "direction" | "spin"; readonly axes: string; readonly unit?: boolean }
  | { readonly type: "rotation"; readonly axes: string; readonly of: string }
  | { readonly type: "transform"; readonly axes: string }
  | { readonly type: "directions"; readonly axes: string }
  | { readonly type: "moment" | "interval" | "window" | "frame" | "coordinate" | "values" | "bounds" | "body" | "set" | "part" | "statement" | "measure" | "predicate" }
  | { readonly type: "list"; readonly of: StatementField }
  | { readonly type: "record"; readonly fields: StatementFields }
  | { readonly type: "union"; readonly of: Readonly<Record<string, StatementFields>> };
