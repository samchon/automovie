import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SALOON_DOOR_COLOR } from "./SALOON_DOOR_COLOR";

/**
 * Two leaves that meet mid-opening, each on its own double-acting hinge in the
 * middle of its thickness, half that thickness in from its edge.
 *
 * A leaf that nobody moves swings about the middle on its spring until it comes
 * to rest there.
 */
export function declareSaloonDoor(
  params: AutoMovieArchetypeSaloonDoor.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeSaloonDoor.Dimension>,
  build: AutoMovieArchetypeSaloonDoor.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSaloonDoor.Affordance,
  AutoMovieArchetypeSaloonDoor.Dimension
> {
  const { id = "saloonDoor", location, size } = params;
  const opening = { dimension: "opening" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const gap = { dimension: "gap" } as const;
  const mass = { dimension: "mass" } as const;
  const half = difference<AutoMovieArchetypeSaloonDoor.Dimension>(
    scaled(0.5, opening),
    sum<never>(build.jamb, scaled<never>(0.5, build.meeting)),
  );
  const leaves = [
    {
      part: "leaf-left",
      hinge: "leftLeaf",
      push: "leftPush",
      sign: 1,
      jamb: "max",
    },
    {
      part: "leaf-right",
      hinge: "rightLeaf",
      push: "rightPush",
      sign: -1,
      jamb: "min",
    },
  ] as const;
  return {
    type: "model",
    id,
    location,
    name: size === undefined ? "saloon doors" : `saloon doors for a ${size} opening`,
    draw,
    parts: leaves.map(({ part }) => ({
      id: part,
      color: params.color ?? SALOON_DOOR_COLOR,
      shape: { type: "box", width: half, height, depth: thickness },
    })),
    connections: leaves.map(({ part, sign, jamb }) => ({
      parent: {
        part: null,
        offset: {
          x: difference<AutoMovieArchetypeSaloonDoor.Dimension>(
            scaled(scaled<never>(sign, 0.5), opening),
            scaled<never>(sign, build.jamb),
          ),
          y: gap,
        },
      },
      child: { part, align: { x: jamb, y: "min" } },
    })),
    joints: leaves.map(({ part, hinge, sign, jamb }) => ({
      id: hinge,
      kind: "hinge",
      at: {
        part,
        align: { x: jamb },
        offset: { x: scaled(scaled<never>(-0.5, sign), thickness) },
        facing: {
          out: { x: 0, y: sign, z: 0 },
          along: { x: -sign, y: 0, z: 0 },
        },
      },
      travel: build.swing,
      reverse: build.swing,
      carries: [part],
      rides: null,
    })),
    sites: touching([
      ...leaves.map(({ part, push }) => ({
        id: push,
        at: {
          part,
          align: { z: "max" as const },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: half,
        depth: height,
      })),
      {
        id: "passage",
        at: { part: null },
        width: opening,
        height: { operator: "+", left: gap, right: height },
      },
    ]),
    rig: {
      symmetries: sidesAlike([["leftLeaf", "rightLeaf"], ["leftPush", "rightPush"]]),
      coordinates: leaves.map(({ hinge }) => ({
        coordinate: { of: hinge },
        ...build.spring,
      })),
      loose: [
        {
          type: "joints",
          id: "leaves",
          joints: leaves.map(({ hinge }) => hinge),
        },
      ],
    },
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
