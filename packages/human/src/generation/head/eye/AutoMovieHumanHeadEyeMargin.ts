import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanHeadEyeOpening,
  IAutoMovieHumanHeadLane,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadPrior,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

import { finishHumanOrbitalTrim } from "../../../internal/head/eyelid/finishHumanOrbitalTrim";
import { prepareHumanOrbitalTrim } from "../../../internal/head/eyelid/prepareHumanOrbitalTrim";
import { humanHeadEyeMargin } from "../../../internal/head/head-eye-margin/humanHeadEyeMargin";

/**
 * One lid margin as a short Fourier series about its globe, the right one the
 * reflection of the left (every sine harmonic changes sign), its canthi the
 * fissure length apart in 3D.
 */
export namespace AutoMovieHumanHeadEyeMargin {
  /** One lid margin, a short Fourier series about its globe. */
  export function margin(
    plan: IAutoMovieHumanHeadLayout,
    face: IAutoMovieHumanHeadPrior.IFace,
    eye: IAutoMovieHumanEyeSeat,
    o: IAutoMovieHumanHeadEyeOpening,
    sign: 1 | -1,
  ): IAutoMovieHumanLoftAperture {
    return humanHeadEyeMargin(plan, face, eye, o, sign);
  }

  /**
   * Replace the closed orbital cutters on this person's original head.
   * Request the full head mass with the desired neighbouring sources. Pass
   * their source map unchanged to the Core construction, then finish its
   * skin before registration. The intermediate trims are open boundaries.
   */
  export function prepare(
    head: IAutoMovieHumanHeadLane.IPrepared,
    originals: IAutoMovieHumanHeadComposer.IDefinition,
    detail: "reference" | "master" = "reference",
  ): IAutoMovieHumanEyelid.IOpenings {
    return prepareHumanOrbitalTrim(head, originals, detail);
  }

  /**
   * Place the two cuts on the calibrated head of a complete definition.
   * Realize the returned construction with the original lane's source parts
   * and pass its result and the returned openings to finish.
   */
  export function prepareBody(
    body: IAutoMovieHumanBodyLaw.IDefinition,
    detail: "reference" | "master" = "reference",
  ): IAutoMovieHumanEyelid.IBodyOpenings {
    const { head, lane, prepared } = body;
    if (lane.root === null || body.diagnostics.length !== 0)
      throw new Error("Orbital trims require an admitted body");
    for (const [name, part] of head.source.sources)
      if (lane.sourceParts.get(name) !== part)
        throw new Error(`Body and head have different source parts for ${name}`);
    const openings = prepare(prepared.head, head.source.definition, detail);
    function replaceHead(
      node: IAutoMovieConstructionNode,
    ): IAutoMovieConstructionNode {
      if (node.type === "continue" && node.part === head.root)
        return { ...node, part: openings.construction.root };
      if ("host" in node) return { ...node, host: replaceHead(node.host) };
      throw new Error("Body does not contain the prepared neck continuation");
    }
    return {
      construction: { name: "body", root: replaceHead(lane.root) },
      openings,
    };
  }

  /**
   * Close the prepared cuts on the realized head in its original frame.
   * The generated mesh is in metres. This adds eyelids and pocket lining,
   * without adding the separate optical surfaces.
   */
  export function finish(
    openings: IAutoMovieHumanEyelid.IOpenings,
    result: IAutoMovieConstructionRealization.IRealization,
  ): IAutoMovieConstructionRealization.IMesh {
    return finishHumanOrbitalTrim(result, openings);
  }
}
