import { AutoMovieEngineWind, type IAutoMovieEngineRefusal } from "@automovie/engine";
import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import { flutter } from "./flutter";

/**
 * Stage a falling leaf, card or sheet in the shot's wind field.
 *
 * Prepare the wind once and use its world position and film-second reader
 * throughout the fall. The displayed plan retains the fall's `landing` cue.
 *
 * @param props The entity, plate and release, and the shot's wind.
 * @returns The plan or the original wind or fall refusal.
 * @see AutoMovieEngineWind.prepare
 * @see flutter
 */
export function flutterInWind<Link extends string>(
  props: AutoMovieMotionProp.IWindFlutter<Link>,
): AutoMovieMotionProp.IRootResult<Link> | IAutoMovieEngineRefusal<AutoMovieEngineWind.RefusalKind> {
  const { entity, motion, wind }: AutoMovieMotionProp.IWindFlutter<Link> = props;
  const field: ReturnType<typeof AutoMovieEngineWind.prepare> =
    AutoMovieEngineWind.prepare(wind);
  return field.success
    ? flutter({ entity, motion: { ...motion, wind: field.value.at } })
    : field;
}
