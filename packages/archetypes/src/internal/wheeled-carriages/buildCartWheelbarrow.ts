import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { UP } from "../world-axes/UP";

/**
 * Builds a wheelbarrow: a tray over one front wheel, two legs behind and two
 * handles reaching back.
 */
export function buildCartWheelbarrow(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  d: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>,
): void {
  const grip: number = d.gripDiameter! / 2;
  const wheel: number = d.wheelDiameter! / 2;
  const length: number = d.length!;
  const handleHeight: number = d.handleHeight!;

  // The tray's 0.88 m length and 0.3 m depth are authored.
  const tray: number = 0.88;
  const rear: number = -length / 2 + AutoMovieArchetypeCart.GRIP;
  const middle: number = length / 2 - d.wheelDiameter! - tray / 2 + 0.2;
  builder.box(
    "tray",
    AutoMovieEngineVector3.create(d.width!, 0.3, tray),
    AutoMovieEngineVector3.create(0, handleHeight - 0.05, middle),
    {
      color: "#4f7f5a",
      density: 0.2,
    },
  );
  builder.rod(
    "wheel",
    wheel,
    AutoMovieEngineVector3.create(-0.04, wheel, length / 2 - wheel),
    AutoMovieEngineVector3.create(0.04, wheel, length / 2 - wheel),
    { color: "#22262b", surface: "rubber" },
  );
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const x: number = (sign * d.handleSpacing!) / 2;
    builder.rod(
      `shaft-${side}`,
      grip,
      AutoMovieEngineVector3.create(x, handleHeight, rear),
      AutoMovieEngineVector3.create(sign * 0.08, wheel, length / 2 - wheel),
      { color: "#8a8d91" },
    );
    builder.rod(
      `grip-${side}`,
      grip,
      AutoMovieEngineVector3.create(x, handleHeight, -length / 2),
      AutoMovieEngineVector3.create(x, handleHeight, rear),
      { color: "#22262b" },
    );
    builder.rod(
      `leg-${side}`,
      0.015,
      AutoMovieEngineVector3.create(x * 0.8, 0, -0.1),
      AutoMovieEngineVector3.create(x * 0.8, handleHeight - 0.2, -0.1),
      { color: "#8a8d91" },
    );
    builder.affordance({
      id: `${side}Handle`,
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          x,
          handleHeight,
          -length / 2 + AutoMovieArchetypeCart.GRIP / 2,
        ),
        UP,
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: d.gripDiameter!,
      length: AutoMovieArchetypeCart.GRIP,
    });
  }
  builder.affordance({
    id: "load",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, handleHeight - 0.2, middle),
    ),
    extent: null,
    width: d.width!,
    depth: tray,
  });
}
