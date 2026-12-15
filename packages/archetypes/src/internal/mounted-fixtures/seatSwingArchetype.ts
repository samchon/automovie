import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeSwing } from "../../architecture/structure/AutoMovieArchetypeSwing";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * The seat with its chains as one rigid model whose origin is the pivot: the
 * sitting surface hangs `length` below it, and each chain grip is the swing's
 * `grip` above the seat on its chain.
 */
export function seatSwingArchetype(
  swing: Pick<AutoMovieArchetype<AutoMovieArchetypeSwing.Affordance, AutoMovieArchetypeSwing.Dimension>, "dimensions">,
): AutoMovieArchetype<AutoMovieArchetypeSwing.SeatAffordance, AutoMovieArchetypeSwing.SeatDimension> {
  const pivot: number = swing.dimensions.pivot!;
  const clearance: number = swing.dimensions.clearance!;
  const seatWidth: number = swing.dimensions.seatWidth!;
  const seatDepth: number = swing.dimensions.seatDepth!;
  const grip: number = swing.dimensions.grip!;
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSwing.SeatDimension> =
    new AutoMovieArchetypeDrawSession(
      "swingSeat",
      { length: "m", width: "m", depth: "m", mass: "kg" },
      undefined,
      {},
    );
  const length: number = draw.derive("length", pivot - clearance);
  draw.derive("width", seatWidth);
  draw.derive("depth", seatDepth);
  // A rubber seat of about 2 kg with its chains: a provisional estimate.
  const mass: number = draw.derive("mass", 4);
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeSwing.SeatAffordance, AutoMovieArchetypeSwing.SeatDimension> =
    new AutoMovieArchetypeBuilder({
      name: "swing seat",
      material: "rubber",
      draw,
    });
  builder.box(
    "seat",
    AutoMovieCoreVector3.create(seatWidth, 0.03, seatDepth),
    AutoMovieCoreVector3.create(0, -length - 0.015, 0),
    { color: "#222222" },
  );
  for (const side of [-1, 1] as const) {
    builder.rod(
      side < 0 ? "rightChainLink" : "leftChainLink",
      0.008,
      AutoMovieCoreVector3.create((side * seatWidth) / 2, 0, 0),
      AutoMovieCoreVector3.create((side * seatWidth) / 2, -length, 0),
      { color: "#9a9a9a" },
    );
    builder.affordance({
      id: side < 0 ? "rightChain" : "leftChain",
      kind: "handle",
      symmetry: "round",
      grip: "power",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieCoreVector3.create((side * seatWidth) / 2, grip - length, 0),
        AutoMovieCoreVector3.create(0, 0, -1),
        AutoMovieCoreVector3.create(0, 1, 0),
      ),
      extent: null,
      length: 0.2,
      aperture: 0.02,
    });
  }
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, -length, seatDepth / 2),
    ),
    extent: null,
    width: seatWidth,
    depth: seatDepth,
  });
  return builder.build(mass);
}
