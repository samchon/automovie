import type { IProductionPackage } from "./IProductionPackage";

/** The packages a manifest needs when its program runs. */
export function listRuntimeDependencies(
  manifest: IProductionPackage.IManifest,
): string[] {
  return [
    manifest.dependencies,
    manifest.optionalDependencies,
    manifest.peerDependencies,
  ].flatMap((names: Record<string, string> | undefined): string[] =>
    Object.keys(names ?? {}),
  );
}
