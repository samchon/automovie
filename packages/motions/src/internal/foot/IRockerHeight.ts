/** The height of a socket on a lateral rocker, omitting its constant X term. */
export interface IRockerHeight {
  sine: number;
  cosine: number;
  at(angle: number): number;
  angle(height: number): number;
}
