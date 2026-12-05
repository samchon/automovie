import type { IField } from "./IField";

export interface IRecord {
  prototype: object | null;
  fields: readonly IField[];
}
