import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import type { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";

/**
 * A tapered shell with white collars round it, open below through its square
 * foot plate, so cones nest.
 */
export function declareTrafficCone(
  draw: IAutoMovieModelDraw<Dimension>,
  params: {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    collars?: readonly AutoMovieArchetypeTrafficCone.ICollar[];
  },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTrafficCone.Affordance,
  Dimension
> {
  const height = quantity<Dimension>("height");
  const baseHeight = quantity<Dimension>("baseHeight");
  const foot = quantity<Dimension>("foot");
  const tip = quantity<Dimension>("tip");
  const wall = quantity<Dimension>("wall");
  const half = scaled(0.5, quantity<Dimension>("base"));
  const taper = difference(height, baseHeight);
  /** The taper's section so far below its tip. */
  const section = (below: Value, inset: Value) => ({
    y: difference(height, below),
    radius: difference(
      sum(
        scaled(0.5, tip),
        {
          // The slope comes first: a collar's place is a bare number, and only a
          // ratio leaves it a length.
          operator: "*",
          left: below,
          right: { operator: "/", left: scaled(0.5, difference(foot, tip)), right: taper },
        },
      ),
      inset,
    ),
  });
  // Where the author places no collar, one takes the middle third, an authored look.
  const collars: readonly (readonly [Value, Value])[] = params.collars?.map(
    ({ below, height: high }) => [below, below + high] as const,
  ) ?? [[scaled(1 / 3, taper), scaled(2 / 3, taper)]];
  const bands: { from: Value; to: Value; color: string }[] = [];
  let reached: Value = 0;
  for (const [from, to] of collars) {
    // Two collars that meet, or one at the tip, leave no orange between.
    if (from !== reached)
      bands.push({ from: reached, to: from, color: ORANGE });
    bands.push({ from, to, color: WHITE });
    reached = to;
  }
  bands.push({ from: reached, to: taper, color: ORANGE });
  // Numbered from the foot up.
  const pieces = bands.map(
    (
      { from, to, color },
      index,
    ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
      id: `cone-${bands.length - index}`,
      color,
      shape: {
        type: "loft",
        closed: true,
        outer: [section(to, 0), section(from, 0)],
        inner: [section(to, wall), section(from, wall)],
      },
    }),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "trafficCone",
    name: "traffic cone",
    draw,
    parts: [
      extrudedPart<Dimension>(
        "base",
        [
          { x: scaled(-1, half), y: scaled(-1, half) },
          { x: half, y: scaled(-1, half) },
          { x: half, y: half },
          { x: scaled(-1, half), y: half },
        ],
        baseHeight,
        "#1d1d1d",
        [circleOutline(difference(scaled(0.5, foot), wall))],
      ),
      ...pieces,
    ],
    connections: [
      {
        // Laid level, its local Z downward.
        parent: { part: null, turn: { x: 90 } },
        child: { part: "base", align: { z: "max" } },
      },
      ...pieces.map(({ id }) => ({ parent: { part: null }, child: { part: id } })),
    ],
    sites: touching([
      {
        id: "top",
        kind: "handle",
        symmetry: "round",
        at: {
          part: `cone-${bands.length}`,
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: tip,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
type Dimension = AutoMovieArchetypeStreetFixture.Dimension;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
const ORANGE: string = "#ff6a13";

const WHITE: string = "#f2f2f2";
