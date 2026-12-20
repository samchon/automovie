import type {
  IAutoMovieEnvironmentPassage,
  IAutoMovieEnvironmentPassageForm,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { STAIRS_STEPS } from "../building-access/STAIRS_STEPS";
import { SPAN_THICKNESS } from "./SPAN_THICKNESS";

/**
 * A bridge, ramp or flight of stairs, as a declaration for the environment
 * compiler, with the defaults of `createPassage` of automovie `aae68a6b2c`
 * (`building-construction/createPassage.ts`).
 *
 * An end named as `{ opening }` is fitted: it takes the opening's clear section
 * and is refused when the anchor has none. A path tuple or `{ anchor }` lands
 * on the anchor alone.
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
    fit: (["from", "to"] as const).filter((end): boolean => {
      const endpoint: AutoMovieArchetypeEnvironment.IPassageEndpoint = props[end];
      return "opening" in endpoint && endpoint.type !== "anchor";
    }),
    form: declareForm(props),
    width: props.width,
    ...(props.clearHeight === undefined ? {} : { headroom: props.clearHeight }),
    finish: { color: props.color ?? STONE, roughness: 1 },
  };
}

function readAnchor(
  endpoint: AutoMovieArchetypeEnvironment.IPassageEndpoint,
): IAutoMovieEnvironmentPassage["from"] {
  if (!("anchor" in endpoint || "opening" in endpoint)) return endpoint;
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
      // One flight of the stair product, as AutoMovieArchetypeStairs.STEPS states.
      return {
        type: "stairs",
        steps: {
          count: props.steps,
          minimumCount: 2,
          maximumCount: STAIRS_STEPS,
        },
      };
  }
}

/** Neutral stone. */
const STONE: string = "#aaa398";
