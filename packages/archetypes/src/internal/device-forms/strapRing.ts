import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, root } = MEASURE;

/** Straight links of the ring. With them it leaves its oval by at most a hundredth. */
const LINKS: number = 24;

/**
 * A strap closed round an oval wrist whose axis runs along `X`, standing on its lowest point:
 * `strap0`, `strap1` and so on, from the highest one toward `+Z`.
 *
 * The low form is a ring of flat links. The high one is the oval itself, and the links lie in it.
 *
 * @param strap Half the wrist's height and half its width along `Z`, and the strap's own width
 *   and thickness, metres.
 */
export function strapRing(
  strap: {
    readonly deep: Measure;
    readonly wide: Measure;
    readonly width: Measure;
    readonly thickness: Measure;
  },
  more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">,
): Record<string, IObjectPart.IPiece> {
  const { deep, wide, width, thickness } = strap;
  const centre: Measure = plus(deep, thickness);
  const [y, z] = [deep, wide].map((half) => plus(half, times(0.5, thickness)));
  const pieces: Record<string, IObjectPart.IPiece> = {};
  for (let link: number = 0; link < LINKS; ++link) {
    const [from, to] = [link, link + 1].map((step) => (2 * Math.PI * (step - 0.5)) / LINKS);
    // A link looks the same from both ends, so it always runs toward `+Z`.
    const way: 1 | -1 = Math.cos(from!) + Math.cos(to!) >= -1e-12 ? 1 : -1;
    const rise: Measure = times(way * (Math.cos(to!) - Math.cos(from!)), y!);
    const run: Measure = times(way * (Math.sin(to!) - Math.sin(from!)), z!);
    const length: Measure = root(plus(times(rise, rise), times(run, run)));
    const cosine: Measure = root(times(0.5, plus(1, over(run, length))));
    const at: IObjectPart.Point = [
      0,
      plus(centre, times((Math.cos(from!) + Math.cos(to!)) / 2, y!)),
      times((Math.sin(from!) + Math.sin(to!)) / 2, z!),
    ];
    pieces[`strap${link}`] = {
      ...boxPiece([width, thickness, length], {
        ...more,
        at,
        turn: [over(times(-0.5, over(rise, length)), cosine), 0, 0, cosine],
      }),
      ...(link === 0 ? { drawing: oval(at[1]) } : {}),
    };
  }
  return pieces;

  /** The whole ring in the axes of the highest link, which lies level. */
  function oval(height: Measure): IObjectPart.IPiece["drawing"] {
    const ring = (thick: Measure) =>
      ({
        type: "superellipse",
        right: plus(deep, thick),
        left: plus(deep, thick),
        up: plus(wide, thick),
        down: plus(wide, thick),
        exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
        centre: { x: less(centre, height), y: 0 },
      }) as const;
    return Sketch.sweep<string>({
      correspondence: "parameter",
      spine: {
        points: [
          { x: times(-0.5, width), y: 0, z: 0 },
          { x: times(0.5, width), y: 0, z: 0 },
        ],
        normal: { x: 0, y: 1, z: 0 },
      },
      stations: [{ at: 0, section: ring(thickness), holes: [ring(0)] }],
    });
  }
}
