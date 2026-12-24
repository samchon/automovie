import { AutoMovieArchetypeCoin } from "@automovie/archetypes";

import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { handCase } from "./handCase";
import { inHand } from "./inHand";
import { limbs } from "./limbs";

/**
 * A coin that seems to go over into the other hand, and one that is brought out of nowhere. It never
 * leaves the right hand.
 *
 * All places and seconds are chosen.
 */
export function sleightCases(): readonly IStagedCase[] {
  const over = { ...limbs.reach(0.05, -0.1, 0.55), fingers: { x: -0.8, y: 0.2, z: 0.6 } } as const;
  const shown = { fingers: FINGERS.pinched, at: { ...over, palm: AXES.back } } as const;
  const hidden = { fingers: FINGERS.pinched, at: { ...limbs.reach(0.45, -0.55, 0.25), fingers: { x: 0, y: -0.7, z: 0.7 }, palm: { x: -1, y: 0, z: 0 } } } as const;
  const closed = { fingers: FINGERS.fist, at: { ...limbs.reach(0.05, -0.02, 0.62), fingers: { x: -0.8, y: 0.2, z: 0.6 }, palm: AXES.back } } as const;
  const empty = (fingers: typeof FINGERS.fist | typeof FINGERS.five) => ({ fingers, at: { ...limbs.reach(0.4, 0.05, 0.65), fingers: { x: 0, y: 0.5, z: 0.9 }, palm: AXES.up } }) as const;
  return [
    // The left hand closes about the place of the coin, goes away with nothing and opens.
    coin("vanish", [
      { arrives: 0.5, lasts: 0.4, hands: { right: shown } }, { arrives: 0.4, lasts: 0.1, hands: { right: shown, left: closed } }, { arrives: 0.4, hands: { right: hidden, left: empty(FINGERS.fist) } },
      { arrives: 0.5, lasts: 0.8, hands: { right: hidden, left: empty(FINGERS.five) } },
    ], "gesture/stroke3"),
    // The left hand is empty. The right one goes behind it and comes out with the coin.
    coin("reveal", [
      { arrives: 0.5, lasts: 0.6, hands: { right: hidden, left: empty(FINGERS.five) } }, { arrives: 0.4, hands: { right: { fingers: FINGERS.pinched, at: { ...limbs.reach(-0.3, 0.05, 0.5), fingers: { x: -0.9, y: 0.2, z: 0.4 }, palm: AXES.back } }, left: empty(FINGERS.five) } },
      { arrives: 0.5, lasts: 0.8, hands: { right: shown, left: empty(FINGERS.five) } },
    ], "gesture/stroke2"),
  ];
}

/** The right hand holds the coin by its edge from the begin to the end. */
function coin(name: string, strokes: handCase.IShown["strokes"], when: string): IStagedCase {
  return handCase(`expressive-coin-${name}`, {
    strokes, back: 0.6, beside: () => [inHand.placed(placeModel({ declaration: AutoMovieArchetypeCoin.create({ location: here(), id: "coin", ...AutoMovieArchetypeCoin.REFERENCE }), at: { x: 0, y: 1, z: 0 } }))],
    also: [
      inHand.pinched("coin", { site: "edge", out: AXES.up, fingers: AXES.left }),
      seen.apart(onPart("coin"), "rightPalm", when, { most: limbs.arm(0.26) }), seen.apart(onPart("coin"), "leftPalm", when, { least: limbs.arm(0.26) }),
    ],
  });
}
