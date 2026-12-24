import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * The parts of an open nursery pot: its floor, its flaring wall and the band
 * round its rim, one wall thickness proud of the wall.
 *
 * `inside` states the hollow from the floor to the band's foot, which a root
 * ball fills.
 *
 * @param rim The height of the rim band's foot as a share of the pot's.
 * @param color The pot's color.
 */
export function declareNurseryPot(
  rim: number,
  color: string,
): Readonly<{
  parts: readonly Node<IAutoMovieModelElement>[];
  grip: Node<IAutoMovieModelSite<"pot">>;
  inside: Readonly<{
    floor: Value;
    top: Value;
    bottomRadius: Value;
    topRadius: Value;
  }>;
  constraints: NonNullable<Draw["constraints"]>;
}> {
  const potTop = { dimension: "potTopDiameter" } as const;
  const potBottom = { dimension: "potBottomDiameter" } as const;
  const potHeight = { dimension: "potHeight" } as const;
  const wall = { dimension: "potWall" } as const;
  const foot = scaled(rim, potHeight);
  const rimRadius = scaled(0.5, potTop);
  const wallRadius = difference(rimRadius, wall);
  const topRadius = difference(rimRadius, scaled(2, wall));
  const floorRadius = scaled(0.5, potBottom);
  const bottomRadius = difference(floorRadius, wall);
  return {
    parts: [
      {
        id: "floor",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: floorRadius },
            { y: wall, outer: floorRadius },
          ],
        },
        color,
      },
      {
        id: "pot",
        shape: {
          type: "tube",
          stations: [
            { y: wall, outer: floorRadius, inner: bottomRadius },
            { y: foot, outer: wallRadius, inner: topRadius },
          ],
        },
        color,
      },
      {
        id: "rim",
        shape: {
          type: "tube",
          stations: [
            { y: foot, outer: rimRadius, inner: topRadius },
            { y: potHeight, outer: rimRadius, inner: topRadius },
          ],
        },
        color,
      },
    ],
    grip: {
      id: "pot",
      kind: "handle",
      symmetry: "round",
      at: {
        part: "pot",
        align: { y: "center" },
        axes: "model",
        facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "power",
      aperture: difference(scaled(0.5, sum(potTop, potBottom)), wall),
      length: difference(foot, wall),
    },
    inside: { floor: wall, top: foot, bottomRadius, topRadius },
    constraints: [
      {
        terms: { potBottomDiameter: 1, potWall: -2 },
        minimum: 0,
        reason: "The pot's walls leave room inside its bottom.",
      },
      {
        terms: { potTopDiameter: 1, potWall: -2, potBottomDiameter: -1 },
        minimum: 0,
        reason: "A nursery pot flares upward.",
      },
      {
        terms: { potHeight: rim, potWall: -1 },
        minimum: 0,
        reason: "The pot's wall rises above its floor.",
      },
      {
        terms: { potHeight: 1 - rim },
        minimum: 0,
        reason: "The rim band ends at the pot's top.",
      },
    ],
  };
}
type Dimension = AutoMovieArchetypeGardenTool.NurseryPotDimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

type Draw = NonNullable<IAutoMovieModelDeclaration<string, Dimension>["draw"]>;
