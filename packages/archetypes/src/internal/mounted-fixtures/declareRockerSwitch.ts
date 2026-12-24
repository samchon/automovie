import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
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
 * A staging turns it to one of the two ends of its travel.
 */
export function declareRockerSwitch(
  params: AutoMovieArchetypeSwitch.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSwitch.Affordance, Dimension> {
  const colors = { ...FIXTURE_COLORS.rocker, ...params.colors };
  const width = quantity<Dimension>("width");
  const size = quantity<Dimension>("size");
  const tilt = quantity<Dimension>("tilt");
  const plate = declareSwitchPlate(
    rectangleOutline(width, size),
    colors.plate,
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "rocker",
    name: "light switch",
    draw,
    parts: [
      plate.part,
      {
        id: "face",
        color: colors.face,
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
