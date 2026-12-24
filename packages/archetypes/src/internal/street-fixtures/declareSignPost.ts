import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelEllipticArc,
} from "@automovie/interface";

import type { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { STREET_COLORS } from "./STREET_COLORS";

type Dimension = AutoMovieArchetypeStreetFixture.Dimension;

/**
 * A square post up to the top of a sign on its front. Where the author gives no
 * outline, the blank is the octagon of a STOP sign, R1-1, with flats at its top,
 * bottom and sides and `head` across them.
 */
export function declareSignPost(
  draw: IAutoMovieModelDraw<Dimension>,
  params: {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    outline?: AutoMovieArchetypeSignPost.Outline;
    colors?: Readonly<Partial<Record<AutoMovieArchetypeSignPost.Colored, string>>>;
  },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSignPost.Affordance,
  Dimension
> {
  const colors: Readonly<Record<AutoMovieArchetypeSignPost.Colored, string>> = {
    ...STREET_COLORS.signPost,
    ...params.colors,
  };
  const height = quantity<Dimension>("height");
  const diameter = quantity<Dimension>("diameter");
  const head = quantity<Dimension>("head");
  const mass = quantity<Dimension>("mass");
  const half = scaled(0.5, head);
  const octagon: IAutoMovieModelDeclaration.IBind<IAutoMovieModelEllipticArc, Dimension> = {
    center: { x: 0, y: 0 },
    radii: { x: half, y: half },
    from: 22.5,
    to: 382.5,
    segments: 8,
    touch: "face",
  };
  const { outline } = params;
  const ups: readonly number[] = outline?.map(({ y }) => y) ?? [0, 1];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "signPost",
    name: "sign post",
    draw,
    parts: [
      {
        id: "post",
        color: colors.post,
        shape: {
          type: "box",
          width: diameter,
          height: sum(height, scaled(Math.max(...ups) - Math.min(...ups), head)),
          depth: diameter,
        },
      },
      {
        id: "sign",
        color: colors.sign,
        shape: {
          type: "extrusion",
          outer: outline?.map(({ x, y }) => ({ x: scaled(x, head), y: scaled(y, head) })) ?? [octagon],
          depth: { dimension: "blankThickness" },
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "post", align: { y: "min" } } },
      {
        parent: { part: "post", align: { y: "max", z: "max" } },
        child: { part: "sign", align: { y: "max", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "face",
        at: {
          part: "sign",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        outline: "face",
      },
      {
        id: "post",
        symmetry: "half",
        at: {
          part: "post",
          align: { y: "min" },
          offset: {
            y: scaled(0.5, height),
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: height,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
