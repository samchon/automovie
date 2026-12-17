import { AutoMovieCoreGroundImprint } from "@automovie/core";
import type { IAutoMovieConstraintError } from "@automovie/interface";

/** Prepare admitted contacts and map their findings to the original authored rows. */
export function finishImprintPreparation(
  ground: AutoMovieCoreGroundImprint.IProps["ground"],
  material: AutoMovieCoreGroundImprint.IMaterial,
  contacts: readonly (AutoMovieCoreGroundImprint.IContact & { index: number })[],
  errors: IAutoMovieConstraintError[],
): ReturnType<typeof AutoMovieCoreGroundImprint.prepare> {
  const result = AutoMovieCoreGroundImprint.prepare({
    ground,
    material,
    contacts,
  });
  if (!result.success)
    for (const error of result.errors)
      errors.push({
        ...error,
        path: error.path.replace(/^\$input\.contacts\[(\d+)\]/, (
          _path,
          index: string,
        ) =>
          `$input.contacts[${contacts[Number(index)]!.index}]`,
        ),
      });
  return errors.length === 0
    ? result
    : {
        success: false,
        value: null,
        errors,
        ...(result.warnings === undefined ? {} : { warnings: result.warnings }),
      };
}
