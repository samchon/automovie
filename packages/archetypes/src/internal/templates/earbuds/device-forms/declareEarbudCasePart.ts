import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEarbuds } from "../../../../templates/props/AutoMovieArchetypeEarbuds";
import { AutoMovieArchetypeSketch } from "../../../../primitives/shapes/AutoMovieArchetypeSketch";
import { MEASURE } from "../authored-measures/MEASURE";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { cutOutline } from "./cutOutline";
import { cutShell } from "./cutShell";
import { sweptSkin } from "./sweptSkin";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Density of the case's lower half with the battery in its walls and floor, kg/m³. With it
 * the reference case has its reference mass.
 */
const CHARGED: number = 3140;

/** A hollow case with two open bud pockets and a hollow lid on a back hinge. */
export function declareEarbudCasePart(
  params: AutoMovieArchetypeEarbuds.ICasePartParams,
  reference: typeof AutoMovieArchetypeEarbuds.REFERENCE.chargingCase,
  build: AutoMovieArchetypeEarbuds.ICaseBuild,
): IAutoMoviePartAssembly {
  const { caseWidth, caseHeight, caseDepth, lidHeight, slotDiameter, lidAngle, mass } = reference;
  const { size, kg } = ownSizes(
    { caseWidth, caseHeight, caseDepth, lidHeight, slotDiameter, lidAngle, mass },
    params,
  );
  const half = [times(0.5, size.caseWidth), times(0.5, size.caseDepth)] as const;
  const wall: Measure = times(build.wall, size.lidHeight);
  const cut: Measure = times(build.corner, size.caseDepth);
  const inner: Measure = times(build.innerCorner, cut);
  const seam: Measure = less(size.caseHeight, size.lidHeight);
  const roof: Measure = less(size.caseHeight, wall);
  const hollow = [less(half[0], wall), less(half[1], wall)] as const;
  const outside = cutOutline([half[1], half[0]], cut);
  const inside = cutOutline([hollow[1], hollow[0]], inner);
  const shell = { half, wall, cut, inner };
  const base = { matter: "plastic", kgPerM3: CHARGED } as const;
  const lid = { matter: "plastic", on: "lid" } as const;
  /** A plate that closes the shell and draws in to the hollow's outline outward. */
  const plate = (
    y: Measure,
    sections: readonly [typeof outside, typeof outside],
    more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3" | "on">,
  ): IObjectPart.IPiece => ({
    ...boxPiece([size.caseWidth, wall, size.caseDepth], { ...more, at: [0, y, 0] }),
    drawing: sweptSkin("y", [
      { at: times(-0.5, wall), outline: sections[0] },
      { at: times(0.5, wall), outline: sections[1] },
    ]),
  });

  // The deck leaves both pockets open: five bars round their squares, and in the high form one
  // plate with two round holes, which covers them.
  const pocket = [times(build.pocket, size.slotDiameter), times(0.5, size.slotDiameter)] as const;
  const aside: Measure = times(0.25, size.caseWidth);
  const deckY: Measure = less(seam, times(0.5, wall));
  const bar = (
    x: readonly [Measure, Measure],
    z: readonly [Measure, Measure],
  ): IObjectPart.IPiece =>
    boxPiece([less(x[1], x[0]), wall, less(z[1], z[0])], {
      matter: "plastic",
      at: [times(0.5, plus(x[0], x[1])), deckY, times(0.5, plus(z[0], z[1]))],
    });
  const [low, high] = [times(-1, hollow[0]), hollow[0]];
  const across = [times(-1, pocket[1]), pocket[1]] as const;
  const front = bar([low, high], [pocket[1], hollow[1]]);
  const holes = ([1, -1] as const).map((sign) => ({
    type: "superellipse" as const,
    right: pocket[1],
    left: pocket[1],
    up: pocket[0],
    down: pocket[0],
    exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
    centre: { x: times(-1, front.at![2]), y: times(sign, aside) },
  }));
  const deck = {
    type: "polygon" as const,
    points: cutOutline([hollow[1], hollow[0]], inner, [times(-1, front.at![2]), 0]).map(
      ([x, y]) => ({ x, y }),
    ),
  };
  const mouth = (sign: 1 | -1): IObjectPart.ISite => ({
    at: [times(sign, aside), seam, 0],
    surface: { type: "rectangle", width: times(2, pocket[0]), depth: size.slotDiameter },
  });
  const seat = (sign: 1 | -1): IObjectPart.IPort => ({ at: [times(sign, aside), wall, 0] });
  return declareObjectPart({
    kg,
    pieces: {
      floor: plate(times(0.5, wall), [inside, outside], base),
      ...cutShell("base", { ...shell, from: wall, to: seam }, base),
      deckFront: {
        ...front,
        drawing: AutoMovieArchetypeSketch.sweep<string>({
          correspondence: "parameter",
          spine: {
            points: [
              { x: 0, y: times(-0.5, wall), z: 0 },
              { x: 0, y: times(0.5, wall), z: 0 },
            ],
            normal: { x: 0, y: 0, z: 1 },
          },
          stations: [{ at: 0, section: deck, holes }],
        }),
      },
      deckBack: bar([low, high], [times(-1, hollow[1]), times(-1, pocket[1])]),
      deckLeft: bar([plus(aside, pocket[0]), high], across),
      deckMiddle: bar([less(pocket[0], aside), less(aside, pocket[0])], across),
      deckRight: bar([low, less(times(-1, aside), pocket[0])], across),
      ...cutShell("lid", { ...shell, from: seam, to: roof }, lid),
      lidTop: plate(less(size.caseHeight, times(0.5, wall)), [outside, inside], lid),
    },
    moves: {
      // The lid stands where a staging poses it. No magnet pulls it shut.
      lid: {
        type: "hinge",
        range: [0, size.lidAngle],
        at: [0, seam, times(-1, half[1])],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
    },
    ports: { leftPocket: seat(1), rightPocket: seat(-1) },
    sites: {
      caseGrip: bodyGrip([0, times(0.5, seam), 0], "x-y", half[0], half[1], {
        matter: "plastic",
      }),
      lidPush: {
        at: [0, times(0.5, plus(seam, roof)), half[1]],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: {
          type: "rectangle",
          width: less(size.caseWidth, times(2, cut)),
          depth: less(roof, seam),
        },
        matter: "plastic",
        on: "lid",
      },
      leftMouth: mouth(1),
      rightMouth: mouth(-1),
    },
    rig: { symmetries: sidesAlike([["leftMouth", "rightMouth"]]) },
  });
}
