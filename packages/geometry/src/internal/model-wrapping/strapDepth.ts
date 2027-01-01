import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rotation/quaternion";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import { createSurfaceGap } from "../surface-gap/createSurfaceGap";
import { createSurfaceGapWorkspace } from "../surface-gap/createSurfaceGapWorkspace";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import { readSurfaceGap } from "../surface-gap/readSurfaceGap";
import { boxCorners } from "../vectors/vector3";
import type { prepareWrapIndex } from "./prepareWrapIndex";
import { prepareWrapWorkspace } from "./prepareWrapWorkspace";

/**
 * How much nearer to the parts than `gap` the flat bars come with their edges, metres.
 *
 * Inside a hollow part it is a way that was tried and frees the bar. A shorter one may exist.
 */
export function strapDepth(
  bars: readonly IModelForm[], width: number, thickness: number, bodies: readonly ISurfaceGapBody[], gap: number,
  prepared?: ReturnType<typeof prepareWrapIndex>,
): number {
  if (!bodies.length) return 0;
  const here = { position: { x: 0, y: 0, z: 0 }, rotation: identity() };
  const found: ISurfaceGap = createSurfaceGap();
  const flat: ISurfaceGapBody[] = bars.flatMap(({ frame, geometry }) => {
    if (geometry.type !== "primitive" || geometry.shape.type !== "box")
      return [];
    const x: number = geometry.shape.width / 2;
    return prepareSurfaceGap({
      kind: "points",
      radius: 0,
      disc: null,
      parts: [
        boxCorners({ x: -x, y: -thickness / 2, z: -width / 2 }, { x, y: thickness / 2, z: width / 2 }).map(
          place(frame),
        ),
      ],
    }).value!;
  });
  if (!flat.length) return 0;
  const { index, work } = prepared
    ? { index: prepared, work: createSurfaceGapWorkspace([...bodies, ...flat]) }
    : prepareWrapWorkspace(bodies, flat);
  let depth: number = 0;
  for (const bar of flat) {
    const { nodes } = bar;
    let cursor: number = 0;
    for (;;) {
      cursor = index.next(
        cursor, nodes[0]!, nodes[1]!, nodes[2]!, nodes[3]!, nodes[4]!, nodes[5]!, gap,
      );
      if (cursor < 0) break;
      const body: ISurfaceGapBody = bodies[index.body(cursor)]!;
      ++cursor;
      if (readSurfaceGap(body, here, bar, here, gap, work, found))
        depth = Math.max(depth, gap - found.distance);
    }
  }
  return depth;

  function place(
    { translation, rotation }: IAutoMovieTransform,
  ): (
    point: IAutoMovieVector3,
  ) => IAutoMovieVector3 {
    return preparePoint({ position: translation, rotation });
  }
}
