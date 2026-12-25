import { AutoMovieGeometryText } from "@automovie/geometry";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { integerIndex } from "../properties/integerIndex";
import { object } from "../properties/object";
import { optionalObject } from "../properties/optionalObject";

/**
 * Reads the joint maps of `KHR_character_skeleton_mapping`, in code-unit order of
 * their names and of their joints.
 *
 * The vocabulary and joint names are the file's own and are checked against no
 * list. Two joints may name one node. An entry without a name or a node is left out
 * with a finding.
 *
 * @reference The draft extension in pull request 2512 of KhronosGroup/glTF at
 *   d854c22fd66fab9140190823277fe36c91b4573f.
 */
export function readSkeletonMappings(
  document: Record<string, unknown>,
  nodes: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieGltfInspection.IMapping[] {
  const declared: unknown = optionalObject(document.extensions, "extensions")[
    EXTENSION
  ];
  if (declared === undefined) return [];
  const path: string = `extensions.${EXTENSION}`;

  /** Reads what a dictionary names, by its keys in code-unit order. */
  function entries<Entry>(
    from: () => unknown,
    place: string,
    read: (name: string, value: unknown, at: string) => Entry,
  ): Entry[] {
    const listed: [string, unknown][] = takePart(
      findings,
      (): [string, unknown][] => {
        const found: [string, unknown][] = Object.entries(object(from(), place));
        if (found.length === 0)
          throw new ImportFault(place, "It names nothing.");
        return found;
      },
      [],
      "It was left out.",
    );
    return listed
      .sort(([left]: [string, unknown], [right]: [string, unknown]): number =>
        AutoMovieGeometryText.compareCodeUnits(left, right),
      )
      .flatMap(([name, value]: [string, unknown]): Entry[] =>
        takePart(
          findings,
          (): Entry[] => {
            const at: string = `${place}.${name}`;
            if (name === "") throw new ImportFault(at, "The name is empty.");
            return [read(name, value, at)];
          },
          [],
          "The entry was left out.",
        ),
      );
  }
  return entries(
    (): unknown => object(declared, path).skeletalRigMappings,
    `${path}.skeletalRigMappings`,
    (
      vocabulary: string,
      joints: unknown,
      place: string,
    ): IAutoMovieGltfInspection.IMapping => ({
      vocabulary,
      entries: entries(
        (): unknown => joints,
        place,
        (
          joint: string,
          value: unknown,
          at: string,
        ): IAutoMovieGltfInspection.IMappedJoint => {
          const { node }: Record<string, unknown> = object(value, at);
          integerIndex(node, nodes, `${at}.node`, true);
          return { joint, node: node as number };
        },
      ),
    }),
  ).filter(
    ({ entries: joints }: IAutoMovieGltfInspection.IMapping): boolean =>
      joints.length !== 0,
  );
}

const EXTENSION: string = "KHR_character_skeleton_mapping";
