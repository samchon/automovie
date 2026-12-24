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

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

const BRONZE = "#c8a24a";

/**
 * A cymbal with its bell, bored for the rod it hangs on: the parts `<id>` and
 * `<id>Bell`.
 *
 * @param id The cymbal's name; its bow's part id.
 * @param diameter Its diameter.
 * @param at Middle of the bow's face away from the bell.
 * @param bore Radius of the hole through both.
 * @param up Whether the bell stands above the bow rather than hangs below.
 * @param form Its bow and its bell.
 * @returns Its parts and their places.
 */
export function declareCymbal<D extends string>(
  id: string,
  diameter: Bind<D>,
  at: Readonly<Record<"x" | "y" | "z", Bind<D>>>,
  bore: Bind<D>,
  up: boolean,
  form: AutoMovieArchetypeDrumKit.ICymbal,
): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, D>[];
} {
  const turn = up ? undefined : ({ x: 180 } as const);
  const bellY = sum(at.y, scaled(up ? form.bow : -form.bow, diameter));
  return {
    parts: [
      roundPart(
        id,
        scaled(0.5, diameter),
        scaled(form.bow, diameter),
        BRONZE,
        bore,
      ),
      {
        id: `${id}Bell`,
        shape: {
          type: "tube",
          segments: 24,
          stations: form.bell.map((row) => ({
            y: scaled(row.up, diameter),
            outer: scaled(row.wide / 2, diameter),
            inner: bore,
          })),
        },
        color: BRONZE,
      },
    ],
    connections: [
      placeAt(id, at, undefined, turn),
      placeAt(`${id}Bell`, { ...at, y: bellY }, undefined, turn),
    ],
  };
}
