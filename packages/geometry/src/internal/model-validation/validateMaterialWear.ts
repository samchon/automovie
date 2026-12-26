import type {
  IAutoMovieMaterialWear,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { validateColor } from "../validation-diagnostics/validateColor";
import { validateFractal } from "./validateFractal";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Admit one material's wear record: a safe-integer seed within [0, 2³² − 1],
 * an angle between 0 and 180 degrees, at least one layer, and in each layer a
 * direction with a length for one that states it, a linear colour, a roughness within [0, 1], a width above
 * zero, an amount within (0, 1] and the octaves of a noise that it states. An
 * absent record is left alone; findings are reported at each field's own path.
 *
 * @param wear The `wear` field.
 * @param path Diagnostic path of the field.
 * @param collector Caller-owned sink receiving findings in field order.
 */
export function validateMaterialWear(
  wear: IAutoMovieMaterialWear | undefined,
  path: string,
  collector: IAutoMovieViolationAppendSink.IPositiveRangeItems,
): void {
  if (wear === undefined) return;
  if (wear.seed < 0 || wear.seed > 4294967295)
    collector.push(
      "range",
      `${path}.seed`,
      "wear seed must be a safe integer within [0, 4294967295]",
      wear.seed,
    );
  if (wear.angle <= 0 || wear.angle >= 180)
    collector.push(
      "range",
      `${path}.angle`,
      "wear angle must lie between 0 and 180 degrees",
      wear.angle,
    );
  if (wear.layers.length === 0)
    collector.push(
      "type",
      `${path}.layers`,
      "wear needs at least one layer",
      wear.layers,
    );
  for (const [index, layer] of wear.layers.entries()) {
    const at: string = `${path}.layers[${index}]`;
    const { toward } = layer;
    if (toward && !(hypotBinary64(toward.x, toward.y, toward.z) > 0))
      collector.push(
        "range",
        `${at}.toward`,
        "wear direction must have a length",
        toward,
      );
    validateColor(layer.color, `${at}.color`, collector);
    collector.range(`${at}.roughness`, layer.roughness, 0, 1, "wear roughness");
    collector.positive(`${at}.width`, layer.width, "wear width");
    if (layer.amount <= 0 || layer.amount > 1)
      collector.push(
        "range",
        `${at}.amount`,
        "wear amount must lie within (0, 1]",
        layer.amount,
      );
    if (layer.noise !== undefined)
      validateFractal(layer.noise, `${at}.noise`, collector);
  }
}
