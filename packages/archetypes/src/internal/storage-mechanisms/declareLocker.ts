import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { touching } from "../contact-surfaces/touching";
import { declareCabinetDoor } from "./declareCabinetDoor";
import { declareHollowCase } from "./declareHollowCase";
import { declareStorageFaces } from "./declareStorageFaces";

const STEEL: string = "#8f979e";

/** Each leg's corner of the footprint. */
const LEGS = [
  ["leg-1", 1, "max", 1, "max"],
  ["leg-2", -1, "min", 1, "max"],
  ["leg-3", 1, "max", -1, "min"],
  ["leg-4", -1, "min", -1, "min"],
] as const;

/**
 * A hollow body on four legs with a hat shelf, closed by one door that hangs on
 * its `-X` edge and carries a pull near the other.
 */
export function declareLocker(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStorage.Dimension>,
  params: AutoMovieArchetypeHingedCabinet.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHingedCabinet.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  type Node<T> = IAutoMovieModelDeclaration.INode<T, AutoMovieArchetypeStorage.Dimension>;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const legs = { dimension: "legs" } as const;
  const legWidth = { dimension: "legWidth" } as const;
  const panel = { dimension: "panel" } as const;
  const side = {
    operator: "-",
    left: depth,
    right: { dimension: "leaf" },
  } as const;
  const shell = declareHollowCase<AutoMovieArchetypeStorage.Dimension>(
    { width, height, depth: side, panel },
    { y: legs, z: { operator: "*", left: depth, right: -0.5 } },
    { color: STEEL, surface: "steel" },
  );
  const door = declareCabinetDoor(
    {
      part: "door",
      hinge: "door",
      pull: "pull",
      grasp: "doorPull",
      side: "side-right",
      sign: -1,
    },
    {
      width,
      height,
      pullHeight: {
        operator: "-",
        left: { dimension: "pullHeight" },
        right: legs,
      },
    },
    { color: "#a3acb4", surface: "steel" },
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "storage",
    name: "locker",
    draw,
    parts: [
      ...LEGS.map(
        ([leg]): Node<IAutoMovieModelElement> => ({
          id: leg,
          shape: { type: "box", width: legWidth, height: legs, depth: legWidth },
          color: STEEL,
          surface: "steel",
        }),
      ),
      ...shell.parts,
      {
        id: "shelf",
        shape: {
          type: "box",
          width: {
            operator: "-",
            left: width,
            right: { operator: "*", left: 2, right: panel },
          },
          height: panel,
          depth: { operator: "-", left: side, right: panel },
        },
        color: STEEL,
        surface: "steel",
      },
      ...door.parts,
    ],
    connections: [
      ...LEGS.map(
        ([leg, sx, x, sz, z]): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: null,
            offset: {
              x: { operator: "*", left: 0.5 * sx, right: width },
              z: { operator: "*", left: 0.5 * sz, right: depth },
            },
          },
          child: { part: leg, align: { x, y: "min", z } },
        }),
      ),
      ...shell.connections,
      {
        parent: {
          part: "back",
          align: { y: "min", z: "max" },
          offset: { y: { dimension: "shelfHeight" } },
        },
        child: { part: "shelf", align: { y: "max", z: "min" } },
      },
      door.connection,
    ],
    joints: [door.joint],
    sites: touching([
      {
        id: "shelf1",
        kind: "stack-top",
        at: { part: "shelf", align: { y: "max" } },
      },
      ...declareStorageFaces(
        width,
        { operator: "+", left: legs, right: height },
        depth,
      ),
      door.site,
    ]),
    relations: [
      door.relation,
      {
        type: "apart",
        things: LEGS.map(([leg]) => leg),
        from: LEGS.map(([leg]) => leg),
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
