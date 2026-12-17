import type {
  IAutoMovieEnvironmentPassage,
  IAutoMovieEnvironmentPassageForm,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { SPAN_THICKNESS } from "./SPAN_THICKNESS";

/**
 * A bridge, ramp or flight of stairs, as a declaration for the environment
 * compiler, with the defaults of `createPassage` of automovie `aae68a6b2c`
 * (`building-construction/createPassage.ts`).
 *
 * The compiler knows the clear passage of an opening by its anchor, so the two
 * ways to name an end state the same.
 *
 * @param props The two ends and the span's dimensions.
 */
export function declareEnvironmentPassage(
  props: AutoMovieArchetypeEnvironment.IPassageProps,
): IAutoMovieEnvironmentPassage {
  return {
    type: "passage",
    from: readAnchor(props.from),
    to: readAnchor(props.to),
    form: declareForm(props),
    width: props.width,
    ...(props.clearHeight === undefined ? {} : { headroom: props.clearHeight }),
    finish: { color: props.color ?? STONE, roughness: 1 },
  };
}

function readAnchor(
  endpoint: AutoMovieArchetypeEnvironment.IPassageEndpoint,
): string {
  if (typeof endpoint === "string") return endpoint;
  return endpoint.type === "anchor" ? endpoint.anchor : endpoint.opening;
}

function declareForm(
  props: AutoMovieArchetypeEnvironment.IPassageProps,
): IAutoMovieEnvironmentPassageForm {
  const thickness: number = props.thickness ?? SPAN_THICKNESS;
  switch (props.kind) {
    case "bridge":
      return { type: "bridge", thickness };
    case "ramp":
      return {
        type: "ramp",
        thickness,
        ...(props.maximumSlope === undefined
          ? {}
          : { maximumSlope: props.maximumSlope }),
      };
    case "stairs":
      return { type: "stairs", steps: { count: props.steps } };
  }
}

/** Neutral stone. */
const STONE: string = "#aaa398";
