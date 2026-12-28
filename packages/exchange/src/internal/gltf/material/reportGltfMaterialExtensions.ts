import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { GLTF_MATERIAL_MEMBERS } from "./GLTF_MATERIAL_MEMBERS";

/**
 * Tells the extensions of a material, and the members of known ones, that are not read.
 *
 * @param path Address of the material in the file.
 */
export function reportGltfMaterialExtensions(
  extensions: Readonly<Record<string, unknown>>,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): void {
  for (const [name, extension] of Object.entries(extensions)) {
    const read: readonly string[] | undefined = Object.hasOwn(
      GLTF_MATERIAL_MEMBERS,
      name,
    )
      ? GLTF_MATERIAL_MEMBERS[name]
      : undefined;
    if (read === undefined) {
      findings.push({
        path: `${path}.extensions.${name}`,
        reason:
          "The material extension is not read. The material was read without it.",
      });
      continue;
    }
    if (typeof extension !== "object" || extension === null) continue;
    for (const [member, value] of Object.entries(extension))
      if (
        !read.includes(member) &&
        member !== "extensions" &&
        member !== "extras" &&
        !(member === "specularColorFactor" && isWhite(value))
      )
        findings.push({
          path: `${path}.extensions.${name}.${member}`,
          reason:
            "The member is not read. The rest of the extension was read without it.",
        });
  }
}

/** Whether a colour factor is the default, which changes nothing. */
function isWhite(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every((channel: unknown): boolean => channel === 1)
  );
}
