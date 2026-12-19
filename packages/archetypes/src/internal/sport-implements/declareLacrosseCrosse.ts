import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";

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
  const handle: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -1, powers: { head: 1 } },
      ],
    },
    { length, head },
  );
  const middle: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { head: 1 } }] },
    { head },
  );
  const center: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [{ factor: 0.5, powers: { head: 1 } }, { factor: section / 2 }],
    },
    { head },
  );
  const rimHeight: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [{ factor: 0.5, powers: { head: 1 } }, { factor: -section / 2 }],
    },
    { head },
  );
  const rimWidth: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { width: 1 } }, { factor: section }] },
    { width },
  );
  const pocket: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { head: 1 } }, { factor: -0.032 }] },
    { head },
  );
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { depth: 1 } }] },
    { depth },
  );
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
        (step): IAutoMovieModelElement => ({
          id: `mesh-${step}`,
          color: "#aeb2b0",
          shape: {
            type: "strut",
            radius: 0.0015,
            from: { part: `rim-${step}`, align: { y: "min" } },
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
