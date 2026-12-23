/** How the neutral skin carries a point of cloth. */
export interface IGarmentBind {
  /** Skin rows of the face that holds the point of the skin nearest to the cloth. */
  readonly rows: readonly [number, number, number];

  /** Barycentric shares of the nearest point. None is negative and they add up to one. */
  readonly shares: readonly [number, number, number];

  /** Way in metres from each corner to the point of cloth on the neutral skin. */
  readonly ways: readonly [IGarmentBind.Vector, IGarmentBind.Vector, IGarmentBind.Vector];
}
export namespace IGarmentBind {
  export type Vector = readonly [x: number, y: number, z: number];
}
