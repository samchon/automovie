import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";

import { FOREST_AXE_HICKORY } from "./FOREST_AXE_HICKORY";
import { FOREST_AXE_HEAD_THICKNESS } from "./FOREST_AXE_HEAD_THICKNESS";

/**
 * Builds the axe on the long tool's builder: the head on the floor and its
 * edge, then the handle and the bar both hands hold.
 *
 * The handle's diameter is the one at which hickory of the read density, over
 * the handle's length below the head, weighs the read handle mass: d = sqrt(4
 * m / (pi rho L)); the head and the handle carry their read masses as
 * shares.
 * Parameter builder: The long tool's builder.
 * Parameter d: The drawn dimensions: the length, the edge, the head's length and
 * mass, and the mass.
 */
export function buildForestAxe(builder: Builder, d: Drawn): void {
  const length: number = d.length!;
  const edge: number = d.edge!;
  const head: number = d.headLength!;
  const handle: number = d.mass! - d.headMass!;
  const shaft: number = Math.sqrt(
    handle / (Math.PI * FOREST_AXE_HICKORY * (length - edge)),
  );
  // The head on the floor, its poll flush with the handle's back and its edge toward +Z.
  builder.box(
    "head",
    AutoMovieEngineVector3.create(FOREST_AXE_HEAD_THICKNESS, edge, head),
    AutoMovieEngineVector3.create(0, edge / 2, head / 2 - shaft),
    { color: "#6c7076", share: d.headMass! / d.mass! },
  );
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, edge / 2, head - shaft),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    width: edge,
  });
  builder.rod(
    "shaft",
    shaft,
    AutoMovieEngineVector3.create(0, edge, 0),
    AutoMovieEngineVector3.create(0, length, 0),
    { color: "#b98d5b", share: handle / d.mass! },
  );
  builder.affordance({
    id: "shaft",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, (edge + length) / 2, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "two-hand",
    aperture: 2 * shaft,
    length: length - edge,
  });
}

/**
 * A long tool under construction.
 */
type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeLongTool.Affordance,
  AutoMovieArchetypeLongTool.Dimension
>;

/**
 * A long tool's drawn dimensions.
 */
type Drawn = Readonly<
  Partial<Record<AutoMovieArchetypeLongTool.Dimension, number>>
>;
