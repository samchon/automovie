import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieRigLink,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import { pushOfLinks } from "./pushOfLinks";
import { soleSphere } from "./soleSphere";

/** Any side of a ball shows the same. */
const ANY: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/**
 * Give the links of a body the push of a fluid that the model measured.
 *
 * The model states the coefficient over an area of its own, and a link counts it over the area that
 * its solids show: `c · A / shown`, from the side that met the stream when it was measured. Without
 * that side, unless the body is one ball, and where it shows nothing there, the links stay as they are.
 *
 * @param tree The frames of the links at rest, which is how the body was measured.
 */
export function modelFlow(
  { drag }: Pick<IModelSource, "drag">,
  links: readonly IAutoMovieRigLink[],
  tree: Pick<IModelTree, "frames">,
): readonly IAutoMovieRigLink[] {
  if (drag === null) return links;
  const out: IAutoMovieVector3 | undefined = drag.out ??
    (soleSphere(links) === null ? undefined : ANY);
  if (out === undefined) return links;
  const shown: number = pushOfLinks(
    links,
    tree,
    AutoMovieGeometryVector3.normalize(out),
    { drag: 1 },
  );
  if (!(shown > 0)) return links;
  const own: number = (drag.coefficient * drag.area) / shown;
  return links.map(
    (link): IAutoMovieRigLink => (link.solids.length === 0
      ? link
      : { ...link, flow: { drag: own } }),
  );
}
