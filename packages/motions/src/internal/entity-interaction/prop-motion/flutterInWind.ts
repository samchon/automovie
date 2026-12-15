import {
  AutoMovieCoreWind,
  type AutoMovieCorePhysicalProp,
} from "@automovie/core";

import type { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";
import { bindPropResult } from "./bindPropResult";
import { flutter } from "./flutter";

/**
 * Stage a falling leaf, card or sheet in the shot's wind field.
 *
 * @see AutoMovieCoreWind.prepare
 * @see flutter
 */
export function flutterInWind<Link extends string>(
  props: AutoMovieMotionProp.IWindFlutter<Link>,
): AutoMovieMotionProp.IRootResult<Link, AutoMovieCorePhysicalProp.RefusalKind | AutoMovieCoreWind.RefusalKind> {
  const { entity, motion, wind }: AutoMovieMotionProp.IWindFlutter<Link> = props;
  const field: ReturnType<typeof AutoMovieCoreWind.prepare> =
    AutoMovieCoreWind.prepare(wind);
  if (!field.success)
    return bindPropResult(entity, "flutterInWind", { ...field, value: null }, motion.start, {
        filmTime: motion.start, point: motion.from.position,
      }, motion.from);
  return flutter({ entity, motion: { ...motion, wind: field.value.at } });
}
