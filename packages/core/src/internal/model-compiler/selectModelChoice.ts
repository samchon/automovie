import type {
  IAutoMovieModelChoice,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import type { IModelSelection } from "./IModelSelection";
import { collectModelOptionDimensions } from "./collectModelOptionDimensions";
import { createModelError } from "./createModelError";

/**
 * Select one axis's option and take over what it fixes, opens and offers next.
 *
 * @param root The draw's random stream, or `null` without a seed.
 */
export function selectModelChoice(
  draw: IAutoMovieModelDraw,
  root: string | null,
  axis: string,
  choice: IAutoMovieModelChoice,
  selection: IModelSelection,
): void {
  const names: string[] = Object.keys(choice.options);
  for (const name of names)
    collectModelOptionDimensions(choice.options[name]!, selection.foreign);
  if (choice.value !== undefined && !names.includes(choice.value)) {
    selection.errors.push(
      createModelError({
        kind: "parameter",
        archetype: draw.family,
        axis,
        value: choice.value,
        feasible: { kind: "alternatives", values: names },
        reason: `${axis} "${choice.value}" is not one this variant makes`,
        fix: `set ${axis} to one of the listed values`,
      }),
    );
    return;
  }
  if (names.length === 0) return;

  const name: string =
    choice.value !== undefined
      ? choice.value
      : root === null
        ? names[0]!
        : names[
            Math.min(
              Math.floor(
                names.length * createRandom(deriveSeed(root, axis)).float(0),
              ),
              names.length - 1,
            )
          ]!;
  const option: IAutoMovieModelOption = choice.options[name]!;
  selection.choices[axis] = name;
  for (const [dimension, band] of Object.entries(option.bands ?? {}))
    if (band !== undefined && !Object.hasOwn(selection.figures, dimension)) {
      selection.bands[dimension] = band;
      delete selection.unmeasured[dimension];
    }
  for (const [dimension, figure] of Object.entries(option.figures ?? {})) {
    if (figure === undefined) continue;
    const given: number | undefined = draw.fixed?.[dimension];
    if (given !== undefined)
      selection.errors.push(
        createModelError({
          kind: "parameter",
          archetype: draw.family,
          axis: dimension,
          value: given,
          feasible: { kind: "alternatives", values: names },
          reason: `${dimension} is the ${axis} ${name}'s own figure, ${figure}`,
          fix: `leave ${dimension} out, and give the ${axis} whose ${dimension} you want`,
        }),
      );
    selection.values[dimension] = figure;
    selection.figures[dimension] = axis;
    delete selection.bands[dimension];
    delete selection.unmeasured[dimension];
  }
  for (const [dimension, law] of Object.entries(option.laws ?? {}))
    if (law !== undefined) {
      selection.laws[dimension] = law;
      delete selection.unmeasured[dimension];
    }
  for (const [dimension, unmeasured] of Object.entries(option.unmeasured ?? {}))
    if (
      unmeasured !== undefined &&
      !Object.hasOwn(selection.figures, dimension)
    ) {
      selection.unmeasured[dimension] = unmeasured;
      delete selection.bands[dimension];
      delete selection.laws[dimension];
    }
  for (const [dimension, band] of Object.entries(option.narrows ?? {}))
    if (band !== undefined) selection.narrows.push([dimension, band]);
  for (const [inner, next] of Object.entries(option.choices ?? {}))
    selectModelChoice(draw, root, inner, next, selection);
}
