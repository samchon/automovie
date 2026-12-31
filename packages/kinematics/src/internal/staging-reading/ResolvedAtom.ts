import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
} from "@automovie/interface";

/** What a statement names, with the field and the record in which it stands. */
export type ResolvedAtom = Named & {
  /** The field, from the statement on. */
  readonly path: AutoMovieGeometryRigReadingOperations.ReadingPath;

  /** The record that has the field. */
  readonly owner: Readonly<Record<string, unknown>>;
};

/** Something that a statement names, as its name was found. */
type Named =
  | { readonly type: "frame"; readonly index: number; readonly frame: IAutoMovieResolvedFrame }
  | { readonly type: "set"; readonly set: IAutoMovieResolvedSet }
  | { readonly type: "coordinate"; readonly use: IAutoMovieResolvedCoordinateUse }
  | { readonly type: "body"; readonly body: number }
  | { readonly type: "statement"; readonly statement: number }
  | { readonly type: "moment"; readonly moment: number };
