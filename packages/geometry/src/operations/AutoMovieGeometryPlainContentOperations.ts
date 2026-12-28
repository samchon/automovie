/**
 * One fixed form of plain data as bytes, so that a value is named by its content, and copies of such data.
 *
 * @module
 */
export type { IPlainEncoding as IEncoding } from "../internal/plain-content/IPlainEncoding";
export type { IPlainPart as IPart } from "../internal/plain-content/IPlainPart";
export { PLAIN_BUFFERS } from "../internal/plain-content/PLAIN_BUFFERS";
export { PLAIN_KINDS } from "../internal/plain-content/PLAIN_KINDS";
export { PLAIN_LARGE } from "../internal/plain-content/PLAIN_LARGE";
export { comparePlainKeys } from "../internal/plain-content/comparePlainKeys";
export { copyPlainContent } from "../internal/plain-content/copyPlainContent";
export { decodePlainContent } from "../internal/plain-content/decodePlainContent";
export { digestPlainContent } from "../internal/plain-content/digestPlainContent";
export { digestPlainPart } from "../internal/plain-content/digestPlainPart";
export { encodePlainContent } from "../internal/plain-content/encodePlainContent";
export { writePlainBytes } from "../internal/plain-content/writePlainBytes";
