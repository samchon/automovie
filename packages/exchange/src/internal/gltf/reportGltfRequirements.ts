import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { GLTF_READ_EXTENSIONS } from "./GLTF_READ_EXTENSIONS";
import type { IGltfStructure } from "./IGltfStructure";

/**
 * Tells each extension that the file requires and the drawn appearance does not know.
 * One that a material states is told or read there.
 */
export function reportGltfRequirements(
  { document }: IGltfStructure,
  findings: IAutoMovieGltfInspection.IFinding[],
): void {
  if (!Array.isArray(document.extensionsRequired)) return;
  const known: Set<unknown> = new Set(GLTF_READ_EXTENSIONS);
  if (Array.isArray(document.materials))
    for (const material of document.materials)
      for (const name of Object.keys(material?.extensions ?? {})) known.add(name);
  for (const [index, name] of document.extensionsRequired.entries())
    if (!known.has(name))
      findings.push({
        path: `extensionsRequired[${index}]`,
        reason: `The file requires ${name}, which is not read. What depends on it is missing or drawn without it.`,
      });
}
