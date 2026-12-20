import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";

/**
 * A deck on two trucks half a wheelbase before and behind its middle, two wheels
 * on each truck's axle, the nose toward -Z.
 */
export function declareSkateboard(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeSkateboard.Dimension>,
  params: AutoMovieArchetypeSkateboard.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSkateboard.Affordance,
  AutoMovieArchetypeSkateboard.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const wheelbase = { dimension: "wheelbase" } as const;
  const thickness = { dimension: "thickness" } as const;
  const truck = { dimension: "truck" } as const;
  const wheel = { dimension: "wheel" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = ({ operator: "*", left: wheel, right: 1 / 2 } as const);
  const tread: number = params.tread;
  const baseplate: number = params.baseplate;
  const fore = ({ operator: "*", left: wheelbase, right: -0.5 } as const);
  const aft = ({ operator: "*", left: wheelbase, right: 0.5 } as const);
  const hanger = ({ operator: "+", left: width, right: -2 * tread } as const);
  const inboard = ({ operator: "*", left: wheel, right: -0.5 } as const);
  const trucks = [
    { end: "front", stance: "frontStance", z: fore },
    { end: "back", stance: "rearStance", z: aft },
  ] as const;
  // Each axle runs from its truck's end out through the wheel's tread.
  const wheels = trucks.flatMap(
    ({ end }) =>
      [
        { name: `wheel-${end}-left`, truck: `truck-${end}`, side: "max", out: 1 },
        {
          name: `wheel-${end}-right`,
          truck: `truck-${end}`,
          side: "min",
          out: -1,
        },
      ] as const,
  );
  const up = { x: 0, y: 1, z: 0 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "skateboard",
    name: `skateboard ${params.model}`,
    draw,
    parts: [
      {
        id: "deck",
        color: "#c8a77a",
        shape: { type: "box", width, height: thickness, depth: length },
      },
      ...trucks.map(
        ({ end }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeSkateboard.Dimension> => ({
          id: `truck-${end}`,
          color: "#9aa1a8",
          shape: {
            type: "box",
            width: hanger,
            height: truck,
            depth: baseplate,
          },
        }),
      ),
      ...wheels.map(
        ({ name, truck: carrier, side, out }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeSkateboard.Dimension> => ({
          id: name,
          color: "#f2efe6",
          shape: {
            type: "strut",
            radius,
            from: { part: carrier, align: { x: side, y: "min" } },
            to: {
              part: carrier,
              align: { x: side, y: "min" },
              offset: { x: out * tread },
            },
          },
        }),
      ),
    ],
    stands: true,
    connections: [
      {
        parent: { part: null },
        child: { part: "deck", align: { y: "min" } },
      },
      ...trucks.map(
        ({ end, z }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeSkateboard.Dimension> => ({
          parent: { part: "deck", align: { y: "min" }, offset: { z } },
          child: { part: `truck-${end}`, align: { y: "max" } },
        }),
      ),
    ],
    sites: [
      ...wheels.map(
        ({
          name,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeSkateboard.Affordance>, AutoMovieArchetypeSkateboard.Dimension> => ({
          id: name,
          kind: "ledge",
          at: { part: name },
          length: tread,
        }),
      ),
      ...trucks.map(
        ({
          stance,
          z,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeSkateboard.Affordance>, AutoMovieArchetypeSkateboard.Dimension> => ({
          id: stance,
          kind: "surface",
          at: { part: "deck", align: { y: "max" }, offset: { z } },
          width,
          depth: baseplate,
        }),
      ),
      {
        id: "deck",
        kind: "surface",
        at: { part: "deck", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "nose",
        kind: "ledge",
        at: {
          part: "deck",
          align: { y: "max", z: "min" },
          facing: { out: up, along: { x: -1, y: 0, z: 0 } },
        },
        length: width,
      },
      {
        id: "tail",
        kind: "ledge",
        at: { part: "deck", align: { y: "max", z: "max" } },
        length: width,
      },
      {
        id: "tailStrike",
        kind: "ledge",
        at: { part: "deck", align: { y: "min", z: "max" } },
        length: width,
      },
      {
        // Half a wheel's diameter between the ball of the foot and the rear
        // edge.
        id: "tailStance",
        kind: "surface",
        at: {
          part: "deck",
          align: { y: "max", z: "max" },
          offset: { z: inboard },
        },
        width,
        depth: wheel,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
