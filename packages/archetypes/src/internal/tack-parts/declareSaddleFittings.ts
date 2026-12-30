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

type Measure = IStandingBodies.Measure;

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
  const [front, crest] = [M.times(0.5, seatSize), M.plus(deck, gripRise)] as const;
  /** What a raised end takes of the saddle's length. */
  const ramp: Measure = M.plus(gripRise, gripRadius);
  const [panFront, panBack] = [M.less(bar, ramp), M.less(ramp, front)] as const;
  const pan: Measure = M.less(panFront, panBack);
  const middle: Measure = M.times(0.5, M.plus(panFront, panBack));
  const shell: Measure = M.times(0.5, deck);
  const looks = { material: "leather", weight: { type: "drawing" } } as const;
  const block = (
    [width, height, depth]: readonly [Measure, Measure, Measure],
    x: Measure,
    y: Measure,
    z: Measure,
  ): IStandingBodies.IWeighed => ({
    shape: { type: "box", width, height, depth },
    at: placeOnBack(figure, x, y, z),
    ...looks,
  });
  /** A raised end, from the deck to its roll. */
  const end = (sign: 1 | -1, width: Measure): IStandingBodies.IWeighed => {
    const { lean, length } = barTowards(
      figure.directions, sign === 1 ? "pommel" : "cantle", gripRise, M.times(sign, ramp), "m",
    );
    return {
      shape: { type: "box", width, height: length, depth: shell },
      at: placeOnBack(figure, 0, M.plus(deck, M.times(0.5, M.less(gripRise, shell))),
        M.times(sign, M.less(front, M.times(0.5, ramp)))),
      turn: turnedFrame("x", lean),
      ...looks,
    };
  };
  const roll = (name: string, z: Measure): Record<string, IStandingBodies.IWeighed> =>
    jointedRods(
      name,
      [placeOnBack(figure, M.times(-1, gripHalf), crest, z), placeOnBack(figure, gripHalf, crest, z)],
      gripRadius,
      "leather",
    );
  const held = (z: Measure): IStandingBodies.ISite => ({
    at: placeOnBack(figure, 0, crest, z),
    holds: { turnX: { type: "open" } },
    surface: { type: "span", length: M.times(2, gripHalf), radius: gripRadius },
  });
  const under: Measure = M.times(0.5, M.less(broad, channel));
  return [
    {
      on: {
        trunk: {
          solids: {
            saddle: {
              ...block([broad, shell, pan], 0, M.times(1.5, shell), middle),
              weight: { type: "measured", kg: saddleMass },
            },
            saddleWaist: block(
              [twist, shell, M.less(M.less(front, ramp), panFront)],
              0,
              M.times(1.5, shell),
              M.times(0.5, M.plus(M.less(front, ramp), panFront)),
            ),
            ...Object.fromEntries(
              ([["Left", 1], ["Right", -1]] as const).map(([name, sign]) => [
                `saddlePanel${name}`,
                block(
                  [under, shell, pan],
                  M.times(sign, M.times(0.5, M.plus(channel, under))),
                  M.times(0.5, shell),
                  middle,
                ),
              ]),
            ),
            saddlePommel: end(1, pommelWidth),
            saddleCantle: end(-1, M.times(2, gripHalf)),
            ...roll("pommelRoll", front),
            ...roll("cantleRoll", M.times(-1, front)),
          },
          sites: {
            seat: frontEdgeSeat(placeOnBack(figure, 0, deck, panFront), broad, pan),
            pommel: held(front),
            cantle: held(M.times(-1, front)),
          },
        },
      },
    },
    ...(["left", "right"] as const).map((side) =>
      declareStirrupFitting(bearer, side, saddle, M.less(deck, stirrupDrop), bar),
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
  const front: Measure = M.less(M.times(-0.5, seatSize), gap);
  return {
    on: {
      trunk: {
        solids: {
          pillion: {
            shape: { type: "box", width, height: thick, depth },
            at: placeOnBack(figure, 0, M.times(0.5, thick), M.less(front, M.times(0.5, depth))),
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
  front: Measure,
  width: number,
): IQuadrupedFitting {
  const { deck, gripRise, gripRadius } = fit.tree;
  const own = fit.trick;
  const crest: Measure = M.plus(deck, gripRise);
  const beside = (sign: number, y: Measure): IStandingBodies.Point =>
    placeOnBack(figure, M.times(sign, M.plus(figure.barrel.across, own.clear)), y, front);
  return {
    on: {
      trunk: {
        solids: {
          ...jointedRods(
            "horn",
            [placeOnBack(figure, 0, crest, front), placeOnBack(figure, 0, M.plus(crest, horn), front)],
            own.horn,
            "leather",
          ),
          ...jointedRods(
            "hippodrome",
            [-1, 1].map((end) =>
              placeOnBack(figure, M.times(end, M.times(0.5, width)), M.plus(deck, hippodrome), 0),
            ),
            own.strap,
            "leather",
          ),
          ...Object.fromEntries(
            ([["left", 1], ["right", -1]] as const).flatMap(([side, sign]) =>
              Object.entries(
                jointedRods(
                  `${side}FootStrap`,
                  [beside(sign, M.less(deck, strap)), beside(sign, M.times(0.5, deck))],
                  own.strap,
                  "leather",
                ),
              ),
            ),
          ),
        },
        sites: {
          horn: {
            at: placeOnBack(figure, 0, M.less(M.plus(crest, horn), M.times(0.5, own.hold)), front),
            turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
            holds: { turnX: { type: "open" } },
            surface: { type: "span", length: own.hold, radius: own.horn },
          },
          hippodrome: {
            at: placeOnBack(figure, 0, deck, 0),
            holds: {},
            surface: { type: "span", length: width },
            width,
            height: hippodrome,
          },
          ...Object.fromEntries(
            ([["left", 1], ["right", -1]] as const).flatMap(([side, sign]): [string, IStandingBodies.ISite][] => [
              [
                `${side}Handhold`,
                {
                  at: placeOnBack(figure, M.times(sign, M.times(0.5, width)), deck, front),
                  holds: { turnX: { type: "open" } },
                  surface: { type: "span", length: own.handhold, radius: gripRadius },
                },
              ],
              [
                `${side}Strap`,
                { at: beside(sign, M.less(deck, strap)), holds: {}, surface: { type: "span", length: own.loop } },
              ],
            ]),
          ),
        },
      },
    },
  };
}
