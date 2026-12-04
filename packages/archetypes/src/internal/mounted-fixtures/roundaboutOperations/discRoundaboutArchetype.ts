import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRoundabout } from "../../../architecture/AutoMovieArchetypeRoundabout";

/**
 * The disc with its four grab bars as one rigid model whose origin is on the
 * spindle at ground level: the platform's top at the roundabout's height, bar
 * `k` at the angle `k` quarter turns from `+z` toward `+x`, just inboard of the
 * rim.
 */
export function discRoundaboutArchetype(
  roundabout: Pick<AutoMovieArchetype<AutoMovieArchetypeRoundabout.Affordance, AutoMovieArchetypeRoundabout.Dimension>, "dimensions">,
): AutoMovieArchetype<AutoMovieArchetypeRoundabout.DiscAffordance, AutoMovieArchetypeRoundabout.DiscDimension> {
  const radius: number = roundabout.dimensions.radius!;
  const height: number = roundabout.dimensions.height!;
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeRoundabout.DiscDimension> =
    new AutoMovieArchetypeDrawSession(
      "roundaboutDisc",
      { radius: "m", height: "m", mass: "kg" },
      undefined,
      {},
    );
  draw.derive("radius", radius);
  draw.derive("height", height);
  // 60 kg a square metre of steel deck: a provisional construction estimate.
  const mass: number = draw.derive("mass", 60 * Math.PI * radius * radius);
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeRoundabout.DiscAffordance, AutoMovieArchetypeRoundabout.DiscDimension> =
    new AutoMovieArchetypeBuilder({
      name: "roundabout disc",
      material: "steel",
      draw,
    });
  builder.rod(
    "platform",
    radius,
    AutoMovieEngineVector3.create(0, height - 0.03, 0),
    AutoMovieEngineVector3.create(0, height, 0),
    { color: "#3a86ff" },
  );
  builder.affordance({
    id: "platform",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, 0),
    ),
    extent: null,
    width: 2 * radius,
    depth: 2 * radius,
  });
  const ids: readonly AutoMovieArchetypeRoundabout.DiscAffordance[] = ["bar0", "bar1", "bar2", "bar3"];
  for (const [k, id] of ids.entries()) {
    const angle: number = (k * Math.PI) / 2;
    const out: number = radius - INBOARD;
    const at = AutoMovieEngineVector3.create(
      out * Math.sin(angle),
      height + BAR,
      out * Math.cos(angle),
    );
    builder.rod(`${id}Post`, 0.02, { ...at, y: height }, at, {
      color: "#333333",
    });
    builder.affordance({
      id,
      kind: "handle",
      symmetry: "round",
      grip: "power",
      frame: AutoMovieArchetypeFrame.facing(
        at,
        AutoMovieEngineVector3.create(Math.sin(angle), 0, Math.cos(angle)),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      length: 0.2,
      aperture: 0.03,
    });
  }
  return builder.build(mass);
}

/*
 * Grab bar height above the platform and its distance inboard of the rim,
 * metres (provisional construction estimate).
 */
const BAR: number = 0.7;

/*
 * The grab bar's distance inboard of the rim, metres (provisional construction
 * estimate).
 */
const INBOARD: number = 0.1;
