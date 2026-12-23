/** What the items of one kind share, the items of one call, or null at the end. */
export type IWorkMessage =
  | { readonly share: number; readonly kind: string; readonly shared: unknown }
  | {
      readonly share: number;
      readonly run: number;
      readonly items: readonly unknown[];

      /** Shared by all threads, at the places of `WORK_COUNTERS`. */
      readonly counters: Int32Array;
    }
  | null;
