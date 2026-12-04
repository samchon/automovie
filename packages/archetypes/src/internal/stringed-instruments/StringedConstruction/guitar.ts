import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { fret } from "./fret";
import { JOINT } from "./JOINT";
import { WOOD } from "./WOOD";
import { ESTIMATES } from "./ESTIMATES";
import { EBONY } from "./EBONY";
import { FRETS } from "./FRETS";
import { strings } from "./strings";

/**
 * A steel-string guitar lying on its back: the body from its tail at `-X` to
 * the neck joint at the origin's `X`, the neck from there to the nut at the
 * fourteenth fret's distance, and the headstock beyond.
 *
 * The strings and frets lie in the soundboard's plane, the body's depth above
 * the floor. `fret<n>` is the place a fingertip stops the strings behind the
 * `n`th fret, the middle of the space from fret `n - 1`, a bar across the
 * fingerboard; `string<n>` each string from the nut to the saddle, `string1`
 * the high E on the `-Z` edge, the outer strings as far apart at the nut as
 * the nut is wide; `neck` the neck between the nut and the body, gripped by
 * the fretting hand; `body` the soundboard between the neck's end and the
 * saddle, where the strumming hand meets the strings.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 */
export function guitar(builder: Builder, d: Drawn): void {
  const scale: number = d.scale!;
  const top: number = d.bodyDepth!;
  const nutX: number = fret(scale, JOINT);
  const saddleX: number = nutX - scale;
  const nutWidth: number = d.nut!;
  const saddleWidth: number = d.saddle!;
  function boardWidth(x: number): number {
    return nutWidth + ((saddleWidth - nutWidth) * (nutX - x)) / scale;
  }
  builder.box(
    "body",
    AutoMovieEngineVector3.create(d.bodyLength!, top, d.bodyWidth!),
    AutoMovieEngineVector3.create(-d.bodyLength! / 2, top / 2, 0),
    { color: WOOD },
  );
  builder.box(
    "neck",
    AutoMovieEngineVector3.create(nutX, ESTIMATES.neck, boardWidth(nutX / 2)),
    AutoMovieEngineVector3.create(nutX / 2, top - ESTIMATES.neck / 2, 0),
    { color: EBONY },
  );
  builder.box(
    "headstock",
    AutoMovieEngineVector3.create(
      ESTIMATES.head,
      ESTIMATES.neck / 2,
      nutWidth * 1.6,
    ),
    AutoMovieEngineVector3.create(
      nutX + ESTIMATES.head / 2,
      top - ESTIMATES.neck / 4,
      0,
    ),
    { color: WOOD },
  );
  for (let n: number = 1; n <= FRETS; n++) {
    const x: number = nutX - (fret(scale, n - 1) + fret(scale, n)) / 2;
    builder.affordance({
      id: `fret${n}`,
      kind: "bar",
      symmetry: "half",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(x, top, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      length: boardWidth(x),
    });
  }
  strings(
    builder,
    6,
    AutoMovieEngineVector3.create(nutX, top, 0),
    AutoMovieEngineVector3.create(saddleX, top, 0),
    nutWidth,
    saddleWidth,
  );
  builder.affordance({
    id: "neck",
    kind: "bar",
    symmetry: "half",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(nutX / 2, top, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    length: nutX,
  });
  builder.affordance({
    id: "body",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(saddleX / 2, top, 0),
    ),
    extent: null,
    width: -saddleX,
    depth: saddleWidth,
  });
}
