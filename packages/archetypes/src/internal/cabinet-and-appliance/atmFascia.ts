import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeAtm } from "../../architecture/AutoMovieArchetypeAtm";
import type { AutoMovieArchetypeMachine } from "../../architecture/AutoMovieArchetypeMachine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { ATM_ESTIMATES } from "./ATM_ESTIMATES";
import { ATM_ITEMS } from "./ATM_ITEMS";
import { ATM_SCREEN } from "./ATM_SCREEN";
import { ATM_SHELF } from "./ATM_SHELF";
import type { AtmItem } from "./AtmItem";
import type { IAtmItem } from "./IAtmItem";

/**
 * Build an ATM's shelf and its fascia items' contacts: the shelf across the
 * fascia's foot, and each item at its read height and depth, across the fascia
 * from the No. 5 key by the remaining leg of its elevation distance after its
 * height above the key, to the side its clock position names, the key on the
 * centre line. `key5` is the No. 5 key, a button pressed along `-Z`;
 * `cardReader`, `cash` and `receipt` are the slots, sockets whose `+Y` points
 * out of the fascia; `screen` the touchscreen, a surface on the cabinet's front
 * face sized from its diagonal and ATM_ESTIMATES' aspect.
 *
 * @param builder The builder to fill.
 * @param width The fascia's width, metres.
 * @param depth The cabinet's depth, metres.
 */
export function atmFascia(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeAtm.Affordance,
    AutoMovieArchetypeMachine.Dimension
  >,
  width: number,
  depth: number,
): void {
  const front: number = depth / 2 + ATM_SHELF.out;
  builder.box(
    "shelf",
    AutoMovieEngineVector3.create(width, ATM_ESTIMATES.shelf, ATM_SHELF.out),
    AutoMovieEngineVector3.create(
      0,
      ATM_SHELF.height - ATM_ESTIMATES.shelf / 2,
      depth / 2 + ATM_SHELF.out / 2,
    ),
    { color: "#55595f" },
  );
  const itemIds: readonly AtmItem[] = ["key5", "cardReader", "cash", "receipt"];
  for (const id of itemIds) {
    const item: Readonly<IAtmItem> = ATM_ITEMS[id];
    // The elevation's straight distance is the hypotenuse over the read height difference; the clock position names only the side, 1 to 5 o'clock right (+X) as the fascia is faced and 7 to 11 left.
    const rise: number = item.height - ATM_ITEMS.key5.height;
    const side: number =
      item.clock >= 1 && item.clock <= 5
        ? 1
        : item.clock >= 7 && item.clock <= 11
          ? -1
          : 0;
    const at: ReturnType<typeof AutoMovieEngineVector3.create> =
      AutoMovieEngineVector3.create(
        side *
          Math.sqrt(Math.max(0, item.distance ** 2 - rise ** 2)) *
          AutoMovieArchetypeUnits.MILLIMETRE,
        item.height * AutoMovieArchetypeUnits.MILLIMETRE,
        front - item.depth * AutoMovieArchetypeUnits.MILLIMETRE,
      );
    builder.affordance(
      id === "key5"
        ? {
            id,
            kind: "button",
            frame: AutoMovieArchetypeFrame.facing(
              at,
              AutoMovieEngineVector3.create(0, 0, 1),
              AutoMovieEngineVector3.create(1, 0, 0),
            ),
            extent: null,
          }
        : {
            id,
            kind: "socket",
            frame: AutoMovieArchetypeFrame.facing(
              at,
              AutoMovieEngineVector3.create(0, 0, 1),
              AutoMovieEngineVector3.create(1, 0, 0),
            ),
            extent: null,
          },
    );
  }
  // The diagonal splits by the aspect: width = d·a/√(1+a²), height = d/√(1+a²).
  const diagonal: number = Math.hypot(ATM_ESTIMATES.aspect, 1);
  builder.affordance({
    id: "screen",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        ATM_SCREEN.height * AutoMovieArchetypeUnits.MILLIMETRE,
        depth / 2,
      ),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width:
      ((ATM_SCREEN.size * ATM_ESTIMATES.aspect) / diagonal) *
      AutoMovieArchetypeUnits.MILLIMETRE,
    depth: (ATM_SCREEN.size / diagonal) * AutoMovieArchetypeUnits.MILLIMETRE,
  });
}
