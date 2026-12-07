/** A cell centre and its finite-difference stencil on a single grid axis. */
export interface IFluidSurfaceAxisCell {
  readonly offset: number;
  readonly center: number;
  readonly uv: number;
  readonly before: number;
  readonly after: number;
  readonly span: number;
}
