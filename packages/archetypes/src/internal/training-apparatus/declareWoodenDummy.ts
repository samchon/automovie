import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";

/**
 * An upright trunk with two upper arms, a middle arm below them and one leg
 * that leaves the trunk level and bends down to the floor, all toward `+Z`.
 */
export function declareWoodenDummy(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeWoodenDummy.Dimension>,
  params: Pick<AutoMovieArchetypeWoodenDummy.IParams, "id" | "location">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWoodenDummy.Affordance,
  AutoMovieArchetypeWoodenDummy.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const arm = { dimension: "arm" } as const;
  const leg = { dimension: "leg" } as const;
  const shoulder = { dimension: "shoulder" } as const;
  const mass = { dimension: "mass" } as const;
  const upperDrop = { dimension: "upperDrop" } as const;
  const lowerDrop = { dimension: "lowerDrop" } as const;
  const armRadius = { dimension: "armRadius" } as const;
  const legRadius = { dimension: "legRadius" } as const;
  const root = { dimension: "root" } as const;
  const tip = { dimension: "tip" } as const;
  const kneeReach = { dimension: "kneeReach" } as const;
  const color = "#7a4a26";
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const middle = { operator: "-", left: shoulder, right: upperDrop } as const;
  const knee = { operator: "-", left: middle, right: lowerDrop } as const;
  const reach = { operator: "+", left: radius, right: arm } as const;
  const foot = { operator: "+", left: radius, right: leg } as const;
  const bend = { operator: "+", left: radius, right: kneeReach } as const;
  const along = { x: 1, y: 0, z: 0 };
  const arms = [
    { name: "armLeft", from: root, to: tip, y: shoulder },
    { name: "armRight", from: { operator: "*", left: -1, right: root }, to: { operator: "*", left: -1, right: tip }, y: shoulder },
    { name: "armMiddle", from: 0, to: 0, y: middle },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "woodenDummy",
    name: "wooden dummy",
    draw,
    parts: [
      {
        id: "trunk",
        color,
        shape: {
          type: "cylinder",
          radius,
          height,
        },
      },
      ...arms.map(
        ({ name, from, to, y }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeWoodenDummy.Dimension> => ({
          id: name,
          color,
          shape: {
            type: "strut",
            radius: armRadius,
            from: { part: null, offset: { x: from, y } },
            to: { part: null, offset: { x: to, y, z: reach } },
          },
        }),
      ),
      {
        id: "legUpper",
        color,
        shape: {
          type: "strut",
          radius: legRadius,
          from: { part: null, offset: { y: knee } },
          to: { part: null, offset: { y: knee, z: bend } },
        },
      },
      {
        id: "legLower",
        color,
        shape: {
          type: "strut",
          radius: legRadius,
          from: { part: null, offset: { y: knee, z: bend } },
          to: { part: null, offset: { z: foot } },
          // Its flat end's rim, not its axis, meets the floor.
          rim: "to",
        },
      },
    ],
    connections: [
      {
        // The trunk rises from the level of the leg, past the upper arms.
        parent: { part: null, offset: { y: knee } },
        child: { part: "trunk", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "trunk",
        kind: "surface",
        at: {
          part: null,
          offset: {
            y: { operator: "-", left: shoulder, right: { operator: "*", left: 0.5, right: upperDrop } },
            z: radius,
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along },
        },
        width: diameter,
        depth: diameter,
      },
      ...arms.map(
        ({
          name,

        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeWoodenDummy.Affordance>, AutoMovieArchetypeWoodenDummy.Dimension> => ({
          id: name,
          kind: "surface",
          at: {
            part: name,
            axes: "model",
            align: { y: "max" },
            offset: { y: armRadius },
          },
          width: { operator: "*", left: 2, right: armRadius },
          depth: { operator: "*", left: 2, right: armRadius },
        }),
      ),
      {
        id: "leg",
        kind: "surface",
        at: {
          part: null,
          offset: {
            y: knee,
            z: sum(
              { factor: 0.55 / 2, powers: { diameter: 1 } },
              { factor: 0.55, powers: { leg: 1 } },
              { factor: thigh },
            ),
          },
          facing: { out: { x: 0, y: 0.4, z: 1 }, along },
        },
        width: { operator: "*", left: 2, right: legRadius },
        depth: { operator: "*", left: 2, right: legRadius },
      },
    ],
    physics: { mass, material: "wood" },
  };
}
