/** Release the current bake, including any partially bound state. */
export interface IClearBakeRequest {
  readonly type: "clear-bake";
  readonly batchId: number;
}
