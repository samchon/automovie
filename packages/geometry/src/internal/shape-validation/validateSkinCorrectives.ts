import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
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
  jointNames: ReadonlySet<string>,
  collector: IAutoMovieViolationAppendRangeSink,
): void {
  const { network, joints, swings, turns, carriers, moved, places, reflection, folds } =
    correctives;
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
  folds?.places.forEach(
    (fold: IAutoMovieMeshSkinCorrectives.IFold, i: number): void => {
      const at: string = `${path}.folds.places[${i}]`;
      for (const axis of ["x", "y", "z"] as const)
        if (fold.radius[axis] <= 0)
          collector.push(
            "range",
            `${at}.radius.${axis}`,
            `a fold's radius must be above zero, but was ${fold.radius[axis]}`,
            fold.radius[axis],
          );
      if (fold.to <= fold.from)
        collector.push(
          "range",
          `${at}.to`,
          `a fold must end past where it sets in, but runs from ${fold.from} to ${fold.to}`,
          fold.to,
        );
      fold.swings.forEach(
        (swing: IAutoMovieMeshSkinCorrectives.ISwing, k: number): void => {
          bone(swing.bone, `${at}.swings[${k}].bone`);
          bone(swing.parent, `${at}.swings[${k}].parent`);
        },
      );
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
  validateBufferLength(
    carriers,
    turns.length / 4,
    `${path}.carriers`,
    "every blend slot of the template needs one carrier",
    collector,
  );
  carriers.forEach((joint: AutoMovieSkinJoint, i: number): void => {
    if (!jointNames.has(joint))
      collector.push(
        "type",
        `${path}.carriers[${i}]`,
        `the correctives ride "${joint}", which is neither a bone nor a helper of this model's skeleton`,
        joint,
      );
  });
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
  rows(places, network.vertices, `${path}.places`);
  const listed: number = places.starts.length - 1;
  if (listed < moved.length)
    collector.push(
      "range",
      `${path}.places.starts`,
      `the places must list all ${moved.length} moved vertices, but list ${listed}`,
      listed,
    );
  for (let k: number = 0; k < places.values.length; ++k)
    collector.range(
      `${path}.places.values[${k}]`,
      places.values[k]!,
      0,
      1,
      "share",
    );
  if (reflection !== undefined) {
    validateBufferLength(
      reflection,
      moved.length,
      `${path}.reflection`,
      "a moved vertex needs one reflected row",
      collector,
    );
    for (let i: number = 0; i < reflection.length; ++i)
      if (
        !Number.isInteger(reflection[i]!) ||
        reflection[i]! < 0 ||
        reflection[i]! >= listed
      )
        collector.push(
          "range",
          `${path}.reflection[${i}]`,
          `a reflected row must lie in [0, ${listed - 1}], but was ${reflection[i]}`,
          reflection[i],
        );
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
