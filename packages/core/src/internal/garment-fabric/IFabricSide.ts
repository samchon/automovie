export interface IFabricSide {
  readonly opposite: number;
  readonly length: number;
  /** Unit chart tangent and chart coordinates of the opposite point in that basis. */
  readonly x: number;
  readonly y: number;
  readonly along: number;
  readonly height: number;
  neighbor?: IFabricSide;
  bend?: number;
}
