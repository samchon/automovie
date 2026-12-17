import type { AutoMovieArchetypeShirt as Shirt } from "../../garment/AutoMovieArchetypeShirt";

type Faces = Readonly<Record<"front" | "back", number>>;

/** The finished widths of one side of a shirt, each from its centre line. */
interface IShirtWidths {
  chest: Faces;

  hem: Faces;

  /**
   * The narrowest level between the chest and the hem, with its height and how
   * far it runs out from the chest.
   */
  waist?: Faces & { height: number; out: number };
}

/**
 * State one side's widths, where every level moves both faces by half the
 * difference of their runs from the chest, so that the side seams are equal.
 *
 * The hem is never narrower than the waist, as `designs/simon/src/front.mjs`
 * 64-69 of freesewing/freesewing `8a8de5a271` (MIT, Joost De Cock) keeps it.
 */
export function shirtWidths(
  params: Shirt.IParams,
  side: "left" | "right",
): IShirtWidths {
  const front = side === "left" ? "frontLeft" : "frontRight";
  const back = side === "left" ? "backLeft" : "backRight";
  const underarm: number = params.torso - params.depth;
  const faces = (arcs: Shirt.IQuarters, ease: Shirt.IQuarters): Faces => ({
    front: arcs[front] + ease[front],
    back: arcs[back] + ease[back],
  });
  const chest: Faces = faces(params.chest, params.chestEase);
  // What both faces have over the chest together, halved.
  const run = (level: Faces): number =>
    (level.front - chest.front + level.back - chest.back) / 2;
  const at = (out: number): Faces => ({
    front: chest.front + out,
    back: chest.back + out,
  });
  const hem: number = run(faces(params.hip, params.hipEase));
  const [waist] = params.levels
    .map(({ drop, arcs, ease }) => ({
      height: underarm - drop,
      out: run(faces(arcs, ease)),
    }))
    .sort((a, b) => a.out - b.out);
  return waist === undefined
    ? { chest, hem: at(hem) }
    : {
        chest,
        hem: at(Math.max(hem, waist.out)),
        waist: { ...at(waist.out), ...waist },
      };
}
