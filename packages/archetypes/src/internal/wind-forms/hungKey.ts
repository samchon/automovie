import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { rodPiece } from "../object-parts/rodPiece";
import type { IWindBuild } from "../wind-instrument/IWindBuild";
import type { IRodFrame } from "./IRodFrame";
import type { keyOpening } from "./keyOpening";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * One key of a flute or a saxophone: a round pad on a sleeve that turns on its rod, open at rest,
 * and the tone hole that it closes when a finger presses it.
 *
 * J.L. Smith's sheets of the flute gauge 227049 and the alto saxophone gauge 257020 read a key's
 * height between the pad and the tone hole at the most open part of the key, which is the edge
 * across from its rod. `travel` is that height. The hinge counts from that open rest to the pad
 * that lies on its hole.
 */
export function hungKey(key: IHungKey): {
  readonly pieces: Record<string, IObjectPart.IPiece>;
  readonly moves: Record<string, IObjectPart.IMove>;
  readonly sites: Record<string, IObjectPart.ISite>;

  /** The middle of the open pad's outer face. */
  readonly open: IObjectPart.Point;
} {
  const { id, build, rod, at, diameter, thickness, swing, drop, hole, matter } = key;
  const hinge = `${id}Hinge`;
  const share = (value: Measure): Measure => times(value, diameter);
  /** A place this far out of the rod's axis and across from it, in the middle of the sleeve. */
  const place = (out: Measure, across: Measure): IObjectPart.Point => {
    const on = (axis: 0 | 1 | 2): Measure =>
      plus(at[axis], times(out, rod.out[axis]), times(across, rod.across[axis]));
    return [on(0), on(1), on(2)];
  };
  const middle: Measure = share(build.reach);
  /** Where a place of the closed key stands at rest, which is open. */
  const opened = (out: Measure, across: Measure): IObjectPart.Point =>
    place(
      plus(times(out, swing.cosine), times(across, swing.sine)),
      less(times(across, swing.cosine), times(out, swing.sine)),
    );
  // At rest the pad normal turns from the outward axis toward the rod.
  const normal = (axis: 0 | 1 | 2): Measure =>
    less(times(swing.cosine, rod.out[axis]), times(swing.sine, rod.across[axis]));
  const along = (axis: 0 | 1 | 2): Measure =>
    key.contact === "againstRod" ? times(-1, rod.along[axis]) :
      times(-1, plus(times(swing.sine, rod.out[axis]), times(swing.cosine, rod.across[axis])));
  const out: IObjectPart.Point = [normal(0), normal(1), normal(2)];
  const face: IObjectPart.Point = opened(less(thickness, drop), middle);
  const contact: Measure = share(build.contact);
  return {
    pieces: {
      [id]: rodPiece(share(0.5), thickness, {
        ...matter,
        at: opened(less(times(0.5, thickness), drop), middle),
        facing: { out, along: rod.along },
        on: hinge,
      }),
      [`${id}Sleeve`]: rodPiece(share(times(0.5, build.sleeve.width)), share(build.sleeve.length), {
        ...matter,
        bore: share(times(0.5, build.rod)),
        at,
        facing: { out: rod.along, along: rod.out },
        on: hinge,
      }),
      ...(hole === undefined
        ? {}
        : {
            [`${id}Hole`]: rodPiece(share(times(0.5, build.hole.width)), hole, {
              ...matter,
              bore: share(times(0.5, build.hole.bore)),
              at: place(times(-1, plus(drop, times(0.5, hole))), middle),
              facing: { out: rod.out, along: rod.across },
            }),
          }),
    },
    moves: {
      [hinge]: {
        type: "hinge",
        range: [0, swing.angle],
        at,
        facing: {
          out: [times(-1, rod.along[0]), times(-1, rod.along[1]), times(-1, rod.along[2])],
          along: rod.out,
        },
      },
    },
    sites: {
      [id]: {
        at: face,
        facing: { out, along: [along(0), along(1), along(2)] },
        surface: { type: "rectangle", width: contact, depth: contact },
        matter: matter.matter,
        on: hinge,
      },
    },
    open: face,
  };
}

interface IHungKey {
  readonly id: string;
  readonly build: IWindBuild.IKey;

  /** The way of the rod and its sides. */
  readonly rod: IRodFrame;

  /** The middle of the sleeve on the rod's axis. */
  readonly at: IObjectPart.Point;

  /** Of the pad, metres. */
  readonly diameter: Measure;
  readonly thickness: Measure;

  /** How far the key turns to close the given opening. */
  readonly swing: ReturnType<typeof keyOpening>;

  /** How far the closed pad's face lies inward of the rod's axis, metres. */
  readonly drop: Measure;

  /** How deep the tone hole stands. Absent for a key whose pad lies elsewhere. */
  readonly hole?: Measure;
  readonly matter: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">;

  /** Where the `+X` of the finger's contact goes: against the rod's way, or from the pad to it. */
  readonly contact: "againstRod" | "toRod";
}
