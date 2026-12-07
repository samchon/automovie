import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { STRINGED_CONSTRUCTION_EBONY } from "./STRINGED_CONSTRUCTION_EBONY";
import { STRINGED_CONSTRUCTION_ESTIMATES } from "./STRINGED_CONSTRUCTION_ESTIMATES";
import { STRINGED_CONSTRUCTION_WOOD } from "./STRINGED_CONSTRUCTION_WOOD";
import type { StringedConstructionBuilder } from "./StringedConstructionBuilder";
import type { StringedConstructionDrawn } from "./StringedConstructionDrawn";
import { stringsStringedConstruction } from "./stringsStringedConstruction";

/**
 * A violin lying on its back: the body as its lower bout, waist and upper
 * bout from the tail at `-X` to the neck's root at the origin's `X`, the rib
 * height deep, the neck to the nut and the pegbox and scroll beyond.
 *
 * `string<n>` is each string from the nut, at the neck's thickness above the
 * top, to the bridge, at the bridge's height, `string1` the E on the `-Z`
 * edge, spaced as the luthiers' table gives at the nut and the bridge; `neck`
 * the neck gripped by the left hand. The chinrest is not built: no source
 * read places it.
 *
 * The strings run their 327 mm from the nut, the neck's 138 mm off the body,
 * so the bridge falls 5 mm short of the 194 mm body stop the sheet also
 * gives: the string length wins, as the length the fingers stop.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function violinStringedConstruction(builder: StringedConstructionBuilder, d: StringedConstructionDrawn): void {
  const length: number = d.bodyLength!;
  const rib: number = d.rib!;
  const parts: readonly [string, number, number, number][] = [
    ["lower-bout", -length, -0.6 * length, d.lowerBout!],
    ["waist", -0.6 * length, -0.4 * length, d.waist!],
    ["upper-bout", -0.4 * length, 0, d.upperBout!],
  ];
  for (const [id, from, to, width] of parts)
    builder.box(
      id,
      AutoMovieEngineVector3.create(to - from, rib, width),
      AutoMovieEngineVector3.create((from + to) / 2, rib / 2, 0),
      {
        color: STRINGED_CONSTRUCTION_WOOD,
      },
    );
  const nutX: number = d.neck!;
  const thick: number = d.neckThickness!;
  const board: number = d.fingerboard!;
  builder.box(
    "neck",
    AutoMovieEngineVector3.create(nutX, thick, board),
    AutoMovieEngineVector3.create(nutX / 2, rib + thick / 2, 0),
    { color: STRINGED_CONSTRUCTION_EBONY },
  );
  builder.box(
    "scroll",
    AutoMovieEngineVector3.create(
      STRINGED_CONSTRUCTION_ESTIMATES.scroll,
      thick,
      board,
    ),
    AutoMovieEngineVector3.create(
      nutX + STRINGED_CONSTRUCTION_ESTIMATES.scroll / 2,
      rib + thick / 2,
      0,
    ),
    { color: STRINGED_CONSTRUCTION_WOOD },
  );
  stringsStringedConstruction(
    builder,
    4,
    AutoMovieEngineVector3.create(nutX, rib + thick, 0),
    AutoMovieEngineVector3.create(nutX - d.scale!, rib + d.bridgeHeight!, 0),
    d.nutSpacing!,
    d.bridgeSpacing!,
  );
  builder.affordance({
    id: "neck",
    kind: "bar",
    symmetry: "half",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(nutX / 2, rib + thick / 2, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    aperture: thick,
    length: nutX,
  });
}
