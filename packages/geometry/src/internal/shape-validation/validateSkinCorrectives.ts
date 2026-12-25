import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import type { IViolationAppendRangeSink } from "../validation-diagnostics/IViolationAppendRangeSink";

/**
 * Require a skin's folds to read declared bones and to move existing vertices.
 */
export function validateSkinCorrectives(
  correctives: IAutoMovieMeshSkinCorrectives,
  vertexCount: number,
  path: string,
  boneNames: ReadonlySet<string>,
  collector: IViolationAppendRangeSink,
): void {
  const { moved, folds } = correctives;
  function bone(name: string, at: string): void {
    if (!boneNames.has(name))
      collector.push(
        "type",
        at,
        `the correctives read "${name}", which is not a link of this model's rig`,
        name,
      );
  }
  folds.forEach(
    (fold: IAutoMovieMeshSkinCorrectives.IFold, i: number): void => {
      const at: string = `${path}.folds[${i}]`;
      for (const axis of ["x", "y", "z"] as const)
        if (fold.radius[axis] <= 0)
          collector.push(
            "range",
            `${at}.radius.${axis}`,
            `a fold's radius must be above zero, but was ${fold.radius[axis]}`,
            fold.radius[axis],
          );
      if (!(fold.plateau >= 0 && fold.plateau < 1))
        collector.push(
          "range",
          `${at}.plateau`,
          `a fold's plateau must lie from 0 to below 1, but was ${fold.plateau}`,
          fold.plateau,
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
}
