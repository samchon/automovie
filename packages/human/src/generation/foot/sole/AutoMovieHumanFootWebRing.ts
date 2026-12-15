import type {
  IAutoMovieHumanFootBody,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootWebRing,
} from "@automovie/interface";

import { humanFootWebRingOf } from "../../../internal/foot/foot-web-ring/humanFootWebRingOf";

/**
 * The web ring: the body's first section, in the oblique plane along the
 * clefts' line, shared out to the toes. Each cleft's across place meets the
 * ring's upper and lower boundaries at its two pinches; the hallux takes the
 * arc round the medial side, toes two to four a dorsal and a plantar arc
 * between their webs, the fifth toe the arc round the lateral side. The skin
 * from the ring to each toe's first section, a saddle at every web, is the web
 * surface (`AutoMovieHumanBodyWeb`, event `web: true`), the blend between the
 * body and the toes; each toe places its first section from its own anatomy
 * (`AutoMovieHumanFootToeRoot`), so the blend adapts to the toes.
 */
export namespace AutoMovieHumanFootWebRing {
  /** The web ring's arcs from the clefts' places across it. */
  export function of(
    k: IAutoMovieHumanFootFrame.IFrame,
    body: IAutoMovieHumanFootBody.IBody,
  ): IAutoMovieHumanFootWebRing.IWebRing {
    return humanFootWebRingOf(k, body);
  }
}
