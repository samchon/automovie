import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A hollow shell, a skin over either end and a hoop round each: the pieces `<name>`,
 * `<name>Head`, `<name>Resonant`, `<name>Hoop` and `<name>ResonantHoop`.
 *
 * @param name The name of the drum.
 * @param size Its diameter and its depth from skin to skin.
 * @param at The middle of its lower end, or of its rear end when laid.
 * @param laid Whether its axis lies along `+Z`, struck from the rear, instead of standing up,
 *   struck from above.
 * @param form The thickness of its shell and skins, and its hoops.
 * @param densities What its shell, its skins and its hoops weigh as they are declared, kg/m³.
 */
export function drumPieces(
  name: string,
  size: { readonly diameter: Measure; readonly depth: Measure },
  at: IObjectPart.Point,
  laid: boolean,
  { shell, skin, hoop }: AutoMovieArchetypeDrumKit.IDrum,
  densities: Readonly<Record<"shell" | "skin" | "hoop", number>>,
): Record<string, IObjectPart.IPiece> {
  const { diameter, depth } = size;
  const radius: Measure = times(0.5, diameter);
  /** A round piece between two shares of the depth. */
  const layer = (
    outer: Measure,
    from: Measure,
    to: Measure,
    more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3"> & { readonly bore?: Measure },
  ): IObjectPart.IPiece => {
    const along: Measure = times(times(0.5, plus(from, to)), depth);
    return rodPiece(outer, times(less(to, from), depth), {
      ...more,
      at: laid ? [at[0], at[1], plus(at[2], along)] : [at[0], plus(at[1], along), at[2]],
      turn: laid ? OBJECT_TURNS.Y_TO_POS_Z : OBJECT_TURNS.IDENTITY,
    });
  };
  const film = { matter: "plastic", kgPerM3: densities.skin } as const;
  const hooped = (from: Measure): IObjectPart.IPiece =>
    layer(times(hoop.wide, radius), from, plus(from, hoop.height), {
      matter: "steel",
      kgPerM3: densities.hoop,
      bore: radius,
    });
  const [low, high] = [
    { skin: layer(radius, 0, skin, film), hoop: hooped(times(-1, hoop.proud)) },
    { skin: layer(radius, less(1, skin), 1, film), hoop: hooped(less(plus(1, hoop.proud), hoop.height)) },
  ];
  const [struck, other] = laid ? [low, high] : [high, low];
  return {
    [name]: layer(radius, skin, less(1, skin), {
      matter: "wood",
      kgPerM3: densities.shell,
      bore: times(less(0.5, shell), diameter),
    }),
    [`${name}Head`]: struck!.skin,
    [`${name}Resonant`]: other!.skin,
    [`${name}Hoop`]: struck!.hoop,
    [`${name}ResonantHoop`]: other!.hoop,
  };
}
