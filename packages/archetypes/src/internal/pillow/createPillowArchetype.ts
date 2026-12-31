import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { createCushionSections } from "../soft-cushion/createCushionSections";
import { thicknessAt } from "../soft-cushion/thicknessAt";
import { PILLOW_BUILD } from "./PILLOW_BUILD";
import { PILLOW_LOOKS } from "./PILLOW_LOOKS";
import { drawPillow } from "./drawPillow";

/** A stuffed bed pillow or throw cushion lying on its broad face. */
export function createPillowArchetype(
  params: AutoMovieArchetypePillow.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const build = { ...PILLOW_BUILD, ...params.build };
  const looks = PILLOW_LOOKS[params.kind];

  const corner = (
    id: "leftCornerGrip" | "rightCornerGrip",
    side: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => {
    const x = scaled<Dimension>(scaled<never>(side, build.corner), width);
    const z = scaled<Dimension>(build.corner, length);
    return {
      id,
      symmetry: "none",
      at: {
        part: "cushion",
        axes: "model",
        offset: { x, z },
        facing: {
          out: { x: side, y: 0, z: 1 },
          along: { x: scaled<never>(-1, side), y: 0, z: 1 },
        },
      },
      aperture: thicknessAt<Dimension>("cushion", x, z),
      length: scaled(difference<never>(0.5, build.corner), sum<Dimension>(width, length)),
    };
  };
  const face = (
    id: "restFace" | "centerHug",
    side: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    at: {
      part: "cushion",
      align: { x: "center", y: side === 1 ? "max" : "min", z: "center" },
      axes: "model",
      facing: { out: { x: 0, y: side, z: 0 }, along: { x: 1, y: 0, z: 0 } },
    },
    width: scaled(0.5, width),
    depth: scaled(0.5, length),
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "pillow",
    name: params.name ?? looks.name,
    draw: drawPillow(params, seed),
    parts: [
      {
        id: "cushion",
        shape: {
          type: "loft",
          outer: createCushionSections<Dimension>(
            width,
            length,
            { dimension: "thickness" },
            { dimension: "seam" },
            build.swelling,
          ),
        },
        color: params.color ?? looks.color,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "cushion", align: { y: "min" } },
      },
    ],
    sites: touching([
      face("restFace", 1),
      face("centerHug", -1),
      corner("leftCornerGrip", 1),
      corner("rightCornerGrip", -1),
    ]),
    rig: {
      symmetries: sidesAlike([["leftCornerGrip", "rightCornerGrip"]]),
    },
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}
type Affordance = AutoMovieArchetypePillow.Affordance;
type Dimension = AutoMovieArchetypePillow.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
