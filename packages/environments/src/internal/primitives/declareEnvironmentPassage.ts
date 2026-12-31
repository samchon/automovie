import { AutoMovieEnvironmentFeature } from "../../primitives/AutoMovieEnvironmentFeature";
import type { IAutoMovieEnvironmentPassage } from "@automovie/interface";


/**
 * A bridge, ramp or flight of stairs, as a declaration for the environment
 * compiler.
 *
 * An end named as `{ opening }` is fitted: it takes the opening's clear section
 * and is reported when the anchor has none. A path tuple or `{ anchor }` lands
 * on the anchor alone.
 *
 * @param props The two ends, the way between them and the span's dimensions.
 */
export function declareEnvironmentPassage(
  props: AutoMovieEnvironmentFeature.IPassageProps,
): IAutoMovieEnvironmentPassage {
  return {
    type: "passage",
    from: readAnchor(props.from),
    to: readAnchor(props.to),
    fit: (["from", "to"] as const).filter((end): boolean => {
      const endpoint: AutoMovieEnvironmentFeature.IPassageEndpoint = props[end];
      return Boolean(endpoint) && "opening" in endpoint && endpoint.type !== "anchor";
    }),
    form: props.form,
    ...(props.over === undefined ? {} : { over: props.over }),
    ...(props.direction === undefined ? {} : { direction: props.direction }),
    ...(props.support === undefined ? {} : { support: props.support }),
    width: props.width,
    ...(props.clearHeight === undefined ? {} : { headroom: props.clearHeight }),
    finish: AutoMovieEnvironmentFeature.finish({ color: props.color, stated: props.finish }),
  };
}

function readAnchor(
  endpoint: AutoMovieEnvironmentFeature.IPassageEndpoint,
): IAutoMovieEnvironmentPassage["from"] {
  // The span keeps a missing end, which the compiler reports there beside the other entries.
  if (!endpoint || !("anchor" in endpoint || "opening" in endpoint)) return endpoint;
  return endpoint.type === "anchor" ? endpoint.anchor : endpoint.opening;
}
