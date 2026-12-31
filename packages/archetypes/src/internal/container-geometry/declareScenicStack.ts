import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRoundSection,
} from "@automovie/interface";

import { sum } from "../authored-measures/sum";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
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
  groups: readonly IAutoMovieModelDeclaration.IGroup<Dimension>[];
} {
  const section = (
    share: Share,
    y: Value,
    arc?: IScenicLayer.IPanel,
  ): Section => ({
    y,
    radius: { x: scaled(scaled<never>(share, 0.5), width), z: scaled(scaled<never>(share, 0.5), depth) },
    ...(arc === undefined
      ? { segments: sides }
      : {
          segments: quotient<never>(scaled<never>(sides, difference<never>(arc.to, arc.from)), 360),
          arc: { from: arc.from, to: arc.to },
        }),
  });
  const parts: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[] = [];
  const connections: IAutoMovieModelConnection[] = [];
  const groups: IAutoMovieModelDeclaration.IGroup<Dimension>[] = [];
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
    const slope = scaled<never>(difference<never>(upper, lower), thick);
    const from = plate?.at === "foot" ? sum<never>(lower, slope) : lower;
    const to = plate?.at === "head" ? difference<never>(upper, slope) : upper;
    const wall = (part: string, arc?: IScenicLayer.IPanel): void => {
      const rise = scaled(scaled<never>(layer.height, difference<never>(1, thick)), height);
      const plain: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> = {
        id: part,
        shape: {
          type: "loft",
          outer: [section(from, 0, arc), section(to, rise, arc)],
          inner: [
            section(scaled<never>(from, layer.inner), 0, arc),
            section(scaled<never>(to, layer.inner), rise, arc),
          ],
          closed: arc === undefined,
        },
        color,
      };
      const { coils } = layer;
      if (coils === undefined) {
        parts.push(plain);
        return;
      }
      // Each coil rises from a groove to its crest and back to the next groove.
      const groove = difference<never>(1, coils.groove);
      const course = (offset: number, scale: Share) => {
        const fraction = quotient<Scoped>(sum<Scoped>({ dimension: "{coil}" }, offset), coils.count);
        const y = scaled<Scoped>(fraction, rise);
        const radius = sum<Scoped>(from, scaled<Scoped>(difference<never>(to, from), fraction));
        const ring = (share: Share) => ({
          ...section(1, 0, arc),
          y,
          radius: {
            x: scaled<Scoped>(radius, scaled<Dimension>(scaled<never>(share, 0.5), width)),
            z: scaled<Scoped>(radius, scaled<Dimension>(scaled<never>(share, 0.5), depth)),
          },
        });
        return { outer: ring(scale), inner: ring(layer.inner) };
      };
      const crest = course(0.5, 1);
      const rim = course(1, groove);
      groups.push({
        index: "coil",
        count: {
          name: "coils", value: coils.count, least: 1,
          reason: "The basket wall needs whole courses or panels.",
        },
        empty: { parts: [plain] },
        atFirst: {
          parts: [{
            id: part,
            shape: {
              type: "loft",
              outer: [section(scaled<never>(from, groove), 0, arc), crest.outer, rim.outer],
              inner: [section(scaled<never>(from, layer.inner), 0, arc), crest.inner, rim.inner],
              closed: arc === undefined,
            },
            color,
          }],
        },
        afterFirst: {
          lofts: { [part]: { outer: [crest.outer, rim.outer], inner: [crest.inner, rim.inner] } },
        },
      });
    };
    const slab = (low: Share, high: Share): void => {
      parts.push({
        id,
        shape: {
          type: "loft",
          outer: [
            section(low, 0),
            section(high, scaled(scaled<never>(layer.height, thick), height)),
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
  return { parts, connections, groups };
}
type Scoped = Dimension | IAutoMovieCountedGroup.Index;
type Dimension = "width" | "height" | "depth" | "mass";
type Share = IAutoMovieModelDeclaration.IBind<number, never>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Section = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelRoundSection,
  Dimension
>;
