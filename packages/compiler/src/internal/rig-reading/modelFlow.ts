import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigFlow,
  IAutoMovieRigLink,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import { pushOfLinks } from "./pushOfLinks";
import { soleSphere } from "./soleSphere";

/**
 * Give the links of a body the push of a fluid that the model measured.
 *
 * The model states the coefficient over an area of its own, and a link counts it over the
 * area that its solid shows to the stream: `c · A / (π r²)` for a body that is one sphere, which shows
 * the same area from every side.
 *
 * Any other body needs the side that met the stream when it was measured. The faces get the number at
 * which the whole body is pushed there as hard as it was measured, beside what its round parts take
 * by themselves. Every other side keeps the number that a face has without a measurement. Without that
 * side, or where no such number exists, the links stay as they are.
 *
 * @param tree The frames of the links at rest, which is how the body was measured.
 */
export function modelFlow(
  { drag }: Pick<IModelSource, "drag">,
  links: readonly IAutoMovieRigLink[],
  tree: Pick<IModelTree, "frames">,
): readonly IAutoMovieRigLink[] {
  if (drag === null) return links;
  const measured: number = drag.coefficient * drag.area;
  const give = (
    flowOf: (link: IAutoMovieRigLink) => IAutoMovieRigFlow,
  ): readonly IAutoMovieRigLink[] =>
    links.map((link): IAutoMovieRigLink => (link.solids.length === 0
      ? link
      : { ...link, flow: flowOf(link) }));
  const radius: number | null = soleSphere(links);
  if (radius !== null)
    return give(() => ({ face: 0, round: measured / (Math.PI * radius ** 2) }));
  if (drag.out === undefined) return links;

  const out: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(drag.out);
  const [round, whole, usual]: readonly number[] = [{ face: 0 }, { face: 1 }, null].map(
    (flow) => pushOfLinks(links, tree, out, flow),
  );
  // The push grows evenly with the number of the faces, so two of them tell every other one.
  const faces: number = whole! - round!;
  const own: number = (measured - round!) / faces;
  if (!(faces > 0) || own < 0) return links;
  return give(({ id }) => ({
    face: (usual! - round!) / faces,
    sides: [
      {
        out: AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.inverse(tree.frames.get(id)!.rotation),
          out,
        ),
        face: own,
      },
    ],
  }));
}
