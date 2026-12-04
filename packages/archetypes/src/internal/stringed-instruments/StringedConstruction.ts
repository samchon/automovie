import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

/*
 * How createInstrument builds its stringed instruments: a steel-string
 * guitar and a violin, each lying on its back with its neck toward `+X`.
 *
 * Fret positions follow equal temperament: the `n`th fret stands `scale (1 -
 * 2^(-n/12))` from the nut, since each fret shortens the sounding string by a
 * semitone's ratio, the twelfth root of two. Every string, fret and grip is
 * placed from the makers' and luthiers' read sizes; the estimates below size
 * only parts no act reads.
 */
export namespace StringedConstruction {
  /*
   * A steel-string guitar's frets, as the Martin D-28 has them.
   */
  export const FRETS: number = 20;

  /*
   * The fret where the guitar's neck meets its body, as the Martin D-28 has it.
   */
  export const JOINT: number = 14;

  /*
   * The construction sizes no source read gives, metres, each an estimate no
   * act reads and no band declares: `neck`, a guitar neck's depth under the
   * soundboard's plane; `head`, its headstock's length; `scroll`, a violin's
   * pegbox and scroll length.
   */
  export const ESTIMATES: Readonly<IEstimates> = {
    neck: 0.022,
    head: 0.19,
    scroll: 0.09,
  };

  /*
   * A fret's distance from the nut along the string.
   * Parameter scale: The string's sounding length from the nut to the saddle,
   * metres.
   * Parameter fret: The fret's number, 0 for the nut.
   * Returns: The distance, metres.
   */
  export function fret(scale: number, fret: number): number {
    return scale * (1 - Math.pow(2, -fret / 12));
  }

  /*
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

  /*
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
   * Parameter builder: The builder to fill.
   * Parameter d: The drawn dimensions.
   */
  export function violin(builder: Builder, d: Drawn): void {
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
          color: WOOD,
        },
      );
    const nutX: number = d.neck!;
    const thick: number = d.neckThickness!;
    const board: number = d.fingerboard!;
    builder.box(
      "neck",
      AutoMovieEngineVector3.create(nutX, thick, board),
      AutoMovieEngineVector3.create(nutX / 2, rib + thick / 2, 0),
      { color: EBONY },
    );
    builder.box(
      "scroll",
      AutoMovieEngineVector3.create(ESTIMATES.scroll, thick, board),
      AutoMovieEngineVector3.create(
        nutX + ESTIMATES.scroll / 2,
        rib + thick / 2,
        0,
      ),
      { color: WOOD },
    );
    strings(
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

  /** The `ESTIMATES`. */
  export interface IEstimates {
    neck: number;
    head: number;
    scroll: number;
  }
}

/*
 * Varnished wood.
 */
const WOOD: string = "#8a5a2b";

/*
 * An ebony fingerboard.
 */
const EBONY: string = "#1f1a17";

/*
 * Lay the strings from the nut to the bridge, each a `bar` named `string<n>`,
 * `string1` on the `-Z` edge.
 * Parameter builder: The builder to fill.
 * Parameter count: How many strings.
 * Parameter nut: The nut's middle, where the strings leave it, metres.
 * Parameter bridge: The bridge's middle, where the strings meet it, metres.
 * Parameter atNut: The outer strings' span at the nut, metres.
 * Parameter atBridge: Their span at the bridge, metres.
 */
function strings(
  builder: Builder,
  count: number,
  nut: IAutoMovieVector3,
  bridge: IAutoMovieVector3,
  atNut: number,
  atBridge: number,
): void {
  for (let k: number = 1; k <= count; k++) {
    const share: number = (k - 1) / (count - 1) - 0.5;
    const from: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      nut.x,
      nut.y,
      nut.z + share * atNut,
    );
    const to: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      bridge.x,
      bridge.y,
      bridge.z + share * atBridge,
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(from, to);
    builder.affordance({
      id: `string${k}`,
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(from, to), 0.5),
        AutoMovieEngineVector3.create(0, 1, 0),
        along,
      ),
      extent: null,
      length: AutoMovieEngineVector3.length(along),
    });
  }
}

/*
 * The builder every construction fills.
 */
type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeInstrument.Affordance,
  AutoMovieArchetypeInstrument.Dimension
>;

/*
 * The drawn dimensions.
 */
type Drawn = Partial<Record<AutoMovieArchetypeInstrument.Dimension, number>>;
