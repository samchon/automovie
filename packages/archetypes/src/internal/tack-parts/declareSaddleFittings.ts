import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { barTowards } from "../animal-parts/barTowards";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { frontEdgeSeat } from "../part-templates/frontEdgeSeat";
import { jointedRods } from "../part-templates/jointedRods";
import { turnedFrame } from "../part-templates/turnedFrame";
import type { ITackBearer } from "./ITackBearer";
import { declareStirrupFitting } from "./declareStirrupFitting";
import { placeOnBack } from "./placeOnBack";

/**
 * A riding saddle with its two stirrups, and the passenger's pad and the trick rider's holds
 * where its author states them.
 *
 * Half of the shell's thickness is the deck, and the other half are two panels that clear the
 * spine between them.
 */
export function declareSaddleFittings(
  bearer: ITackBearer,
  saddle: AutoMovieArchetypeEquid.ISaddle,
): readonly IQuadrupedFitting[] {
  const { figure, fit } = bearer;
  const { deck, broad, twist, channel, gripRadius, gripHalf, gripRise, bar } = fit.tree;
  const { seatSize, saddleMass, stirrupDrop, pommelWidth = twist, pillion, trick } = saddle;
  const [front, crest] = [seatSize / 2, deck + gripRise];
  /** What a raised end takes of the saddle's length. */
  const ramp: number = gripRise + gripRadius;
  const [panFront, panBack] = [bar - ramp, ramp - front];
  const pan: number = panFront - panBack;
  const shell: number = deck / 2;
  const looks = { material: "leather", weight: { type: "drawing" } } as const;
  const block = (
    [width, height, depth]: readonly [number, number, number],
    x: number,
    y: number,
    z: number,
  ): IStandingBodies.IWeighed => ({
    shape: { type: "box", width, height, depth },
    at: placeOnBack(figure, x, y, z),
    ...looks,
  });
  /** A raised end, from the deck to its roll. */
  const end = (sign: 1 | -1, width: number): IStandingBodies.IWeighed => {
    const { lean, length } = barTowards(gripRise, sign * ramp);
    return {
      shape: { type: "box", width, height: length, depth: shell },
      at: placeOnBack(figure, 0, deck - shell / 2 + gripRise / 2, sign * (front - ramp / 2)),
      turn: turnedFrame("x", lean),
      ...looks,
    };
  };
  const roll = (name: string, z: number): Record<string, IStandingBodies.IWeighed> =>
    jointedRods(
      name,
      [placeOnBack(figure, -gripHalf, crest, z), placeOnBack(figure, gripHalf, crest, z)],
      gripRadius,
      "leather",
    );
  const held = (z: number): IStandingBodies.ISite => ({
    at: placeOnBack(figure, 0, crest, z),
    surface: { type: "span", length: 2 * gripHalf, radius: gripRadius },
  });
  const under: number = (broad - channel) / 2;
  return [
    {
      on: {
        trunk: {
          solids: {
            saddle: {
              ...block([broad, shell, pan], 0, 1.5 * shell, (panFront + panBack) / 2),
              weight: { type: "measured", kg: saddleMass },
            },
            saddleWaist: block(
              [twist, shell, front - ramp - panFront],
              0,
              1.5 * shell,
              (front - ramp + panFront) / 2,
            ),
            ...Object.fromEntries(
              ([["Left", 1], ["Right", -1]] as const).map(([name, sign]) => [
                `saddlePanel${name}`,
                block(
                  [under, shell, pan],
                  sign * (channel + under) / 2,
                  shell / 2,
                  (panFront + panBack) / 2,
                ),
              ]),
            ),
            saddlePommel: end(1, pommelWidth),
            saddleCantle: end(-1, 2 * gripHalf),
            ...roll("pommelRoll", front),
            ...roll("cantleRoll", -front),
          },
          sites: {
            seat: frontEdgeSeat(placeOnBack(figure, 0, deck, panFront), broad, pan),
            pommel: held(front),
            cantle: held(-front),
          },
        },
      },
    },
    ...(["left", "right"] as const).map((side) =>
      declareStirrupFitting(bearer, side, saddle, deck - stirrupDrop, bar),
    ),
    ...(pillion !== undefined ? [declarePillion(bearer, pillion, seatSize)] : []),
    ...(trick !== undefined ? [declareTrick(bearer, trick, front, pommelWidth)] : []),
  ];
}

/** A passenger's pad on the loins behind the saddle's cantle. */
function declarePillion(
  { figure, colors }: ITackBearer,
  { depth, width, thick, gap }: AutoMovieArchetypeEquid.IPillion,
  seatSize: number,
): IQuadrupedFitting {
  const front: number = -seatSize / 2 - gap;
  return {
    on: {
      trunk: {
        solids: {
          pillion: {
            shape: { type: "box", width, height: thick, depth },
            at: placeOnBack(figure, 0, thick / 2, front - depth / 2),
            material: "leather",
            color: colors.pillion,
            weight: { type: "drawing" },
          },
        },
        sites: {
          pillion: frontEdgeSeat(placeOnBack(figure, 0, thick, front), width, depth),
        },
      },
    },
  };
}

/**
 * A trick rider's tall horn over the pommel, a handhold on each side of it, a foot strap down
 * each flank and a strap across the seat for a standing rider's feet.
 */
function declareTrick(
  { figure, fit }: ITackBearer,
  { horn, strap, hippodrome }: AutoMovieArchetypeEquid.ITrick,
  front: number,
  width: number,
): IQuadrupedFitting {
  const { deck, gripRise, gripRadius } = fit.tree;
  const own = fit.trick;
  const crest: number = deck + gripRise;
  const beside = (sign: number, y: number): IStandingBodies.Point =>
    placeOnBack(figure, M.times(sign, M.plus(figure.barrel.across, own.clear)), y, front);
  return {
    on: {
      trunk: {
        solids: {
          ...jointedRods(
            "horn",
            [placeOnBack(figure, 0, crest, front), placeOnBack(figure, 0, crest + horn, front)],
            own.horn,
            "leather",
          ),
          ...jointedRods(
            "hippodrome",
            [-1, 1].map((end) =>
              placeOnBack(figure, (end * width) / 2, deck + hippodrome, 0),
            ),
            own.strap,
            "leather",
          ),
          ...Object.fromEntries(
            ([["left", 1], ["right", -1]] as const).flatMap(([side, sign]) =>
              Object.entries(
                jointedRods(
                  `${side}FootStrap`,
                  [beside(sign, deck - strap), beside(sign, deck / 2)],
                  own.strap,
                  "leather",
                ),
              ),
            ),
          ),
        },
        sites: {
          horn: {
            at: placeOnBack(figure, 0, crest + horn - own.hold / 2, front),
            turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
            surface: { type: "span", length: own.hold, radius: own.horn },
          },
          hippodrome: {
            at: placeOnBack(figure, 0, deck, 0),
            surface: { type: "span", length: width },
            width,
            height: hippodrome,
          },
          ...Object.fromEntries(
            ([["left", 1], ["right", -1]] as const).flatMap(([side, sign]): [string, IStandingBodies.ISite][] => [
              [
                `${side}Handhold`,
                {
                  at: placeOnBack(figure, (sign * width) / 2, deck, front),
                  surface: { type: "span", length: own.handhold, radius: gripRadius },
                },
              ],
              [
                `${side}Strap`,
                { at: beside(sign, deck - strap), surface: { type: "span", length: own.loop } },
              ],
            ]),
          ),
        },
      },
    },
  };
}
