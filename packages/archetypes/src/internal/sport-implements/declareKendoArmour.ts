import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";

type Built = Pick<
  IAutoMovieModelDeclaration<AutoMovieArchetypeKendoArmour.Affordance, AutoMovieArchetypeKendoArmour.Dimension>,
  "parts" | "connections" | "sites"
>;

/** A piece of kendo armour, each kind in the frame of the region that wears it. */
export function declareKendoArmour(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeKendoArmour.Dimension>,
  params: AutoMovieArchetypeKendoArmour.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKendoArmour.Affordance,
  AutoMovieArchetypeKendoArmour.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const { kind } = params;
  const pad: number = params.padThickness;
  const indigo: string = "#27304a";
  /** A proportion of one drawn figure of the piece. */
  const of = (factor: number, value: IAutoMovieModelDeclaration.IQuantity<AutoMovieArchetypeKendoArmour.Dimension>) => ({ operator: "*", left: value, right: factor } as const);
  const flaps = [
    { name: "leftFlap", x: of(1 / 3, width) },
    { name: "middleFlap", x: 0 },
    { name: "rightFlap", x: of(-1 / 3, width) },
  ] as const;
  // The wearer's hand sits a padding's thickness inside the mitten's back.
  const palm = ({ operator: "+", left: { operator: "*", left: depth, right: -0.5 }, right: pad } as const);
  const built: Readonly<Record<AutoMovieArchetypeKendoArmour.Kind, Built>> = {
    // A shell round the head, the grille before the face, the side and back
    // flaps over the shoulders and the throat flap under the grille.
    men: {
      parts: [
        {
          id: "shell",
          color: indigo,
          shape: { type: "sphere", radius: of(1 / 2, width) },
        },
        {
          id: "grille",
          color: "#a7abb0",
          shape: {
            type: "box",
            width: of(0.8, width),
            height: of(0.5, height),
            depth: pad,
          },
        },
        {
          id: "flaps",
          color: indigo,
          shape: {
            type: "box",
            width: of(1.3, width),
            height: of(0.12, height),
            depth: of(0.8, depth),
          },
        },
        {
          id: "throatFlap",
          color: indigo,
          shape: {
            type: "box",
            width: of(0.4, width),
            height: of(0.3, height),
            depth: pad,
          },
        },
      ],
      connections: [
        {
          parent: { part: null, offset: { y: height } },
          child: { part: "shell", align: { y: "max" } },
        },
        {
          parent: {
            part: "shell",
            offset: { y: of(-0.1, height), z: of(0.5, depth) },
          },
          child: { part: "grille", align: { z: "max" } },
        },
        {
          parent: {
            part: null,
            offset: { y: of(0.12, height), z: of(-0.1, depth) },
          },
          child: { part: "flaps" },
        },
        {
          parent: { part: null, offset: { z: of(0.4, depth) } },
          child: { part: "throatFlap", align: { y: "min" } },
        },
      ],
      sites: [
        {
          id: "wear",
          kind: "socket",
          at: {
            part: "shell",
            align: { y: "max" },
            offset: { y: -pad },
            facing: { out: { x: 0, y: -1, z: 0 } },
          },
        },
        {
          id: "men",
          kind: "surface",
          direction: "normal",
          at: { part: "shell", align: { y: "max" } },
        },
        {
          id: "tsuki",
          kind: "surface",
          direction: "normal",
          at: {
            part: "throatFlap",
            align: { z: "max" },
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
        },
      ],
    },
    // The breastplate stands its depth before the solar plexus; its sides are
    // struck where they turn back toward the flanks.
    do: {
      parts: [
        {
          id: "plate",
          color: "#2b1d1a",
          shape: { type: "box", width, height, depth: pad },
        },
      ],
      connections: [
        {
          parent: { part: null, offset: { z: depth } },
          child: { part: "plate", align: { z: "max" } },
        },
      ],
      sites: [
        {
          id: "wear",
          kind: "socket",
          at: { part: null, facing: { out: { x: 0, y: 0, z: -1 } } },
        },
        ...(
          [
            ["hidariDo", 1],
            ["migiDo", -1],
          ] as const
        ).map(
          ([
            name,
            flank,
          ]): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeKendoArmour.Affordance>, AutoMovieArchetypeKendoArmour.Dimension> => ({
            id: name,
            kind: "surface",
            direction: "normal",
            at: {
              part: "plate",
              align: { z: "max" },
              offset: { x: of(flank * 0.4, width), y: of(-0.2, height) },
              facing: { out: { x: flank, y: 0, z: 1 } },
            },
          }),
        ),
      ],
    },
    // The mitten over the fingers and the cuff along the forearm, the fingers
    // toward +Y and the back of the hand toward -Z.
    kote: {
      parts: [
        {
          id: "mitten",
          color: indigo,
          shape: { type: "box", width, height: of(0.45, height), depth },
        },
        {
          id: "cuff",
          color: "#6d4b2f",
          shape: {
            type: "strut",
            radius: of(1 / 2, depth),
            from: { part: null },
            to: { part: null, offset: { y: of(0.55, height) } },
          },
        },
      ],
      connections: [
        {
          parent: { part: null, offset: { y: height } },
          child: { part: "mitten", align: { y: "max" } },
        },
      ],
      sites: [
        {
          id: "wear",
          kind: "socket",
          at: {
            part: null,
            offset: { y: of(0.7, height), z: palm },
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
        },
        {
          id: "kote",
          kind: "surface",
          direction: "normal",
          at: {
            part: null,
            offset: { y: of(0.3, height), z: of(-0.5, depth) },
            facing: { out: { x: 0, y: 0, z: -1 } },
          },
        },
      ],
    },
    // The belt across the lower abdomen and three front flaps hung from its
    // middle.
    tare: {
      parts: [
        {
          id: "belt",
          color: indigo,
          shape: { type: "box", width, height: of(0.2, height), depth },
        },
        ...flaps.map(
          ({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeKendoArmour.Dimension> => ({
            id: name,
            color: indigo,
            shape: { type: "box", width: of(0.3, width), height, depth: pad },
          }),
        ),
      ],
      connections: [
        { parent: { part: null }, child: { part: "belt", align: { z: "min" } } },
        ...flaps.map(
          ({ name, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeKendoArmour.Dimension> => ({
            parent: { part: "belt", align: { z: "max" }, offset: { x } },
            child: { part: name, align: { y: "max", z: "min" } },
          }),
        ),
      ],
      sites: [
        {
          id: "wear",
          kind: "socket",
          at: { part: null, facing: { out: { x: 0, y: 0, z: -1 } } },
        },
      ],
    },
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "kendoArmour",
    name: `kendo ${kind}`,
    draw,
    ...built[kind],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
