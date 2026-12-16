/** Realize a static slice of detached pieces. */
export interface IPiecesRequest {
  readonly type: "pieces";
  readonly batchId: number;
  readonly tasks: readonly unknown[];
}
