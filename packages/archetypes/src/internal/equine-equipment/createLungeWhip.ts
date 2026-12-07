import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeLungeWhip } from "../../animals/AutoMovieArchetypeLungeWhip";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { EQUINE_LUNGE_WHIP_HANDLE } from "./EQUINE_LUNGE_WHIP_HANDLE";
import { EQUINE_LUNGE_WHIP_MASS } from "./EQUINE_LUNGE_WHIP_MASS";
import { EQUINE_LUNGE_WHIP_SHAFT } from "./EQUINE_LUNGE_WHIP_SHAFT";
import { EQUINE_LUNGE_WHIP_STOCK } from "./EQUINE_LUNGE_WHIP_STOCK";

/**
 * A lunge whip: a handle at the butt and a long stock up `+Y`, the shaft a
 * handler points at a lunged equid's quarters.
 *
 * The handle runs from the butt at the origin up `EQUINE_LUNGE_WHIP_HANDLE.length`; the stock
 * carries on to the shaft's length. `grip` is the handle's middle on its
 * surface, its line along the shaft, where the whip hand closes. The lash and
 * popper hang from a real whip's tip; they are not laid, so the whip shows its
 * shaft only.
 * @param params The model's id.
 * @returns The whip.
 */
export function createLungeWhip(
  params: AutoMovieArchetypeLungeWhip.IParams = {},
): AutoMovieArchetype<AutoMovieArchetypeLungeWhip.Affordance, never> {
  const draw: AutoMovieArchetypeDrawSession<never> =
    new AutoMovieArchetypeDrawSession<never>("lungeWhip", {}, undefined, {});
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeLungeWhip.Affordance,
    never
  > = new AutoMovieArchetypeBuilder({
    material: "wood",
    id: params.id,
    name: "lungeWhip",
    draw,
  });
  builder.rod(
    "handle",
    EQUINE_LUNGE_WHIP_HANDLE.radius,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, EQUINE_LUNGE_WHIP_HANDLE.length, 0),
    { color: "#202020" },
  );
  builder.rod(
    "stock",
    EQUINE_LUNGE_WHIP_STOCK,
    AutoMovieEngineVector3.create(0, EQUINE_LUNGE_WHIP_HANDLE.length, 0),
    AutoMovieEngineVector3.create(0, EQUINE_LUNGE_WHIP_SHAFT, 0),
    { color: "#2b2b2b" },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        EQUINE_LUNGE_WHIP_HANDLE.length / 2,
        EQUINE_LUNGE_WHIP_HANDLE.radius,
      ),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: 2 * EQUINE_LUNGE_WHIP_HANDLE.radius,
  });
  return builder.build(EQUINE_LUNGE_WHIP_MASS);
}
