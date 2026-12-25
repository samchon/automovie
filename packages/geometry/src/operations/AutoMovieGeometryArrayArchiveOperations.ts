/**
 * One file for a document whose numbers stand in typed arrays.
 *
 * @module
 */
export type { IArrayDescription as IDescription } from "../internal/array-archive/IArrayDescription";
export type { IArrayForm as IForm } from "../internal/array-archive/IArrayForm";
export type { IReadArrayArchiveProps as IReadProps } from "../internal/array-archive/IReadArrayArchiveProps";
export type { IWriteArrayArchiveProps as IWriteProps } from "../internal/array-archive/IWriteArrayArchiveProps";
export { describeArrayArchive } from "../internal/array-archive/describeArrayArchive";
export { readArrayArchive } from "../internal/array-archive/readArrayArchive";
export { roundDirections } from "../internal/array-archive/roundDirections";
export { writeArrayArchive } from "../internal/array-archive/writeArrayArchive";
