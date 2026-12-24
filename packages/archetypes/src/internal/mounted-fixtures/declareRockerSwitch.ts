import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { declareSwitchPlate } from "./declareSwitchPlate";

type Dimension = AutoMovieArchetypeSwitch.Dimension;

const HALVES = [
  { id: "upper", up: 1 },
  { id: "lower", up: -1 },
] as const;

/**
 * A flat rocker that tilts about the level line through the middle of its back,
 * so that one end goes into the wall plate while the other comes out. It is
 * declared level, midway between its two positions.
 *
 * @todo The rocker stops wherever a finger leaves it. The compiler has no joint
 *   whose spring snaps it to the nearer end of its travel; one replaces the free
 *   hinge.
 */
export function declareRockerSwitch(
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSwitch.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const size = quantity<Dimension>("size");
  const tilt = quantity<Dimension>("tilt");
  const plate = declareSwitchPlate(rectangleOutline(width, size));
  return {
    type: "model",
    location,
    id: id ?? "rocker",
    name: "light switch",
    draw,
    parts: [
      plate.part,
      {
        id: "face",
        color: "#f7f5f0",
        shape: {
          type: "box",
          width,
          height: size,
          depth: quantity<Dimension>("faceDepth"),
        },
      },
    ],
    connections: [
      plate.connection,
      {
        parent: { part: "plate", align: { z: "max" } },
        child: { part: "face", align: { z: "min" } },
      },
    ],
    joints: [
      {
        id: "press",
        kind: "hinge",
        at: {
          part: "face",
          align: { z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: tilt,
        reverse: tilt,
        carries: ["face"],
        rides: null,
      },
    ],
    sites: touching(
      HALVES.map(({ id, up }) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: {
          part: "face",
          align: { z: "max" as const },
          offset: { y: scaled<Dimension>(0.25 * up, size) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: scaled<Dimension>(0.5, size),
        rides: "press" as const,
      })),
    ),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
