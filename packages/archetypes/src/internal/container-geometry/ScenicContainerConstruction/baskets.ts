import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { IParams, Dimension } from "../createScenicContainer";

import type { BasketsKind } from "./BasketsKind";
import type { BasketsContact } from "./BasketsContact";
import { draw } from "./draw";
import type { ShapeWriter } from "./ShapeWriter";
import { outline } from "./outline";
import { surface } from "./surface";
import { OCTAGON } from "./OCTAGON";

/**
 * Build a lidded coil basket or an open fish basket.
 */
export function baskets(
  kind: BasketsKind,
  params: Omit<IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<BasketsContact, Dimension> {
  const { builder, dimensions }: ReturnType<typeof draw<BasketsContact>> =
    draw<BasketsContact>(kind, params, seed);
  const {
    width,
    depth,
    height,
    mass,
  }: Record<Dimension, number> = dimensions;
  if (kind === "coilBasket") coilBasket(builder, width, depth, height);
  else fishBasket(builder, width, depth, height);
  return builder.build(mass);
}

/*
 * Fixed stacked sections suggest a coiled body and fitted lid in the guide
 * render.
 */
function coilBasket(
  builder: Pick<ShapeWriter<"top">, CoilBasketWriter>,
  width: number,
  depth: number,
  height: number,
): void {
  const shoulder: number = height * 0.22;
  const seam: number = height * 0.86;
  builder.convex(
    "foot",
    [
      ...outline(width * 0.82, depth * 0.82, 0),
      ...outline(width, depth, shoulder),
    ],
    undefined,
    { color: "#a87947" },
  );
  builder.convex(
    "body",
    [...outline(width, depth, shoulder), ...outline(width, depth, seam)],
    undefined,
    { color: "#c49a61" },
  );
  builder.convex(
    "lid",
    [
      ...outline(width, depth, seam),
      ...outline(width * 0.88, depth * 0.88, height),
    ],
    undefined,
    { color: "#b58a50" },
  );
  surface(
    builder,
    "top",
    height,
    width * 0.88 * Math.SQRT1_2,
    depth * 0.88 * Math.SQRT1_2,
  );
}

/*
 * Willow-colored panels widen toward the rim while leaving the open interior
 * clear.
 */
function fishBasket(
  builder: Pick<ShapeWriter<"inside">, FishBasketWriter>,
  width: number,
  depth: number,
  height: number,
): void {
  const floor: number = height * 0.1;
  const baseScale: number = 0.62;
  const insideScale: number = 0.88;
  const bottom: IAutoMovieVector3[] = outline(
    width * baseScale,
    depth * baseScale,
    floor,
  );
  const innerBottom: IAutoMovieVector3[] = outline(
    width * baseScale * insideScale,
    depth * baseScale * insideScale,
    floor,
  );
  const rim: IAutoMovieVector3[] = outline(width, depth, height);
  const innerRim: IAutoMovieVector3[] = outline(
    width * insideScale,
    depth * insideScale,
    height,
  );

  builder.convex(
    "floor",
    [...outline(width * baseScale, depth * baseScale, 0), ...bottom],
    undefined,
    { color: "#806342" },
  );
  for (let index: number = 0; index < OCTAGON.length; index++) {
    const next: number = (index + 1) % OCTAGON.length;
    builder.convex(
      `willow-panel-${index}`,
      [
        bottom[index]!,
        bottom[next]!,
        innerBottom[index]!,
        innerBottom[next]!,
        rim[index]!,
        rim[next]!,
        innerRim[index]!,
        innerRim[next]!,
      ],
      undefined,
      { color: index % 2 === 0 ? "#a68752" : "#967744" },
    );
  }
  surface(
    builder,
    "inside",
    floor,
    width * baseScale * insideScale * Math.SQRT1_2,
    depth * baseScale * insideScale * Math.SQRT1_2,
  );
}

/*
 * The builder methods coilBasket uses to add its parts and contacts.
 */
type CoilBasketWriter = "convex" | "affordance";

/*
 * The builder methods fishBasket uses to add its parts and contacts.
 */
type FishBasketWriter = "convex" | "box" | "affordance";
