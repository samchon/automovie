import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { LongImplementDrawGroundToolBuilt } from "./LongImplementDrawGroundToolBuilt";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { ILongImplementDrawGroundHead } from "./ILongImplementDrawGroundHead";
import type { ILongImplementDrawGroundShaft } from "./ILongImplementDrawGroundShaft";

/**
 * Build the head and two-hand shaft of a ground-contact implement.
 * Parameter builder: The implement under construction.
 * Parameter head: The head dimensions in metres, its finish and its relative
 * density.
 * Parameter shaft: The shaft radius and end height, in metres.
 */
export function groundToolLongImplementDraw<Contact extends string>(
  builder: AutoMovieArchetypeBuilder<Contact | LongImplementDrawGroundToolBuilt, LongImplementDrawDimension>,
  head: ILongImplementDrawGroundHead,
  shaft: ILongImplementDrawGroundShaft,
): void {
  const top: number = shaft.top;
  const radius: number = shaft.radius;
  const height: number = head.height;
  builder.box(
    "head",
    AutoMovieEngineVector3.create(head.width, height, head.depth),
    AutoMovieEngineVector3.create(0, height / 2, 0),
    { color: head.color, density: head.density },
  );
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: head.width,
  });
  builder.rod(
    "shaft",
    radius,
    AutoMovieEngineVector3.create(0, height, 0),
    AutoMovieEngineVector3.create(0, top, 0),
    { color: "#b98d5b" },
  );
  builder.affordance({
    id: "shaft",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, (height + top) / 2, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "two-hand",
    aperture: 2 * radius,
    length: top - height,
  });
}
