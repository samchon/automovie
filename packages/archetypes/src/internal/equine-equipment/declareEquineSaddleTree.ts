import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import { DIFFERENCE } from "../model-laws/DIFFERENCE";
import { HALF } from "../model-laws/HALF";
import { PRODUCT } from "../model-laws/PRODUCT";
import { SUM } from "../model-laws/SUM";
import { TWICE } from "../model-laws/TWICE";
import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import { EQUINE_SADDLE_SEAT_WIDTH } from "./EQUINE_SADDLE_SEAT_WIDTH";
import { EQUINE_SADDLE_TREE_CHANNEL } from "./EQUINE_SADDLE_TREE_CHANNEL";
import { EQUINE_SADDLE_TREE_STOCK } from "./EQUINE_SADDLE_TREE_STOCK";
import { EQUINE_SADDLE_TREE_WIDTHS } from "./EQUINE_SADDLE_TREE_WIDTHS";
import { EQUINE_SADDLE_WEIGHT } from "./EQUINE_SADDLE_WEIGHT";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { placeEquineBack } from "./placeEquineBack";

/**
 * One coarse connected riding saddle.
 *
 * A flat deck bears the sit bones and meets a narrowing forward twist and
 * raised ends (EP2275382A2, description of the saddle tree). L'Arçonnerie
 * Française's jumping and dressage trees both publish 260 mm broad and 125 mm
 * twist widths; Stübben publishes a 50 mm jumping panel gap. Half of the shell's
 * thickness forms the deck and the other half clears the spine between the
 * panels, whose undersides lie flat against the barrel.
 *
 * Every height and length here is measured from the top of the back over the
 * saddle's middle (`placeEquineBack`), ahead along `z`.
 *
 * @param bar The stirrup bars ahead of the saddle's middle, metres.
 * @param trick Whether the pommel is as wide as a trick saddle's outer grips.
 */
export function declareEquineSaddleTree(
  { d }: IEquineTackProps,
  bar: number,
  trick: boolean,
): IEquineTackForm {
  const { deck, gripRadius, gripHalf, gripRise } = EQUINE_SADDLE_TREE_STOCK;
  const halve = (a: number): number =>
    AutoMovieCoreModelCompiler.derive(HALF, { a });
  const sum = (a: number, b: number): number =>
    AutoMovieCoreModelCompiler.derive(SUM, { a, b });
  const difference = (a: number, b: number): number =>
    AutoMovieCoreModelCompiler.derive(DIFFERENCE, { a, b });
  const twice = (a: number): number =>
    AutoMovieCoreModelCompiler.derive(TWICE, { a });
  const top: number = deck;
  const bottom: number = halve(deck);
  const crest: number = sum(top, gripRise);
  const thickness: number = difference(top, bottom);
  const rear: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -0.5, powers: { seat: 1 } }] },
    { seat: d.seatSize },
  );
  const front: number = halve(d.seatSize);
  const ramp: number = sum(gripRise, gripRadius);
  const broad: number = halve(EQUINE_SADDLE_TREE_WIDTHS.broad);
  const width: number = twice(broad);
  const waist: number = halve(EQUINE_SADDLE_TREE_WIDTHS.twist);
  const panBack: ISection = { z: sum(rear, ramp), half: broad, top };
  const panFront: ISection = { z: difference(bar, ramp), half: broad, top };
  const twist: ISection = { z: bar, half: waist, top };
  const pommel: ISection = { z: difference(front, ramp), half: waist, top };
  const leather = { color: "#4a3324" } as const;
  // The pan's length, which the shell's box and its seat both take.
  const pan: number = difference(panFront.z, panBack.z);

  const cornersOf = ({ z, half, top: y }: ISection): IAutoMovieModelPoint[] =>
    [-half, half].flatMap((x) => [
      placeEquineBack({ x, y: bottom, z }),
      placeEquineBack({ x, y, z }),
    ]);
  const join = (
    id: string,
    a: ISection,
    b: ISection,
  ): IAutoMovieModelElement => ({
    id,
    ...leather,
    share: 0,
    shape: { type: "convex", points: [...cornersOf(a), ...cornersOf(b)] },
  });

  // A panel's underside is the plane that touches the barrel straight under the
  // middle of the twist's panel.
  const inner: number = halve(EQUINE_SADDLE_TREE_CHANNEL);
  const middle: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 0.5, powers: { inner: 1 } },
        { factor: 0.5, powers: { waist: 1 } },
      ],
    },
    { inner, waist },
  );
  const panel = (
    id: string,
    a: ISection,
    b: ISection,
  ): IAutoMovieModelElement[] =>
    EQUINE_HARNESS_SIDES.map(([side, sign]) => ({
      id: `saddle-panel-${id}-${side}`,
      ...leather,
      share: 0,
      shape: {
        type: "convex",
        points: [a, b].flatMap(({ z, half }) => {
          const under = (x: number): IAutoMovieModelAnchor =>
            placeEquineBack({
              x: AutoMovieCoreModelCompiler.derive(PRODUCT, { a: sign, b: x }),
              y: bottom,
              z,
            });
          const toward = { x: 0, y: -1, z: 0 };
          const plane: IAutoMovieModelAnchor = {
            part: "trunk",
            cast: { from: under(middle), toward },
          };
          return [inner, half].flatMap((x): IAutoMovieModelPoint[] => [
            under(x),
            {
              part: null,
              cast: { from: under(x), toward, stop: { plane } },
            },
          ]);
        }),
      },
    }));

  const grips = [
    ["pommel", front],
    ["cantle", rear],
  ] as const;
  return {
    parts: [
      {
        id: "saddle",
        ...leather,
        mass: EQUINE_SADDLE_WEIGHT,
        shape: {
          type: "box",
          width,
          height: thickness,
          depth: pan,
        },
      },
      join("saddle-twist", panFront, twist),
      join("saddle-waist", twist, pommel),
      join("saddle-pommel", pommel, {
        z: front,
        half: trick ? halve(EQUINE_SADDLE_SEAT_WIDTH) : waist,
        top: crest,
      }),
      join(
        "saddle-cantle",
        { z: rear, half: gripHalf, top: crest },
        panBack,
      ),
      ...panel("pan", panBack, panFront),
      ...panel("waist", panFront, twist),
      ...declareBars(
        grips.map(([id, z]) => ({
          id,
          ...leather,
          share: 0,
          radius: gripRadius,
          from: placeEquineBack({ x: -gripHalf, y: crest, z }),
          to: placeEquineBack({ x: gripHalf, y: crest, z }),
        })),
      ),
    ],
    connections: [
      {
        parent: placeEquineBack({ y: top, z: panBack.z }),
        child: { part: "saddle", align: { y: "max", z: "min" } },
      },
    ],
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "saddle", align: { y: "max", z: "max" } },
        depth: pan,
        width,
        astride: true,
        mount: "left",
        footrests: { left: "leftStirrup", right: "rightStirrup" },
      },
      ...grips.map(
        ([id, z]) =>
          ({
            id,
            kind: "handle",
            symmetry: "none",
            at: placeEquineBack({ y: crest, z }),
            grip: "power",
            aperture: twice(gripRadius),
            length: twice(gripHalf),
          }) as const,
      ),
    ],
  };
}

/** One cross-section of the shell, metres. */
interface ISection {
  /** Ahead of the trunk's middle. */
  z: number;

  /** Half its width. */
  half: number;

  /** Height of its top. */
  top: number;
}
