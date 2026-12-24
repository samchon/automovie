import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { takePart } from "../../fault/takePart";
import { numericTuple } from "../properties/numericTuple";
import { object } from "../properties/object";
import { optionalName } from "../properties/optionalName";
import type { ISplitNodeMatrix } from "./ISplitNodeMatrix";
import { QUATERNION_LENGTH_TOLERANCE } from "./QUATERNION_LENGTH_TOLERANCE";
import { quaternionLength } from "./quaternionLength";
import { splitNodeMatrix } from "./splitNodeMatrix";

/** Exactly the length a node matrix has. */
const IDENTITY: readonly number[] = [
  1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
];

/**
 * Reads every node's local rest in source order.
 *
 * Omitted parts take the glTF defaults, and so does a malformed one, with a finding.
 * A scale keeps its sign and its zeros. A matrix is split, and one that has no such
 * parts is kept beside them with a finding. It comes before parts that the node
 * declares too. A rotation is brought to unit length, with a finding if its length
 * misses one by more than storage explains.
 *
 * @reference Khronos glTF 2.0 specification, section 3.5.3 "Transformations".
 */
export function readGltfNodes(
  values: unknown[],
  parentByIndex: readonly (number | undefined)[],
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieGltfInspection.INode[] {
  return values.map(
    (value: unknown, index: number): IAutoMovieGltfInspection.INode => {
      const path: string = `nodes[${index}]`;
      const node: Record<string, unknown> = object(value, path);
      const parent: number | undefined = parentByIndex[index];
      const identity: Pick<
        IAutoMovieGltfInspection.INode,
        "id" | "index" | "name" | "parent"
      > = {
        id: `node_${index}`,
        index,
        name: optionalName(node.name, path, findings),
        parent: parent === undefined ? null : `node_${parent}`,
      };
      const matrix: number[] | null =
        node.matrix === undefined
          ? null
          : takePart(
              findings,
              (): number[] => numericTuple(node.matrix, `${path}.matrix`, IDENTITY),
              null,
              "It was ignored.",
            );
      if (matrix !== null) {
        if (
          node.translation !== undefined ||
          node.rotation !== undefined ||
          node.scale !== undefined
        )
          findings.push({
            path,
            reason:
              "The node declares both a matrix and translation, rotation or scale. The matrix was read.",
          });
        const { transform, exact }: ISplitNodeMatrix = splitNodeMatrix(matrix);
        if (!exact)
          findings.push({
            path: `${path}.matrix`,
            reason:
              "The matrix is no product of a translation, a rotation and a scale.",
          });
        return { ...identity, transform, matrix: exact ? null : matrix };
      }
      function part(
        name: "translation" | "rotation" | "scale",
        fallback: readonly number[],
      ): readonly number[] {
        return takePart(
          findings,
          (): number[] => numericTuple(node[name], `${path}.${name}`, fallback),
          fallback,
          "The default was read.",
        );
      }
      const translation: readonly number[] = part("translation", [0, 0, 0]);
      const stored: readonly number[] = part("rotation", [0, 0, 0, 1]);
      const scale: readonly number[] = part("scale", [1, 1, 1]);
      const measured: number | null = quaternionLength(stored, 0);
      const rotation: readonly number[] =
        measured === null ? [0, 0, 0, 1] : stored;
      const length: number = measured ?? 1;
      if (measured === null)
        findings.push({
          path: `${path}.rotation`,
          reason: "The quaternion names no rotation. The node was read unturned.",
        });
      else if (Math.abs(length - 1) > QUATERNION_LENGTH_TOLERANCE)
        findings.push({
          path: `${path}.rotation`,
          reason: `The quaternion has the length ${length} and was divided by it.`,
        });
      return {
        ...identity,
        transform: {
          translation: {
            x: translation[0]!,
            y: translation[1]!,
            z: translation[2]!,
          },
          rotation: {
            x: rotation[0]! / length,
            y: rotation[1]! / length,
            z: rotation[2]! / length,
            w: rotation[3]! / length,
          },
          scale: { x: scale[0]!, y: scale[1]!, z: scale[2]! },
        },
        matrix: null,
      };
    },
  );
}
