import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { FOREST_AXE_HEAD_THICKNESS } from "./FOREST_AXE_HEAD_THICKNESS";
import { FOREST_AXE_HICKORY } from "./FOREST_AXE_HICKORY";
import type { ForestAxeBuilder } from "./ForestAxeBuilder";
import type { ForestAxeDrawn } from "./ForestAxeDrawn";

/**
 * Builds the axe on the long tool's builder: the head on the floor and its
 * edge, then the handle and the bar both hands hold.
 *
 * The handle's diameter is the one at which hickory of the read density, over
 * the handle's length below the head, weighs the read handle mass: d = sqrt(4
 * m / (pi rho L)); the head and the handle carry their read masses as
 * shares.
 *
 * @param builder The long tool's builder.
 * @param d The drawn dimensions: the length, the edge, the head's length and
 *   mass, and the mass.
 */
export function buildForestAxe(
  builder: ForestAxeBuilder,
  d: ForestAxeDrawn,
): void {
  const length: number = d.length;
  const edge: number = d.edge;
  const head: number = d.headLength;
  const handle: number = d.mass - d.headMass;
  const shaft: number = Math.sqrt(
    handle / (Math.PI * FOREST_AXE_HICKORY * (length - edge)),
  );
  // The head on the floor, its poll flush with the handle's back and its edge toward +Z.
  builder.box(
    "head",
    AutoMovieCoreVector3.create(FOREST_AXE_HEAD_THICKNESS, edge, head),
    AutoMovieCoreVector3.create(0, edge / 2, head / 2 - shaft),
    { color: "#6c7076", share: d.headMass / d.mass },
  );
  const face: ReturnType<typeof AutoMovieArchetypeFrame.facing> =
    AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, edge / 2, head - shaft),
      AutoMovieCoreVector3.create(0, 0, 1),
      AutoMovieCoreVector3.create(0, 1, 0),
    );
  for (const id of ["face", "edge", "strike"] as const)
    builder.affordance({
      id,
      kind: "surface",
      direction: "normal",
      frame: face,
      extent: null,
      width: edge,
    });
  builder.affordance({
    id: "point",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, 0, 0),
      AutoMovieCoreVector3.create(0, -1, 0),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.rod(
    "shaft",
    shaft,
    AutoMovieCoreVector3.create(0, edge, 0),
    AutoMovieCoreVector3.create(0, length, 0),
    { color: "#b98d5b", share: handle / d.mass },
  );
  const middle: ReturnType<typeof AutoMovieArchetypeFrame.facing> =
    AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, (edge + length) / 2, 0),
      AutoMovieCoreVector3.create(0, 0, -1),
      AutoMovieCoreVector3.create(0, 1, 0),
    );
  const aperture: number = 2 * shaft;
  builder.affordance({
    id: "shaft",
    kind: "bar",
    symmetry: "round",
    frame: middle,
    extent: null,
    grip: "two-hand",
    aperture,
    length: length - edge,
  });
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: middle,
    extent: null,
    grip: "power",
    aperture,
  });
}
