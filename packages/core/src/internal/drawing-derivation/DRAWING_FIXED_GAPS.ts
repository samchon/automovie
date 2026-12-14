import type { IAutoMovieDrawingGap } from "@automovie/interface";

/*
 * Statements every drawing carries about derivations it never performs.
 */
export const DRAWING_FIXED_GAPS: readonly IAutoMovieDrawingGap[] = [
  {
    subject: "hidden-line-removal",
    status: "unsupported",
    reason:
      "linework is classified by its relation to the cut plane and the view depth, not by what occludes it, so an element behind another is drafted as though it were visible",
    remedy:
      "read the depth classification as drafting semantics rather than visibility, or render the view and read occlusion from the semantic mask",
  },
  {
    subject: "material-build-up",
    status: "unsupported",
    reason:
      "a region's finish is the surface material bound to the elements realizing its boundaries; a material assembly is a separate record from the built environment, this derivation is handed only the environment, and nothing here hatches a layer order, a thickness or a coursing pattern even when one is authored",
    remedy:
      "extend the derivation to accept the work's material assemblies, then hatch each cut boundary by its own layers",
  },
  {
    subject: "service-network",
    status: "unsupported",
    reason:
      "a service network is a separate record from the built environment, this derivation is handed only the environment, and nothing here draws a segment, a port or a penetration even when one is authored, so a services view is a kind-filtered projection of ordinary elements rather than a network-aware one",
    remedy:
      "extend the derivation to accept the work's service networks, then draw their segments, ports and penetrations as their own linework",
  },
];
