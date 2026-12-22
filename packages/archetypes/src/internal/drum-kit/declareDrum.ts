import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

const SHELL = "#8b1a1a";
const SKIN = "#ece8dc";
const HOOP = "#b9bcc2";

/**
 * A drum with a hollow shell, a skin over either end and a hoop round each:
 * the parts `<id>`, `<id>Head`, `<id>Resonant`, `<id>Hoop` and
 * `<id>ResonantHoop`. The hoops are 1.04 times as wide as the drum.
 *
 * @param id The drum's name; its shell's part id.
 * @param size Its diameter and its depth from skin to skin.
 * @param at Middle of its lower end, or of its rear end when laid.
 * @param laid Whether its axis lies along `+Z`, struck from the rear, instead
 *   of standing up, struck from above.
 * @returns Its parts and their places.
 */
export function declareDrum<D extends string>(
  id: string,
  size: Readonly<{ diameter: Bind<D>; depth: Bind<D> }>,
  at: Readonly<Record<"x" | "y" | "z", Bind<D>>>,
  laid: boolean,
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
  const hoop = (part: string) =>
    roundPart(part, scaled(0.52, size.diameter), share(0.08), HOOP, radius);
  return {
    parts: [
      roundPart(id, radius, share(0.94), SHELL, scaled(0.48, size.diameter)),
      roundPart(near, radius, share(0.03), SKIN),
      roundPart(far, radius, share(0.03), SKIN),
      hoop(nearHoop),
      hoop(farHoop),
    ],
    connections: [
      place(id, 0.03),
      place(near, 0),
      place(far, 0.97),
      place(nearHoop, -0.02),
      place(farHoop, 0.94),
    ],
  };
}
