import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { HandleContact } from "./HandleContact";
import type { Dimension } from "./Dimension";
import type { IHandleOptions } from "./IHandleOptions";
import { GRIP } from "./GRIP";

/**
 * Build a straight Y-axis handle and register its local grasp.
 *
 * The grasp faces `-Z`, spans up to 0.12 metres and uses the full diameter
 * for its aperture. The built cylinder starts at the origin.
 *
 * @param builder The tool model under construction.
 * @param length Handle length in metres.
 * @param radius Handle radius in metres.
 * @param options Optional steel finish, precision grip, round symmetry and
 *   butt-end placement. The other placement is near the working end.
 */
export function handle(
  builder: AutoMovieArchetypeBuilder<HandleContact, Dimension>,
  length: number,
  radius: number,
  options: IHandleOptions = {},
): void {
  builder.rod(
    "handle",
    radius,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, length, 0),
    options.steel === true
      ? { color: "#b9bcc0", surface: "steel" }
      : { color: "#8a5a35" },
  );
  const held: number = Math.min(length, GRIP);
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: options.round === true ? "round" : "half",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        options.atButt === true ? held / 2 : length - held / 2,
        0,
      ),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: options.precision === true ? "precision" : "power",
    aperture: 2 * radius,
    length: held,
  });
}
