import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { sitting } from "../contact-surfaces/sitting";
import { declareBars } from "../vehicle-structures/declareBars";
import { HARNESS_SIDES } from "./HARNESS_SIDES";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { placeTackBack } from "./placeTackBack";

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
  const bottom = MEASURE.times(0.5, deck);
  const crest = MEASURE.plus(top, gripRise);
  const thickness = MEASURE.less(top, bottom);
  const rear = MEASURE.times(-0.5, seatSize);
  const front = MEASURE.times(0.5, seatSize);
  const ramp = MEASURE.plus(gripRise, gripRadius);
  const broad = MEASURE.times(0.5, d.fit.tree.broad);
  const width = MEASURE.times(2, broad);
  const waist = MEASURE.times(0.5, narrow);
  const panBack: ISection = { z: MEASURE.plus(rear, ramp), half: broad, top };
  const panFront: ISection = { z: MEASURE.less(bar, ramp), half: broad, top };
  const twist: ISection = { z: bar, half: waist, top };
  const pommel: ISection = { z: MEASURE.less(front, ramp), half: waist, top };
  const leather = { color: d.colors.saddle } as const;
  // The pan's length, which the shell's box and its seat both take.
  const pan = MEASURE.less(panFront.z, panBack.z);

  const cornersOf = ({ z, half, top: y }: ISection): ITackForm.Bound<IAutoMovieModelPoint>[] =>
    [MEASURE.times(-1, half), half].flatMap((x) => [
      placeTackBack({ x, y: bottom, z }),
      placeTackBack({ x, y, z }),
    ]);
  const join = (
    id: string,
    a: ISection,
    b: ISection,
  ): ITackForm.Bound<IAutoMovieModelElement> => ({
    id,
    ...leather,
    share: 0,
    shape: { type: "convex", points: [...cornersOf(a), ...cornersOf(b)] },
  });

  // A panel's underside is the plane that touches the barrel straight under the
  // middle of the twist's panel.
  const inner = MEASURE.times(0.5, channel);
  const middle = MEASURE.times(0.5, MEASURE.plus(inner, waist));
  const panel = (
    id: string,
    a: ISection,
    b: ISection,
  ): ITackForm.Bound<IAutoMovieModelElement>[] =>
    HARNESS_SIDES.map(([side, sign]) => ({
      id: `saddle-panel-${id}-${side}`,
      ...leather,
      share: 0,
      shape: {
        type: "convex",
        points: [a, b].flatMap(({ z, half }) => {
          const under = (x: ITackForm.Bound<number>): ITackForm.Bound<IAutoMovieModelAnchor> =>
            placeTackBack({
              x: MEASURE.times(sign, x),
              y: bottom,
              z,
            });
          const toward = { x: 0, y: -1, z: 0 };
          const plane: ITackForm.Bound<IAutoMovieModelAnchor> = {
            part: "trunk",
            cast: { from: under(middle), toward },
          };
          return [inner, half].flatMap((x): ITackForm.Bound<IAutoMovieModelPoint>[] => [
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
        half: MEASURE.times(0.5, pommelWidth),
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
          from: placeTackBack({ x: MEASURE.times(-1, gripHalf), y: crest, z }),
          to: placeTackBack({ x: gripHalf, y: crest, z }),
        })),
      ),
    ],
    connections: [
      {
        parent: placeTackBack({ y: top, z: panBack.z }),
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
            at: placeTackBack({ y: crest, z }),
            aperture: MEASURE.times(2, gripRadius),
            length: MEASURE.times(2, gripHalf),
          }) as const,
      ),
    ],
  };
}

/** One cross-section of the shell, metres. */
interface ISection {
  /** Ahead of the trunk's middle. */
  z: ITackForm.Bound<number>;

  /** Half its width. */
  half: ITackForm.Bound<number>;

  /** Height of its top. */
  top: ITackForm.Bound<number>;
}
