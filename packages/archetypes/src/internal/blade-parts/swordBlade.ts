import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { swordBladeSections } from "../stage-prop-geometry/swordBladeSections";
import { swordMidsection } from "../stage-prop-geometry/swordMidsection";
import { swordShoulder } from "../stage-prop-geometry/swordShoulder";
import { edgeLine } from "../stage-prop-parts/edgeLine";

type Measure = IObjectPart.Measure;

type BladeSite = NonNullable<IObjectPart.IPiece["sites"]>[string];

const { plus, less, times } = MEASURE;

/**
 * A ground blade from its shoulder at the origin to its point, the true edge toward `+Z`.
 *
 * `length` is the straight line to the point, which a curved blade lays back toward `-Z`. The
 * physical loft and its drawing share the ground sections and the fuller.
 *
 * @param kg The blade's own mass, kilograms, if its author states it.
 */
export function swordBlade(
  shape: AutoMovieArchetypeSword.IShape,
  size: { readonly length: Measure; readonly width: Measure },
  kg: Measure | undefined,
): Required<Pick<IObjectPart, "fixed" | "pieces">> {
  const { length, width } = size;
  const { broad, middle } = swordMidsection<string>(shape, width);
  const { fuller } = shape;
  const flat: Measure = fuller === null
    ? middle
    : plus(middle, times(plus(fuller.place, times(0.5, fuller.width)), broad));

  // Starting along -Z, the shoulder-to-point line projects by the stated curve onto -Z.
  const chord = { axis: "x", length, projection: shape.curve } as const;
  const frame = { on: "chord" } as const;
  // The edge and flat face along the model axes, independent of the lean of the chord.
  const upright = [{ ...chord, sense: "negative" }, { axis: "x", degrees: 90 }] as const;
  const half: Measure = times(0.5, length);
  const edge = (side: 1 | -1): BladeSite => ({
    at: [0, 0, plus(middle, times(side, width))],
    project: { type: "enter", toward: [0, 0, times(-1, side)] },
    turns: [...upright, { axis: "x", degrees: times(90, side) }, { axis: "y", degrees: times(90, side) }],
    surface: edgeLine(length),
    matter: "steel",
  });

  const { sections, order } = swordBladeSections<string>(shape, width, 1);
  const drawingOrder = {
    ...order,
    knots: order.knots?.map((knot) => ({ ...knot, at: times(-1, knot.at) })),
  };
  const station = (at: Measure): Measure => times(less(at, 0.5), length);
  const shoulder = (z: Measure): Measure =>
    plus(times(-0.5, length), swordShoulder<string>(length, shape.curve, z));
  const drawing = AutoMovieArchetypeSketch.loft<string>(
    sections.map(({ at, corners }, index) =>
      AutoMovieArchetypeSketch.section<string>(
        index === 0 ? shoulder(times(0.5, width)) : station(at),
        corners.map(({ x, z }) => ({ point: [x, z] as const, corner: true })),
      ),
    ),
  );

  return {
    fixed: {
      chord: { turns: [{ axis: "x", degrees: -90 }, { ...chord, sense: "positive" as const }] },
    },
    pieces: {
      blade: {
        matter: "steel",
        ...frame,
        at: [0, half, 0],
        ...(kg !== undefined ? { kg } : {}),
        shape: {
          type: "loft",
          order,
          outer: sections.map(({ at, corners }, index) =>
            corners.map(({ x, z }) => ({
              x, y: index === 0 ? shoulder(z) : station(at), z,
            })),
          ),
        },
        drawing: { ...drawing, loops: drawing.loops.map((loop) => ({ ...loop, order: drawingOrder })) },
        sites: {
          edge: edge(1),
          ...(shape.double ? { falseEdge: edge(-1) } : {}),
          flat: {
            at: [shape.thickness, 0, flat],
            project: { type: "enter", toward: [-1, 0, 0] },
            turns: [...upright, { axis: "z", degrees: 90 }, { axis: "x", degrees: 180 }],
            surface: { type: "rectangle", width: length, depth: broad },
            matter: "steel",
          },
          tip: { at: [0, half, 0], surface: { type: "point" }, matter: "steel" },
        },
      },
    },
  };
}
