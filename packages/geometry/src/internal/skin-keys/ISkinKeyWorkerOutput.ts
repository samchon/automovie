import type { ISkinSurface } from "./ISkinSurface";

/**
 * What a worker answers. It answers each `solve` and `shade` once, in their
 * order, and nothing else.
 */
export type ISkinKeyWorkerOutput =
  | { readonly type: "surface"; readonly surface: ISkinSurface }
  | { readonly type: "shading"; readonly shading: Int16Array }
  | { readonly type: "failure"; readonly message: string };
