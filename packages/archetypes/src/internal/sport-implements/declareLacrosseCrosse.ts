import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";

/**
 * A round shaft on an oval rim, whose mesh runs back to the pocket's middle. The
 * rim's section, the mesh and the pocket's place are authored.
 */
export function declareLacrosseCrosse(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStick.Dimension>,
  params: AutoMovieArchetypeLacrosseCrosse.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLacrosseCrosse.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  const length = { dimension: "length" } as const;
  const head = { dimension: "head" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const section: number = 0.007;
  const pocketDepth: number = 0.045;
  const handle = ({ operator: "+", left: length, right: { operator: "*", left: head, right: -1 } } as const);
  const middle = ({ operator: "*", left: head, right: 0.5 } as const);
  const center = ({ operator: "+", left: { operator: "*", left: head, right: 0.5 }, right: section / 2 } as const);
  const rimHeight = ({ operator: "+", left: { operator: "*", left: head, right: 0.5 }, right: -section / 2 } as const);
  const rimWidth = ({ operator: "+", left: { operator: "*", left: width, right: 0.5 }, right: section } as const);
  const pocket = ({ operator: "+", left: { operator: "*", left: head, right: 0.5 }, right: -0.032 } as const);
  const radius = ({ operator: "*", left: depth, right: 1 / 2 } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lacrosseCrosse",
    name: "lacrosse crosse",
    draw,
    parts: [
      {
        id: "shaft",
        color: "#28323d",
        shape: {
          type: "strut",
          radius,
          // From the rim's throat at its top.
          from: { part: "rim", station: { arc: 0, angle: 90 } },
          to: { part: null, offset: { y: length } },
        },
      },
      {
        // Twelve rounded bars from the throat, the lowest resting on the floor.
        id: "rim",
        color: "#d2d2cb",
        shape: {
          type: "path",
          radius: section,
          closed: true,
          round: true,
          points: [
            {
              center: { x: 0, y: center },
              radii: { x: rimWidth, y: rimHeight },
              from: 90,
              to: -270,
              segments: 12,
            },
          ],
        },
      },
      ...[0, 2, 4, 6, 8, 10].map(
        (step): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStick.Dimension> => ({
          id: `mesh-${step}`,
          color: "#aeb2b0",
          shape: {
            type: "strut",
            radius: 0.0015,
            from: { part: "rim", station: { arc: 0, angle: 90 - step * 30 } },
            to: { part: null, offset: { y: middle, z: -pocketDepth } },
          },
        }),
      ),
    ],
    sites: [
      {
        // A nominal Sixes ball has about a 32 mm radius and an origin at its
        // bottom. Its centre sits inside the pocket behind the face.
        id: "pocket",
        kind: "surface",
        at: { part: null, offset: { y: pocket, z: -0.018 } },
      },
      {
        id: "scoop",
        kind: "surface",
        direction: "normal",
        // On the face of the rim's lowest bar, which rests on the floor.
        at: {
          part: "rim",
          station: { arc: 0, angle: -90 },
          axes: "model",
          offset: { z: section },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: section * 2,
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "two-hand",
        aperture: depth,
        length: handle,
      },
      {
        id: "blade",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: middle },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: head,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
