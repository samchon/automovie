import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeKeyBank } from "../../models/music/AutoMovieArchetypeKeyBank";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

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

/** A single cap design repeated at named places on the field. */
export function pressedKeyBank(
  field: Field,
  cap: Cap,
  shape: Shape,
  places: readonly IPlace[],
): IObjectPart.IComponent {
  const { width: bedWidth, depth: bedDepth, ...placed } = field;
  return {
    ...placed,
    part: AutoMovieArchetypeKeyBank.create({
      bedWidth,
      bedDepth,
      keyPart: capPart(shape),
      keys: places.map(({ name, x, z }) => ({ key: name, x, z })),
    }),
    controls: Object.fromEntries(places.map(({ control, name }) => [control, name])),
    sites: Object.fromEntries(places.map(({ site, name }) => [site, name])),
  };

  function capPart(key: Shape): IAutoMoviePartAssembly {
    const carried = {
      matter: "plastic",
      on: "press",
      at: [0, scaled<string>(0.5, cap.height), 0],
    } as const;
    return declareObjectPart({
      pieces: {
        cap:
          "diameter" in key
            ? rodPiece(scaled<string>(0.5, key.diameter), cap.height, carried)
            : boxPiece([key.width, cap.height, key.depth], {
                ...carried,
                ...(cap.edge === undefined ? {} : { bevel: cap.edge }),
              }),
      },
      moves: {
        press: { type: "slide", range: [0, cap.stroke], turn: OBJECT_TURNS.Y_TO_NEG_Y },
      },
      sites: {
        face: {
          at: [0, cap.height, 0],
          surface:
            "diameter" in key
              ? { type: "round", radius: scaled<string>(0.5, key.diameter) }
              : {
                  type: "rectangle",
                  width: key.face?.width ?? key.width,
                  depth: key.face?.depth ?? key.depth,
                },
          matter: "plastic",
          on: "press",
        },
      },
    });
  }
}
