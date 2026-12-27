/** Non-uniform scale + rotation `KHR_texture_transform` queued for UV baking. */
export interface IBakedUvTransform {
  readonly sourceTexCoord: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly rotationRad: number;
}
