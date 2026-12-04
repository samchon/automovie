import type { Builder } from "./Builder";

/**
 * One form adds its visible top and optional contacts to the drawn shaft.
 */
export type Decorate = (
  builder: Builder,
  height: number,
  shaftTop: number,
  shaftRadius: number,
) => void;
