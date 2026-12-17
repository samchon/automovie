/** A predicted descent exhausted representable motion at a winding boundary. */
export interface ISkirtRestart {
  readonly type: "restart";
  readonly face: number;
  readonly steps: number;
}
