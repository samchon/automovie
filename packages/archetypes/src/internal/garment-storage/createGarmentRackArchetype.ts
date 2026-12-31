import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { GARMENT_STORAGE_COLORS } from "./GARMENT_STORAGE_COLORS";
import { drawGarmentStorage } from "./drawGarmentStorage";

/** A steel-tube garment rack: two posts on feet, a hanging rail and a lower rail. */
export function createGarmentRackArchetype(
  params: AutoMovieArchetypeGarmentStorage.IGarmentRackParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const painted = { ...GARMENT_STORAGE_COLORS, ...params.colors };
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const postDiameter = { dimension: "postDiameter" } as const;
  const railDiameter = { dimension: "railDiameter" } as const;
  const lowerRailHeight = { dimension: "lowerRailHeight" } as const;
  const postRadius = scaled(0.5, postDiameter);
  const railRadius = scaled(0.5, railDiameter);
  const postX = difference(scaled(0.5, width), postRadius);
  const footZ = difference(scaled(0.5, depth), postRadius);
  // The rails end on the posts' axes, the upper one in their domed heads.
  const railY = difference(height, postRadius);

  const rail = (
    id: string,
    y: typeof railY | typeof lowerRailHeight,
  ): Node<IAutoMovieModelElement> => ({
    id,
    shape: {
      type: "strut",
      radius: railRadius,
      from: { part: null, offset: { x: scaled(-1, postX), y } },
      to: { part: null, offset: { x: postX, y } },
    },
    color: painted.rail,
  });
  const post = (
    side: "left" | "right",
    x: typeof postX,
  ): readonly Node<IAutoMovieModelElement>[] => [
    {
      id: `post-${side}`,
      shape: {
        type: "strut",
        radius: postRadius,
        round: true,
        from: { part: null, offset: { x, y: postRadius } },
        to: { part: null, offset: { x, y: railY } },
      },
      color: painted.frame,
    },
    {
      id: `foot-${side}`,
      shape: {
        type: "strut",
        radius: postRadius,
        round: true,
        from: { part: null, offset: { x, y: postRadius, z: scaled(-1, footZ) } },
        to: { part: null, offset: { x, y: postRadius, z: footZ } },
      },
      color: painted.frame,
    },
  ];
  const postGrip = (
    id: "leftPost" | "rightPost",
    part: string,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    symmetry: "round",
    at: {
      part,
      axes: "model",
      facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
    },
    radius: postRadius,
    length: difference(height, scaled(2, postDiameter)),
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "garmentStorage",
    name: "garment rack",
    draw: drawGarmentStorage(params, seed),
    relations: [
      {
        type: "apart",
        things: ["lower-rail"],
        from: ["foot-left", "foot-right", "rail"],
      },
    ],
    // The posts stand in the feet, and the rails end in the posts' axes.
    fits: [
      { parts: ["post-left", "post-right", "foot-left", "foot-right", "rail", "lower-rail"], depth: postRadius },
    ],
    parts: [
      ...post("left", postX),
      ...post("right", scaled(-1, postX)),
      rail("rail", railY),
      rail("lower-rail", lowerRailHeight),
    ],
    stands: true,
    sites: touching([
      {
        id: "rail",
        symmetry: "round",
        at: {
          part: "rail",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: railRadius,
        length: difference(width, scaled(2, postDiameter)),
      },
      postGrip("leftPost", "post-left"),
      postGrip("rightPost", "post-right"),
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftPost", "rightPost"],
      ]),
    },
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
type Affordance = AutoMovieArchetypeGarmentStorage.Affordance;
type Dimension = AutoMovieArchetypeGarmentStorage.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
