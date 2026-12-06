import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRailCarriage } from "../../vehicles/AutoMovieArchetypeRailCarriage";
import { RAIL_CARRIAGE_REFERENCE } from "./RAIL_CARRIAGE_REFERENCE";
import { PLATFORM_CONCRETE_DENSITY } from "./PLATFORM_CONCRETE_DENSITY";
import { UP } from "../world-axes/UP";

/**
 * A one-car segment of a level-boarding station platform, aligned with
 * `AutoMovieArchetypeRailCarriage.create` at the parked carriage's origin and
 * orientation.
 */
export function createPlatformRailCarriageArchetype(
  params: AutoMovieArchetypeRailCarriage.IPlatformParams = {},
): AutoMovieArchetype<"platform" | "platformEdge", never> {
  const builder: AutoMovieArchetypeBuilder<
    "platform" | "platformEdge",
    never
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "railPlatform",
    name: "rail platform",
    material: "concrete",
    draw: new AutoMovieArchetypeDrawSession<never>(
      "railPlatform",
      {},
      undefined,
    ),
  });
  const depth: number = 11 * AutoMovieArchetypeUnits.FOOT;
  const length: number = 75 * AutoMovieArchetypeUnits.FOOT;
  const height: number = RAIL_CARRIAGE_REFERENCE.floor;
  const edge: number =
    RAIL_CARRIAGE_REFERENCE.width / 2 + 0.075;
  builder.box(
    "platform-edge-strip",
    AutoMovieEngineVector3.create(
      AutoMovieArchetypeUnits.FOOT,
      height,
      length,
    ),
    AutoMovieEngineVector3.create(
      edge + AutoMovieArchetypeUnits.FOOT / 2,
      height / 2,
      0,
    ),
    {
      color: "#e4b63a",
    },
  );
  builder.box(
    "platform-deck",
    AutoMovieEngineVector3.create(
      depth - AutoMovieArchetypeUnits.FOOT,
      height,
      length,
    ),
    AutoMovieEngineVector3.create(
      edge + (depth + AutoMovieArchetypeUnits.FOOT) / 2,
      height / 2,
      0,
    ),
    {
      color: "#a6a29b",
    },
  );
  builder.affordance({
    id: "platform",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(edge + depth / 2, height, 0),
    ),
    extent: null,
    width: depth,
    depth: length,
  });
  builder.affordance({
    id: "platformEdge",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(edge, height, 0),
      UP,
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    length,
  });
  return builder.build(PLATFORM_CONCRETE_DENSITY * depth * length * height);
}
