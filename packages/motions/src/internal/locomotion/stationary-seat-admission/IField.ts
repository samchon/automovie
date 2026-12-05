import type { Data } from "./Data";

/**
 * One own property of a captured input record.
 */
export interface IField {
  name: string;
  enumerable: boolean;
  value: Data;
}
