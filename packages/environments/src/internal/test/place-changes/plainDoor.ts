import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

/**
 * A door of two jambs and one leaf, 2 m high, over a clear way of 0.9 m. Its origin lies
 * on the floor in the middle of the way, and `swing` opens the leaf at the jamb toward
 * `-X`, by a positive angle toward `-Z`.
 *
 * `way` is the opening as an area that stands, and `gate` the same one by its foot, width
 * and height.
 *
 * @param props.jamb Width of each jamb, metres.
 * @param props.accepts What its mount takes.
 * @param props.joint Whether the leaf turns, or slides along the way.
 */
export function plainDoor({
  jamb = 0.05,
  accepts = "base",
  joint = "hinge",
}: {
  readonly jamb?: number;
  readonly accepts?: "base" | "support";
  readonly joint?: "hinge" | "slide";
} = {}): IAutoMoviePartAssembly {
  const at = (x: number, y: number) => ({ xyz: [x, y, 0], xyzw: [0, 0, 0, 1] }) as const;
  const port = (x: number, y: number) => ({ frame: at(x, y), accepts: "both" }) as const;
  const board = (
    width: number,
    ports: IAutoMoviePartLeaf["ports"],
    sites: IAutoMoviePartLeaf["sites"] = {},
  ): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: { type: "box", width, height: 2, depth: 0.04 },
      color: "#8a7a68",
      roughness: 0.5,
      weight: { type: "measured", kg: 8 },
    },
    ports,
    sites,
  });
  const beside: number = 0.45 + jamb / 2;
  const fixed = (side: string) =>
    ({
      type: "fixed",
      from: { use: "sill", name: side },
      to: { use: side, name: "middle" },
    }) as const;
  return {
    type: "assembly",
    base: "sill",
    uses: {
      sill: {
        part: {
          type: "frame",
          ports: {
            mount: { frame: at(0, 0), accepts },
            left: port(-beside, 1),
            right: port(beside, 1),
            hinge: port(-0.45, 1),
          },
          sites: {
            way: {
              frame: { xyz: [0, 1, 0], xyzw: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] },
              surface: { type: "rectangle", width: 0.9, depth: 2 },
            },
            gate: {
              frame: at(0, 0),
              surface: { type: "rectangle", width: 0.9, depth: 0.04 },
              width: 0.9,
              height: 2,
            },
          },
        },
      },
      left: { part: board(jamb, { middle: port(0, 0) }) },
      right: { part: board(jamb, { middle: port(0, 0) }) },
      leaf: {
        part: board(
          0.9,
          { edge: port(-0.45, 0) },
          { tip: { frame: at(0.45, 0), surface: { type: "point" } } },
        ),
      },
    },
    joins: {
      left: fixed("left"),
      right: fixed("right"),
      swing: {
        type: joint,
        from: { use: "sill", name: "hinge" },
        to: { use: "leaf", name: "edge" },
        range: joint === "hinge" ? [0, 120] : [0, 0.9],
        home: 0,
      },
    },
    ports: { mount: { use: "sill", name: "mount" } },
    sites: {
      way: { use: "sill", name: "way" },
      gate: { use: "sill", name: "gate" },
      tip: { use: "leaf", name: "tip" },
    },
    controls: { swing: { joint: "swing" } },
  };
}
