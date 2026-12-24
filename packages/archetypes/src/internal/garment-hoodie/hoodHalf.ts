import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHoodie as Hoodie } from "../../models/garment/AutoMovieArchetypeHoodie";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";

/**
 * One half of a hood, with the bottom of its front edge at the chart's origin:
 * runs `bottom` along the neck, `back`, `crown`, the free rim `face` and the
 * `closure` below it.
 *
 * It reads the figure `head` and the unknown `<side>.hoodBase`, the length of
 * the neck it is sewn to.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/huey/src/hood.mjs`:
 *   the outline.
 */
export function hoodHalf(props: {
  /** The shares by which it is drawn. */
  hood: Hoodie.IHood;
  side: "left" | "right";
  /** Around the head, or behind the back to hang from the neck. */
  up: boolean;
  /** Both closures are sewn together. */
  closed: boolean;
  /**
   * Width of a drawstring, sewn to the run `eyelet` that the rim then has below
   * `face`. The rim is level there.
   */
  string?: number;
  allowance: number;
  segments: number;
}): IAutoMovieGarmentDeclaration.IPiece {
  const { hood, side, up, closed, string, allowance, segments } = props;
  const out: number = side === "left" ? 1 : -1;
  const base: string = `${side}.hoodBase`;
  const origin: IAutoMovieGarmentDeclaration.Point = { x: 0, y: 0 };
  return {
    id: `${side}.hood`,
    grain: { x: 0, y: 1 },
    mirror: side === "right",
    placement: up
      ? {
          // A quarter of its girth is more than half the width of any head.
          translation: {
            x: head(out / 4),
            y: GARMENT_STAND.hood,
            z: { at: 0, plus: { [base]: 1 / 2 } },
          },
          turn: { y: out * 90 },
          around: "head",
        }
      : {
          // Turned over behind, it hangs down the back with its outer side to the wearer.
          pivot: "nape",
          translation: { x: out * GARMENT_STAND.middle, y: 0, z: GARMENT_STAND.bodice.back - GARMENT_STAND.hood },
          turn: { z: 180 },
          around: "trunk",
          layer: 1,
        },
    points: [
      {
        type: "shift",
        id: "nape",
        from: origin,
        degrees: hood.angle,
        length: { at: 0, plus: { [base]: 1 } },
      },
      {
        type: "point",
        id: "corner",
        x: { at: 0, plus: { [base]: 1 } },
        y: head(hood.height),
      },
      {
        type: "shift",
        id: "chin",
        from: origin,
        degrees: 90 + hood.angle,
        length: head(hood.closure),
      },
      ...(string === undefined
        ? []
        : ([
            { type: "shift", id: "eyelet", from: "chin", degrees: 0, length: string },
            // Halfway to the handle of the brow. A handle on the eyelet itself would bend
            // the rim's end without limit, and no allowance follows such a bend.
            {
              type: "point",
              id: "eyeletHandle",
              x: {
                at: string / 2,
                plus: { head: hood.cutback / 2 },
                of: [{ measure: "x", from: origin, to: "chin", times: 1 / 2 }],
              },
              y: { at: 0, of: [{ measure: "y", from: origin, to: "chin", times: 1 }] },
            },
          ] as const)),
      {
        type: "point",
        id: "brow",
        x: head(hood.cutback),
        y: head(hood.height),
      },
      {
        type: "point",
        id: "browHandle",
        x: head(hood.cutback),
        y: {
          at: 0,
          of: [{ measure: "y", from: origin, to: "chin", times: 1 }],
        },
      },
      {
        type: "point",
        id: "pitch",
        x: {
          at: 0,
          plus: { head: hood.depth },
          of: [{ measure: "x", from: origin, to: "nape", times: 1 }],
        },
        y: head(hood.pitch * hood.height),
      },
      {
        type: "shift",
        id: "pitchBefore",
        from: "pitch",
        degrees: -90,
        length: head(hood.handle),
      },
      {
        type: "shift",
        id: "pitchAfter",
        from: "pitch",
        degrees: 90,
        length: head(hood.handle),
      },
    ],
    runs: [
      { id: "bottom", from: origin, allowance },
      {
        id: "back",
        from: "nape",
        bend: ["nape", "pitchBefore"],
        segments,
        allowance,
      },
      {
        id: "crown",
        from: "pitch",
        bend: ["pitchAfter", "corner"],
        segments,
        allowance,
      },
      {
        id: "face",
        from: "brow",
        bend: ["browHandle", string === undefined ? "chin" : "eyeletHandle"],
        segments,
        allowance,
        opening: "hood",
      },
      ...(string === undefined ? [] : [{ id: "eyelet", from: "eyelet", allowance }]),
      {
        id: "closure",
        from: "chin",
        allowance,
        ...(closed ? {} : { opening: `${side}.placket` }),
      },
    ],
  };
}

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;

/** A share of the figure `head`, the girth of the wearer's head. */
function head(share: number): Coordinate {
  return { at: 0, plus: { head: share } };
}
