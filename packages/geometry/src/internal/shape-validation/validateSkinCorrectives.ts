import type {
  AutoMovieHumanoidBone,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieViolationAppendRangeSink,
} from "@automovie/interface";

import { validateBufferLength } from "./validateBufferLength";

/**
 * Require a skin's corrective network to read declared bones and to move
 * existing vertices by points of its own template.
 *
 * Every list is scanned once. The network's three tables belong to its
 * template, so only their shapes are compared with what reads them.
 */
export function validateSkinCorrectives(
  correctives: IAutoMovieMeshSkinCorrectives,
  vertexCount: number,
  path: string,
  boneNames: ReadonlySet<string>,
  collector: IAutoMovieViolationAppendRangeSink,
): void {
  const { network, joints, swings, turns, moved, corners, shares } = correctives;
  function bone(name: AutoMovieHumanoidBone, at: string): void {
    if (!boneNames.has(name))
      collector.push(
        "type",
        at,
        `the correctives read "${name}", which is not a bone of this model's skeleton`,
        name,
      );
  }
  joints.forEach(
    (joint: IAutoMovieMeshSkinCorrectives.IJoint, i: number): void => {
      bone(joint.bone, `${path}.joints[${i}].bone`);
      bone(joint.parent, `${path}.joints[${i}].parent`);
    },
  );
  swings.forEach(
    (swing: IAutoMovieMeshSkinCorrectives.ISwing, i: number): void => {
      bone(swing.bone, `${path}.swings[${i}].bone`);
      bone(swing.parent, `${path}.swings[${i}].parent`);
    },
  );
  rows(network.hidden, 6 * joints.length, `${path}.network.hidden`);
  rows(network.output, 3 * network.vertices, `${path}.network.output`);
  rows(network.blend, turns.length / 4, `${path}.network.blend`);
  validateBufferLength(
    network.output.starts,
    network.hidden.starts.length,
    `${path}.network.output.starts`,
    "both layers must list the same hidden units",
    collector,
  );
  validateBufferLength(
    network.blend.starts,
    network.vertices + 1,
    `${path}.network.blend.starts`,
    "the blend must list every template vertex",
    collector,
  );
  let last: number = -1;
  for (let i: number = 0; i < moved.length; ++i) {
    const vertex: number = moved[i]!;
    if (!Number.isInteger(vertex) || vertex <= last || vertex >= vertexCount)
      collector.push(
        "range",
        `${path}.moved[${i}]`,
        `moved vertices must increase within [0, ${vertexCount - 1}], but vertex ${vertex} follows ${last}`,
        vertex,
      );
    last = vertex;
  }
  places({ corners, shares }, path);
  if (correctives.reflection !== undefined)
    places(correctives.reflection, `${path}.reflection`);

  function places(
    { corners, shares }: IAutoMovieMeshSkinCorrectives.IPlaces,
    at: string,
  ): void {
    validateBufferLength(
      corners,
      3 * moved.length,
      `${at}.corners`,
      "a moved vertex needs three template vertices",
      collector,
    );
    validateBufferLength(
      shares,
      3 * moved.length,
      `${at}.shares`,
      "a moved vertex needs three shares",
      collector,
    );
    for (let i: number = 0; i < corners.length; ++i)
      if (
        !Number.isInteger(corners[i]!) ||
        corners[i]! < 0 ||
        corners[i]! >= network.vertices
      )
        collector.push(
          "range",
          `${at}.corners[${i}]`,
          `a corner must be a template vertex in [0, ${network.vertices - 1}], but was ${corners[i]}`,
          corners[i],
        );
    for (let i: number = 0; i < shares.length; ++i)
      collector.range(`${at}.shares[${i}]`, shares[i]!, 0, 1, "share");
  }

  function rows(
    { starts, columns, values }: IAutoMovieMeshSkinCorrectives.IRows,
    width: number,
    at: string,
  ): void {
    validateBufferLength(
      columns,
      values.length,
      `${at}.columns`,
      "a sparse row needs one column per value",
      collector,
    );
    if ((starts.at(-1) ?? -1) !== values.length)
      collector.push(
        "range",
        `${at}.starts`,
        `the last row must end at ${values.length}, but ended at ${starts.at(-1)}`,
        starts.at(-1),
      );
    for (let k: number = 0; k < columns.length; ++k)
      if (columns[k]! >= width) {
        collector.push(
          "range",
          `${at}.columns[${k}]`,
          `a column must lie in [0, ${width - 1}], but was ${columns[k]}`,
          columns[k],
        );
        break;
      }
  }
}
