import type { IAutoMovieCompilerLocation } from "../../compiler";

/** Only source positions are metadata. Keep ordinary location fields. */
export type IName<Value, Name extends keyof Value> = Name extends "location"
  ? Value extends Partial<Record<"location", IAutoMovieCompilerLocation>> ? never : Name
  : Name;
