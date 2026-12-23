import { AutoMovieGeometryText } from "@automovie/geometry";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { integerIndex } from "../properties/integerIndex";
import { object } from "../properties/object";
import { optionalObject } from "../properties/optionalObject";

const EXTENSION: string = "KHR_character_skeleton_mapping";

/**
 * Reads the joint maps of `KHR_character_skeleton_mapping`, in code-unit order of
 * their names and of their joints.
 *
 * The vocabulary and joint names are the file's own and are checked against no
 * list. Two joints may name one node.
 *
 * @reference The draft extension in pull request 2512 of KhronosGroup/glTF at
 *   d854c22fd66fab9140190823277fe36c91b4573f.
 */
export function readSkeletonMappings(
  document: Record<string, unknown>,
  nodes: number,
): IAutoMovieGltfInspection.IMapping[] {
  const declared: unknown = optionalObject(document.extensions, "extensions")[
    EXTENSION
  ];
  if (declared === undefined) return [];
  const path: string = `extensions.${EXTENSION}`;
  return entries(
    object(declared, path).skeletalRigMappings,
    `${path}.skeletalRigMappings`,
  ).map(
    ([vocabulary, joints]: [string, unknown]): IAutoMovieGltfInspection.IMapping => {
      const place: string = `${path}.skeletalRigMappings.${vocabulary}`;
      return {
        vocabulary,
        entries: entries(joints, place).map(
          ([joint, value]: [string, unknown]): IAutoMovieGltfInspection.IMappedJoint => {
            const { node }: Record<string, unknown> = object(
              value,
              `${place}.${joint}`,
            );
            integerIndex(node, nodes, `${place}.${joint}.node`, true);
            return { joint, node: node as number };
          },
        ),
      };
    },
  );
}

/** Reads a dictionary that must name something, by its keys in code-unit order. */
function entries(value: unknown, path: string): [string, unknown][] {
  const listed: [string, unknown][] = Object.entries(object(value, path));
  if (listed.length === 0 || listed.some(([key]: [string, unknown]): boolean => key === ""))
    throw new Error(`${path} needs at least one entry and no empty name.`);
  return listed.sort(([left]: [string, unknown], [right]: [string, unknown]): number =>
    AutoMovieGeometryText.compareCodeUnits(left, right),
  );
}
