import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../IGltfStructure";
import { object } from "../properties/object";
import { optionalName } from "../properties/optionalName";
import { requiredArray } from "../properties/requiredArray";
import { readSkinnedPrimitive } from "./readSkinnedPrimitive";

/**
 * Reads every skin with the joints that move a vertex of any mesh bound to it.
 *
 * Each pair of a mesh and a skin is read once, however many nodes bind it.
 *
 * @reference Khronos glTF 2.0 specification, section 3.7.3 "Skins".
 */
export function readGltfSkins(
  { nodes, meshes, skins, source }: IGltfStructure,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieGltfInspection.ISkin[] {
  const read: IAutoMovieGltfInspection.ISkin[] = skins.map(
    (value: unknown, index: number): IAutoMovieGltfInspection.ISkin => {
      const path: string = `skins[${index}]`;
      const skin: Record<string, unknown> = object(value, path);
      return {
        index,
        name: optionalName(skin.name, path),
        joints: [...requiredArray(skin.joints, `${path}.joints`)] as number[],
        weighted: [],
      };
    },
  );
  const moving: Set<number>[] = skins.map((): Set<number> => new Set<number>());
  const bindings: Set<string> = new Set<string>();
  for (const [index, value] of nodes.entries()) {
    const node: Record<string, unknown> = object(value, `nodes[${index}]`);
    if (node.skin === undefined) continue;
    if (node.mesh === undefined)
      throw new Error(`nodes[${index}] binds a skin without a mesh.`);
    const binding: string = `${node.mesh as number} ${node.skin as number}`;
    if (bindings.has(binding)) continue;
    bindings.add(binding);
    const path: string = `meshes[${node.mesh as number}]`;
    const primitives: unknown[] = requiredArray(
      object(meshes[node.mesh as number], path).primitives,
      `${path}.primitives`,
    );
    const { joints }: IAutoMovieGltfInspection.ISkin = read[node.skin as number]!;
    for (const [place, primitive] of primitives.entries())
      for (const joint of readSkinnedPrimitive({
        source,
        primitive: object(primitive, `${path}.primitives[${place}]`),
        path: `${path}.primitives[${place}]`,
        joints: joints.length,
        findings,
      }))
        moving[node.skin as number]!.add(joints[joint]!);
  }
  for (const [index, skin] of read.entries())
    skin.weighted = [...moving[index]!].sort(
      (left: number, right: number): number => left - right,
    );
  return read;
}
