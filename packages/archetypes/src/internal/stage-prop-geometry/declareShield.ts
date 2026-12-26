import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SHIELD_COLORS } from "./SHIELD_COLORS";

type Affordance = AutoMovieArchetypeShield.Affordance;
type Dimension = AutoMovieArchetypeShield.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

const { foamRubber, leather, steel, ash } = MATERIAL_DENSITIES;

/**
 * A round board facing `+Z` under a hollow boss. One held at its centre has a hole
 * behind the boss and a grip bar across it; a strapped one is whole, with a grip
 * on two posts to one side and a loop for the forearm to the other. The boss and
 * the binding of a foam shield are foam too.
 */
export function declareShield(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeShield.IParams,
  form: AutoMovieArchetypeShield.IForm,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { density } = form;
  const colors = { board: form.color, ...SHIELD_COLORS, ...params.colors };
  const strapped: boolean = form.hold === "strapped";
  const bound: boolean = form.edge === "bound";
  const padded: boolean = form.material === "foam";
  const diameter = quantity<Dimension>("diameter");
  const thickness = quantity<Dimension>("boardThickness");
  const binding = quantity<Dimension>("binding");
  const bossRadius = quantity<Dimension>("bossRadius");
  const hole = quantity<Dimension>("holeRadius");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const gripLength = quantity<Dimension>("gripLength");
  const gripRoom = quantity<Dimension>("gripRoom");
  const strapWidth = quantity<Dimension>("strapWidth");
  const strapThickness = quantity<Dimension>("strapThickness");
  const strapSpan = quantity<Dimension>("strapSpan");
  const armRoom = quantity<Dimension>("armRoom");
  const radius = scaled(0.5, diameter);
  const bar = scaled(0.5, gripDiameter);
  const outer: Bind = bound ? difference(radius, binding) : radius;
  /** The same wall from one height of the board's axis to its opposite. */
  const ring = (half: Bind, wall: Bind, inner?: Bind) =>
    ({
      type: "tube",
      stations: [scaled(-1, half), half].map((y) => ({
        y,
        outer: wall,
        ...(inner === undefined ? {} : { inner }),
      })),
    }) as const;
  const front = { part: "board", align: { y: "max" } } as const;
  /** The board lies turned, so a part on its back turns to the model's axes. */
  const back = {
    part: "board",
    align: { y: "min" },
    axes: "model",
  } as const;
  const behind = { x: 0, y: 0, z: -1 } as const;
  const facing = { out: { x: 0, y: 0, z: 1 } } as const;

  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "board",
      color: colors.board,
      density,
      shape: ring(scaled(0.5, thickness), outer, strapped ? undefined : hole),
    },
    {
      id: "boss",
      color: colors.boss,
      density: padded ? foamRubber : steel,
      shape: {
        type: "dome",
        radii: {
          x: bossRadius,
          y: quantity<Dimension>("bossHeight"),
          z: bossRadius,
        },
        wall: quantity<Dimension>("bossWall"),
        latitude: { from: 0, to: 90 },
      },
    },
    {
      id: "grip",
      color: colors.grip,
      density: ash,
      shape: { type: "cylinder", radius: bar, height: gripLength },
    },
  ];
  const along = strapped ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const side: Bind = strapped ? quantity<Dimension>("gripOffset") : 0;
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null, facing }, child: { part: "board" } },
    { parent: front, child: { part: "boss" } },
    {
      parent: {
        ...back,
        offset: {
          x: side,
          z: scaled(-1, strapped ? sum(gripRoom, bar) : bar),
        },
        facing: { out: along, along: behind },
      },
      child: { part: "grip" },
    },
  ];
  if (bound) {
    // The binding stands proud of both faces by its own thickness.
    parts.push({
      id: "binding",
      color: colors.binding,
      density: padded ? foamRubber : leather,
      shape: ring(sum(scaled(0.5, thickness), binding), radius, outer),
    });
    connections.push({
      parent: { part: "board" },
      child: { part: "binding" },
    });
  }
  if (strapped) {
    for (const { id, up } of [
      { id: "grip-low", up: -1 },
      { id: "grip-high", up: 1 },
    ] as const) {
      parts.push({
        id,
        color: colors.grip,
        density: ash,
        shape: {
          type: "box",
          width: gripDiameter,
          height: gripDiameter,
          depth: sum(gripRoom, gripDiameter),
        },
      });
      connections.push({
        parent: {
          ...back,
          offset: {
            x: side,
            y: scaled(up, sum(scaled(0.5, gripLength), bar)),
          },
          turn: {},
        },
        child: { part: id, align: { z: "max" } },
      });
    }
    const strapX = scaled(-1, quantity<Dimension>("strapOffset"));
    for (const { id, up } of [
      { id: "strap-low", up: -1 },
      { id: "strap-high", up: 1 },
    ] as const) {
      parts.push({
        id,
        color: colors.straps,
        density: leather,
        shape: {
          type: "box",
          width: strapWidth,
          height: strapThickness,
          depth: armRoom,
        },
      });
      connections.push({
        parent: {
          ...back,
          offset: {
            x: strapX,
            y: scaled(
              up,
              sum(scaled(0.5, strapSpan), scaled(0.5, strapThickness)),
            ),
          },
          turn: {},
        },
        child: { part: id, align: { z: "max" } },
      });
    }
    parts.push({
      id: "forearm-strap",
      color: colors.straps,
      density: leather,
      shape: {
        type: "box",
        width: strapWidth,
        height: sum(strapSpan, scaled(2, strapThickness)),
        depth: strapThickness,
      },
    });
    connections.push({
      parent: {
        ...back,
        offset: { x: strapX, z: scaled(-1, armRoom) },
        turn: {},
      },
      child: { part: "forearm-strap", align: { z: "max" } },
    });
  }

  const rim = bound ? "binding" : "board";
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "grip",
      symmetry: "none",
      at: {
        part: "grip",
        axes: "model",
        facing: { out: behind, along },
      },
      aperture: gripDiameter,
      // A fist through the board has the hole's width and no more.
      length: strapped ? gripLength : scaled(2, hole),
    },
    {
      id: "face",
      at: { ...front, axes: "model", facing },
      width: diameter,
      depth: diameter,
    },
    {
      id: "boss",
      at: { part: "boss", align: { y: "max" }, axes: "model", facing },
    },
    {
      id: "edge",
      at: {
        part: rim,
        axes: "model",
        offset: { y: radius },
        facing: { out: { x: 0, y: 1, z: 0 } },
      },
    },
    {
      // Behind its rearmost part, where it clears the wearer's back.
      id: "slung",
      at: { part: null, align: { z: "min" }, facing: { out: behind } },
    },
  ];
  if (strapped)
    sites.push(
      {
        id: "forearm",
        at: {
          part: "forearm-strap",
          align: { z: "max" },
          axes: "model",
          facing: { out: behind },
        },
      },
      ...(
        [
          { id: "rim-negative-x", across: -1 },
          { id: "rim-positive-x", across: 1 },
        ] as const
      ).map(
        ({ id, across }): Node<IAutoMovieModelSite<Affordance>> => ({
          id,
          at: {
            part: rim,
            axes: "model",
            offset: { x: scaled(across, radius) },
            facing: {
              out: { x: across, y: 0, z: 0 },
              along: { x: 0, y: 1, z: 0 },
            },
          },
        }),
      ),
    );
  const model: IAutoMovieModelDeclaration<Affordance, Dimension> = {
    type: "model",
    location: params.location,
    id: params.id ?? params.kind,
    name: form.name,
    draw,
    parts: parts.map((part) => ({ roughness: 0.8, ...part })),
    connections,
    sites: touching(sites),
    relations: [
      {
        type: "on",
        things: strapped
          ? ["grip-low", "grip-high", "strap-low", "strap-high"]
          : ["grip"],
        of: "board",
      },
      { type: "on", things: ["boss"], of: "board" },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: form.material,
      acoustic: form.acoustic,
    },
  };
  if (params.detail !== "high") return model;
  // Keep the full bearing depth along local X while narrowing the sides for the fingers.
  const section = (at: number, breadth: number) => {
    const wide = scaled(breadth, bar);
    return Sketch.section<Dimension>(scaled(at, gripLength), [
      { point: [bar, 0] }, { point: [0, wide] },
      { point: [scaled(-1, bar), 0] }, { point: [0, scaled(-1, wide)] },
    ]);
  };
  const grip = Sketch.loft([
    section(-0.5, 1), section(-0.3, 0.82), section(0, 0.95),
    section(0.3, 0.82), section(0.5, 1),
  ]);
  return Detail.apply(model, {
    detail: params.detail,
    drawings: [{ part: "grip", form: grip }],
  });
}
