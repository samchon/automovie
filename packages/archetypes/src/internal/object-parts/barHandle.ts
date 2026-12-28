import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_LAYS } from "./BAR_LAYS";
import type { IObjectPart } from "./IObjectPart";
import { OBJECT_TURNS } from "./OBJECT_TURNS";
import { rodPiece } from "./rodPiece";

/**
 * A round bar that stands off a face on two posts, with the site at which it is held.
 *
 * @param name The first word of its pieces, `<name>Bar`, `<name>PostA` and `<name>PostB`.
 * @param bar Its place on the face, its sizes in metres and its matter.
 */
export function barHandle(name: string, bar: IBarHandle): {
  readonly pieces: Record<string, IObjectPart.IPiece>;
  readonly site: IObjectPart.ISite;
} {
  const lay = BAR_LAYS[bar.lay];
  const place = (
    along: IObjectPart.Measure,
    out: IObjectPart.Measure,
  ): IObjectPart.Point => [
    offset(bar.at[0], lay.along[0], along, lay.out[0], out),
    offset(bar.at[1], lay.along[1], along, lay.out[1], out),
    offset(bar.at[2], lay.along[2], along, lay.out[2], out),
  ];
  const carried: Pick<IObjectPart.IPiece, "matter" | "on"> = {
    matter: bar.matter,
    ...(bar.on !== undefined ? { on: bar.on } : {}),
  };
  const apart: IObjectPart.Measure = difference<string>(
    scaled<string>(0.5, bar.length),
    bar.radius,
  );
  const post = (side: 1 | -1): IObjectPart.IPiece =>
    rodPiece(bar.radius, bar.stand, {
      ...carried,
      at: place(scaled<string>(side, apart), scaled<string>(0.5, bar.stand)),
      turn: POST_TURNS[bar.lay.charAt(2) as "x" | "y" | "z"],
    });
  return {
    pieces: {
      [`${name}Bar`]: rodPiece(bar.radius, bar.length, {
        ...carried,
        at: place(0, bar.stand),
        turn: lay.rod,
      }),
      [`${name}PostA`]: post(1),
      [`${name}PostB`]: post(-1),
    },
    site: {
      ...carried,
      at: place(0, bar.stand),
      turn: lay.site,
      surface: {
        type: "span",
        length: difference<string>(bar.length, scaled<string>(4, bar.radius)),
        radius: bar.radius,
      },
    },
  };
}

interface IBarHandle extends Pick<IObjectPart.IPiece, "matter" | "on"> {
  /** The middle of the bar's foot, on the face that carries it. */
  readonly at: IObjectPart.Point;
  readonly lay: keyof typeof BAR_LAYS;

  /** The whole length of the bar. */
  readonly length: IObjectPart.Measure;
  readonly radius: IObjectPart.Measure;

  /** From the face to the bar's axis. */
  readonly stand: IObjectPart.Measure;
}

const POST_TURNS = {
  x: OBJECT_TURNS.Y_TO_POS_X_ROLL,
  y: OBJECT_TURNS.IDENTITY,
  z: OBJECT_TURNS.Y_TO_POS_Z,
} as const;

/** One coordinate of a place that lies `along` the bar and `out` from its foot. */
function offset(
  from: IObjectPart.Measure,
  alongShare: number,
  along: IObjectPart.Measure,
  outShare: number,
  out: IObjectPart.Measure,
): IObjectPart.Measure {
  const share: number = alongShare === 0 ? outShare : alongShare;
  const way: IObjectPart.Measure = alongShare === 0 ? out : along;
  return share === 0 ? from : sum<string>(from, scaled<string>(share, way));
}
