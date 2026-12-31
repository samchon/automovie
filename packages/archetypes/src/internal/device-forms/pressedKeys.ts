import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IObjectPart } from "../object-parts/IObjectPart";
import { pressedKeyBank } from "./pressedKeyBank";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

type Field = IObjectPart.IPlaced & { readonly width: Measure; readonly depth: Measure };
type Cap = { readonly height: Measure; readonly stroke: Measure; readonly edge?: Measure };
type Shape =
  | {
      readonly width: Measure;
      readonly depth: Measure;
      readonly face?: { readonly width: Measure; readonly depth: Measure };
    }
  | { readonly diameter: Measure };
interface IPlace {
  readonly name: string;
  readonly control: string;
  readonly site: string;
  readonly x: Measure;
  readonly z: Measure;
}

/**
 * The caps of a field of keys as banks, one for each size of cap. Every cap goes down by
 * itself.
 *
 * @param field Where the field lies. Its `+Y` points out of the keys, and the caps stand on it.
 * @param cap The height and the stroke that all caps share, and the edge that high detail works.
 * @param keys The caps, each with its place on the field, its size and the public names of its
 *   control and its site. A cap with a `diameter` is round.
 */
export function pressedKeys(
  field: Field,
  cap: Cap,
  keys: readonly (IPlace & Shape)[],
): Record<string, IObjectPart.IComponent> {
  const banks: Map<string, (typeof keys)[number][]> = new Map();
  for (const key of keys) {
    const size: string = JSON.stringify(
      "diameter" in key ? [key.diameter] : [key.width, key.depth, key.face],
    );
    const bank = banks.get(size);
    if (bank === undefined) banks.set(size, [key]);
    else bank.push(key);
  }
  return Object.fromEntries(
    [...banks.values()].map((bank) => [
      `${bank[0]!.name}Bank`,
      pressedKeyBank(field, cap, bank[0]!, bank),
    ]),
  );
}
