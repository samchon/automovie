import type { ISkinKeyRequest } from "./ISkinKeyRequest";
import type { ISkinKeySource } from "./ISkinKeySource";

/** What a page tells a worker that solves skin keys. */
export type ISkinKeyWorkerInput =
  | {
      readonly type: "open";
      /** The skin's number, which later messages name it by. */
      readonly skin: number;
      readonly source: ISkinKeySource;
    }
  | {
      readonly type: "solve";
      readonly skin: number;
      readonly request: ISkinKeyRequest;
    }
  | {
      readonly type: "shade";
      readonly skin: number;
      readonly request: ISkinKeyRequest;
      readonly offsets: Float64Array | null;
    }
  | { readonly type: "close"; readonly skin: number };
