import type { IHumanNativeBuildParams } from "../native-scaling/IHumanNativeBuildParams";
import { HUMAN_F1_NATIVE_BUILD_PARAMS } from "./HUMAN_F1_NATIVE_BUILD_PARAMS";
import { buildHumanF1NativeRoots } from "../../root-attachment/f1-native-roots/buildHumanF1NativeRoots";

/** F1 entry to the native root builder shared by full and tape requests. */
export namespace AutoMovieHumanF1NativeRoots {
  /** Generate the requested roots from the prepared source definitions. */
  export function create(
    context: Parameters<typeof buildHumanF1NativeRoots>[0],
    preset: IHumanNativeBuildParams = HUMAN_F1_NATIVE_BUILD_PARAMS,
  ): ReturnType<typeof buildHumanF1NativeRoots> {
    return buildHumanF1NativeRoots(context, preset);
  }
}
