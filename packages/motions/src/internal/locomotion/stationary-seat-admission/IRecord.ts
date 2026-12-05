import type { IField } from "./IField";

/**
 * A captured plain object or array: its prototype and ordered own fields.
 */
export interface IRecord {
  prototype: object | null;
  fields: readonly IField[];
}
