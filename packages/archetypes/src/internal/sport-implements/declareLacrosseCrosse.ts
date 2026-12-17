import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeLacrosseCrosse } from "../../sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import type { AutoMovieArchetypeStick } from "../../sport/equipment/AutoMovieArchetypeStick";

/** A round shaft on an oval rim, whose mesh runs back to the pocket's middle. */
export function declareLacrosseCrosse(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeStick.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLacrosseCrosse.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  const { length, head, width, depth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeLacrosseCrosse.Dimension, number>
  >;
  const section: number = 0.007;
  const pocketDepth: number = 0.045;
  return {
    id,
    name: "lacrosse crosse",
    dimensions,
    parts: [
      {
        id: "shaft",
        color: "#28323d",
        shape: {
          type: "strut",
          radius: depth / 2,
          from: { part: null, offset: { y: head } },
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
              center: { x: 0, y: section + (head - section) / 2 },
              radii: { x: width / 2 + section, y: (head - section) / 2 },
              from: 90,
              to: -270,
              segments: 12,
            },
          ],
        },
      },
      ...[0, 2, 4, 6, 8, 10].map(
        (step): IAutoMovieModelElement => ({
          id: `mesh-${step}`,
          color: "#aeb2b0",
          shape: {
            type: "strut",
            radius: 0.0015,
            from: { part: `rim-${step}`, align: { y: "min" } },
            to: { part: null, offset: { y: head / 2, z: -pocketDepth } },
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
        at: { part: null, offset: { y: head / 2 - 0.032, z: -0.018 } },
      },
      {
        id: "scoop",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: section, z: section },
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
        length: length - head,
      },
      {
        id: "blade",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: head / 2 },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: head,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
