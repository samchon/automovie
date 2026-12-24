import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";

/**
 * A drum with a hollow shell, a skin over either end and a hoop round each:
 * the parts `<id>`, `<id>Head`, `<id>Resonant`, `<id>Hoop` and
 * `<id>ResonantHoop`.
 *
 * @param id The drum's name; its shell's part id.
 * @param size Its diameter and its depth from skin to skin.
 * @param at Middle of its lower end, or of its rear end when laid.
 * @param laid Whether its axis lies along `+Z`, struck from the rear, instead
 *   of standing up, struck from above.
 * @param form Its shell, skins and hoops.
 * @param paint The colours of its shell, its skins and its hoops.
 * @returns Its parts and their places.
 */
export function declareDrum<D extends string>(
  id: string,
  size: Readonly<{ diameter: Bind<D>; depth: Bind<D> }>,
  at: Readonly<Record<"x" | "y" | "z", Bind<D>>>,
  laid: boolean,
  { shell, skin = SKIN_SHARE, hoop }: AutoMovieArchetypeDrumKit.IDrum,
  paint: Pick<AutoMovieArchetypeDrumKit.IPaint, "chrome" | "shell" | "skin">,
): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, D>[];
} {
  const radius = scaled(0.5, size.diameter);
  const share = (value: number) => scaled(value, size.depth);
  const place = (part: string, along: number) => {
    const shift = share(along);
    return laid
      ? placeAt(part, { ...at, z: sum(at.z, shift) }, undefined, { x: 90 })
      : placeAt(part, { ...at, y: sum(at.y, shift) });
  };
  const near = laid ? `${id}Head` : `${id}Resonant`;
  const far = laid ? `${id}Resonant` : `${id}Head`;
  const nearHoop = laid ? `${id}Hoop` : `${id}ResonantHoop`;
  const farHoop = laid ? `${id}ResonantHoop` : `${id}Hoop`;
  const hooped = (part: string) =>
    roundPart(
      part,
      scaled(hoop.wide / 2, size.diameter),
      share(hoop.height),
      paint.chrome,
      radius,
    );
  return {
    parts: [
      roundPart(
        id,
        radius,
        share(1 - 2 * skin),
        paint.shell,
        scaled(0.5 - shell, size.diameter),
      ),
      roundPart(near, radius, share(skin), paint.skin),
      roundPart(far, radius, share(skin), paint.skin),
      hooped(nearHoop),
      hooped(farHoop),
    ],
    connections: [
      place(id, skin),
      place(near, 0),
      place(far, 1 - skin),
      place(nearHoop, -hoop.proud),
      place(farHoop, 1 + hoop.proud - hoop.height),
    ],
  };
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** Authored thickness of a skin whose author states none, of the drum's depth. */
const SKIN_SHARE = 0.03;
