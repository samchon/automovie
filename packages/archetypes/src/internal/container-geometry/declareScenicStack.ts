import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRoundSection,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IScenicLayer } from "./IScenicLayer";

/**
 * Hollow tapered layers standing one on another from the ground up, each a wall
 * and, where it closes the hollow, a plate at its foot or its head.
 *
 * @param sides Sides of a whole turn, a multiple of four, so that every layer
 *   reaches its full width and depth.
 */
export function declareScenicStack(
  width: Value,
  depth: Value,
  height: Value,
  sides: number,
  layers: readonly IScenicLayer[],
): {
  parts: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[];
  connections: readonly IAutoMovieModelConnection[];
} {
  const section = (
    share: number,
    y: Value,
    arc?: IScenicLayer.IPanel,
  ): Section => ({
    y,
    radius: { x: scaled(share * 0.5, width), z: scaled(share * 0.5, depth) },
    ...(arc === undefined
      ? { segments: sides }
      : {
          segments: (sides * (arc.to - arc.from)) / 360,
          arc: { from: arc.from, to: arc.to },
        }),
  });
  const parts: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[] = [];
  const connections: IAutoMovieModelConnection[] = [];
  let below: string | null = null;
  const stand = (ids: readonly string[]): void => {
    for (const part of ids)
      connections.push({
        parent:
          below === null ? { part: null } : { part: below, align: { y: "max" } },
        child: { part, align: { y: "min" } },
      });
    below = ids[0]!;
  };
  for (const layer of layers) {
    const { id, color, lower, upper, plate } = layer;
    const thick = plate?.share ?? 0;
    const slope = (upper - lower) * thick;
    const from = plate?.at === "foot" ? lower + slope : lower;
    const to = plate?.at === "head" ? upper - slope : upper;
    const wall = (part: string, arc?: IScenicLayer.IPanel): void => {
      const rows = layer.coils === undefined ? 1 : 2 * layer.coils.count;
      const steps = Array.from({ length: rows + 1 }, (_, step) => ({
        // Every second row of a coiled wall is the groove between two coils.
        share:
          (from + ((to - from) * step) / rows) *
          (layer.coils === undefined || step % 2 === 1
            ? 1
            : 1 - layer.coils.groove),
        inner: (from + ((to - from) * step) / rows) * layer.inner,
        y: scaled((layer.height * (1 - thick) * step) / rows, height),
      }));
      parts.push({
        id: part,
        shape: {
          type: "loft",
          outer: steps.map(({ share, y }) => section(share, y, arc)),
          inner: steps.map(({ inner, y }) => section(inner, y, arc)),
          closed: arc === undefined,
        },
        color,
      });
    };
    const slab = (low: number, high: number): void => {
      parts.push({
        id,
        shape: {
          type: "loft",
          outer: [
            section(low, 0),
            section(high, scaled(layer.height * thick, height)),
          ],
        },
        color,
      });
      stand([id]);
    };
    if (plate?.at === "foot") slab(lower, from);
    if (layer.panels === undefined) {
      const part = plate === undefined ? id : `${id}-wall`;
      wall(part);
      stand([part]);
    } else {
      for (const panel of layer.panels) wall(panel.id, panel);
      stand(layer.panels.map((panel) => panel.id));
    }
    if (plate?.at === "head") slab(to, upper);
  }
  return { parts, connections };
}
type Dimension = "width" | "height" | "depth" | "mass";
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Section = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelRoundSection,
  Dimension
>;
