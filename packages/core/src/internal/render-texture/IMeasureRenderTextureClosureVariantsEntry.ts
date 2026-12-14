export interface IMeasureRenderTextureClosureVariantsEntry {
  assets: Set<string>;
  variant: string;
  materials: Set<string>;
  residents: Set<string>;
  bytes: number | null;
  allocations: number | null;
  runtimeOwners: Set<string>;
}
