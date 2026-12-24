import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { takePart } from "../../fault/takePart";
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
  const places: number[][] = skins.map(
    (value: unknown, index: number): number[] =>
      requiredArray(
        object(value, `skins[${index}]`).joints,
        `skins[${index}].joints`,
      ) as number[],
  );
  const moving: Set<number>[] = skins.map((): Set<number> => new Set<number>());
  const bindings: Set<string> = new Set<string>();
  for (const [index, value] of nodes.entries()) {
    const node: Record<string, unknown> = object(value, `nodes[${index}]`);
    if (node.skin === undefined) continue;
    if (node.mesh === undefined) {
      findings.push({
        path: `nodes[${index}].skin`,
        reason: "The node binds a skin without a mesh, so nothing moves by it.",
      });
      continue;
    }
    const binding: string = `${node.mesh as number} ${node.skin as number}`;
    if (bindings.has(binding)) continue;
    bindings.add(binding);
    const path: string = `meshes[${node.mesh as number}].primitives`;
    const primitives: unknown[] = requiredArray(
      object(meshes[node.mesh as number], path).primitives,
      path,
    );
    for (const [place, primitive] of primitives.entries()) {
      if (primitive === null) continue;
      const at: string = `${path}[${place}]`;
      for (const joint of takePart(
        findings,
        (): Set<number> =>
          readSkinnedPrimitive({
            source,
            primitive: object(primitive, at),
            path: at,
            joints: places[node.skin as number]!,
            findings,
          }),
        new Set<number>(),
        "No weight of the primitive was read.",
      ))
        moving[node.skin as number]!.add(joint);
    }
  }
  return skins.map(
    (value: unknown, index: number): IAutoMovieGltfInspection.ISkin => {
      const path: string = `skins[${index}]`;
      return {
        index,
        name: optionalName(object(value, path).name, path, findings),
        joints: places[index]!.filter((node: number): boolean => node !== -1),
        weighted: [...moving[index]!].sort(
          (left: number, right: number): number => left - right,
        ),
      };
    },
  );
}
