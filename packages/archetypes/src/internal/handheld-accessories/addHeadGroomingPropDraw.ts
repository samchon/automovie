import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { GroomingPropDrawAddHeadContact } from "./GroomingPropDrawAddHeadContact";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import type { IGroomingPropDrawHead } from "./IGroomingPropDrawHead";
import type { IGroomingPropDrawHeadColors } from "./IGroomingPropDrawHeadColors";

/**
 * Construct a cylindrical handle and flat rectangular working head.
 *
 * The butt lies at Z zero and the head ends at the overall Z length. The
 * handle grip and working face both point toward `+Y`.
 *
 * @param builder The prepared prop with its adopted measurement record.
 * @param dimensions Overall length, handle diameter and head size in metres.
 * @param colors Independent colours for the handle and working head.
 */
export function addHeadGroomingPropDraw(
  builder: AutoMovieArchetypeBuilder<GroomingPropDrawAddHeadContact, GroomingPropDrawDimension>,
  dimensions: IGroomingPropDrawHead,
  colors: IGroomingPropDrawHeadColors,
): void {
  const { length, width, head, across }: typeof dimensions = dimensions;
  builder.rod(
    "handle",
    width / 2,
    AutoMovieEngineVector3.create(0, width / 2, 0),
    AutoMovieEngineVector3.create(0, width / 2, length - head),
    { color: colors.handle },
  );
  builder.box(
    "head",
    AutoMovieEngineVector3.create(across, width * 1.6, head),
    AutoMovieEngineVector3.create(0, width * 0.8, length - head / 2),
    { color: colors.head },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, width / 2, (length - head) / 2),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: width,
    length: length - head,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, width * 1.6, length - head / 2),
    ),
    extent: null,
    width: across,
    depth: head,
  });
}
