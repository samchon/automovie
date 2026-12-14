/** The material, environment or graphic that reads an asset. */
export interface IAssetConsumer {
  kind: "material-texture" | "scene-environment" | "surface-graphic";
  id: string;
}
