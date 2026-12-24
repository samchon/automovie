import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { thirdBetween } from "./thirdBetween";

/**
 * The points of a dart set into a curved waist: `dartMouthIn` and `dartMouthOut` on the
 * curve, `dartTip`, and the handles `dartMouthInCp` and `dartMouthOutCp` of the two curves
 * into which the dart splits the waist.
 *
 * The tip lies the dart's depth in, square to the mouth's chord from its middle, as Core folds
 * the dart, and Core makes the legs equal there. Each handle leaves its mouth point square to
 * the leg toward the tip and is a third of its own curve's length, so that no curve folds
 * wherever the dart stands. The chord stands for that length.
 *
 * @param props.name The full name of each point in the piece.
 * @param props.turn The side of the chart on which the piece lies, `1` where the waist runs
 *   toward positive `X` from the centre.
 * @param props.curve The waist without the dart, from the centre to the side.
 * @param props.mouth The way along that curve to each end of the mouth.
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/charlie/src/back.mjs`
 *   106-126, "Shape waist": the handles square to the dart's legs.
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/bibi/src/front.mjs`,
 *   `constructDart`: the handles' length and the mouth's place.
 * @reference maria-korosteleva/GarmentCode `d449629979` (MIT), `pygarment/garmentcode/edge_factory.py`,
 *   `dart_shape`: the tip square to the mouth's chord from its middle.
 */
export function waistDart(props: {
  readonly name: (id: string) => string;
  readonly turn: 1 | -1;
  /** Absent: the dart is always there. */
  readonly when?: IAutoMovieGarmentDeclaration.IPresence;
  readonly curve: IAutoMovieGarmentDeclaration.ICurve;
  readonly mouth: { readonly inner: Coordinate; readonly outer: Coordinate };
  readonly depth: Coordinate;
}): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const { name, turn, curve, mouth, depth } = props;
  const when = props.when === undefined ? {} : { when: props.when };
  const square: number = -90 * turn;
  const inner: string = name("dartMouthIn");
  const outer: string = name("dartMouthOut");
  const middle: string = name("dartMid");
  const tip: string = name("dartTip");
  const handle = (
    id: string,
    far: IAutoMovieGarmentDeclaration.Point,
    degrees: number,
  ): readonly IAutoMovieGarmentDeclaration.Construction[] => [
    {
      type: "toward",
      id: name(`${id}Aim`),
      ...when,
      from: name(id),
      to: tip,
      length: thirdBetween(far, name(id)),
    },
    {
      type: "rotate",
      id: name(`${id}Cp`),
      ...when,
      point: name(`${id}Aim`),
      about: name(id),
      degrees,
    },
  ];
  return [
    { type: "along", id: inner, ...when, curve, length: mouth.inner },
    { type: "along", id: outer, ...when, curve, length: mouth.outer },
    { type: "toward", id: middle, ...when, from: inner, to: outer, fraction: 1 / 2 },
    { type: "toward", id: name("dartDownAim"), ...when, from: middle, to: outer, length: depth },
    { type: "rotate", id: tip, ...when, point: name("dartDownAim"), about: middle, degrees: square },
    ...handle("dartMouthIn", curve.from, square),
    ...handle("dartMouthOut", curve.to, -square),
  ];
}

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;
