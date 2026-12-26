import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { declareBars } from "../vehicle-structures/declareBars";
import { HARNESS_SIDES } from "./HARNESS_SIDES";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { placeTackBack } from "./placeTackBack";
import { sitting } from "../contact-surfaces/sitting";

/**
 * One coarse connected riding saddle.
 *
 * A flat deck bears the sit bones and meets a narrowing forward twist and
 * raised ends (EP2275382A2, description of the saddle tree). Half of the shell's
 * thickness forms the deck and the other half clears the spine between the
 * panels, whose undersides lie flat against the barrel.
 *
 * Every height and length here is measured from the top of the back over the
 * saddle's middle (`placeTackBack`), ahead along `z`.
 *
 * @param pommelWidth The width of the pommel's raised end, metres.
 */
export function declareSaddleTree(
  d: ITackWearer,
  { seatSize, saddleMass }: AutoMovieArchetypeEquid.ISaddle,
  pommelWidth: number,
): ITackForm {
  const { deck, gripRadius, gripHalf, gripRise, twist: narrow, channel, bar } = d.fit.tree;
  const top: number = deck;
  const bottom: number = deck / 2;
  const crest: number = top + gripRise;
  const thickness: number = top - bottom;
  const rear: number = -seatSize / 2;
  const front: number = seatSize / 2;
  const ramp: number = gripRise + gripRadius;
  const broad: number = d.fit.tree.broad / 2;
  const width: number = 2 * broad;
  const waist: number = narrow / 2;
  const panBack: ISection = { z: rear + ramp, half: broad, top };
  const panFront: ISection = { z: bar - ramp, half: broad, top };
  const twist: ISection = { z: bar, half: waist, top };
  const pommel: ISection = { z: front - ramp, half: waist, top };
  const leather = { color: d.colors.saddle } as const;
  // The pan's length, which the shell's box and its seat both take.
  const pan: number = panFront.z - panBack.z;

  const cornersOf = ({ z, half, top: y }: ISection): IAutoMovieModelPoint[] =>
    [-half, half].flatMap((x) => [
      placeTackBack(d.saddleBehind, { x, y: bottom, z }),
      placeTackBack(d.saddleBehind, { x, y, z }),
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
  const inner: number = channel / 2;
  const middle: number = (inner + waist) / 2;
  const panel = (
    id: string,
    a: ISection,
    b: ISection,
  ): IAutoMovieModelElement[] =>
    HARNESS_SIDES.map(([side, sign]) => ({
      id: `saddle-panel-${id}-${side}`,
      ...leather,
      share: 0,
      shape: {
        type: "convex",
        points: [a, b].flatMap(({ z, half }) => {
          const under = (x: number): IAutoMovieModelAnchor =>
            placeTackBack(d.saddleBehind, {
              x: sign * x,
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
        mass: saddleMass,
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
        half: pommelWidth / 2,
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
          from: placeTackBack(d.saddleBehind, { x: -gripHalf, y: crest, z }),
          to: placeTackBack(d.saddleBehind, { x: gripHalf, y: crest, z }),
        })),
      ),
    ],
    connections: [
      {
        parent: placeTackBack(d.saddleBehind, { y: top, z: panBack.z }),
        child: { part: "saddle", align: { y: "max", z: "min" } },
      },
    ],
    fits: [
      { parts: ["pommel", "saddle-pommel"], depth: gripRadius },
      { parts: ["cantle", "saddle-cantle"], depth: gripRadius },
    ],
    sites: [
      sitting({
        id: "seat",
        at: { part: "saddle", align: { y: "max", z: "max" } },
        depth: pan,
        width,
      }),
      ...grips.map(
        ([id, z]) =>
          ({
            id,
            symmetry: "none",
            at: placeTackBack(d.saddleBehind, { y: crest, z }),
            aperture: 2 * gripRadius,
            length: 2 * gripHalf,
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
