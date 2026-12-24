import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Corners of four solids about the origin, none longer than 2 from it: a hull
 * of random points of the unit sphere, a box, a plate as thin as 0.001 of its
 * sides and a cone of twelve sides. Every point is a corner of its solid.
 */
export function seededConvexSolids(
  rng: () => number,
): { readonly name: string; readonly points: IAutoMovieVector3[] }[] {
  const block = (hx: number, hy: number, hz: number): IAutoMovieVector3[] =>
    [-1, 1].flatMap((x: number): IAutoMovieVector3[] =>
      [-1, 1].flatMap((y: number): IAutoMovieVector3[] =>
        [-1, 1].map((z: number): IAutoMovieVector3 => ({ x: x * hx, y: y * hy, z: z * hz })),
      ),
    );
  return [
    {
      name: "round",
      points: Array.from({ length: 20 }, (): IAutoMovieVector3 => {
        const y: number = 2 * rng() - 1;
        const turn: number = 2 * Math.PI * rng();
        const across: number = Math.sqrt(1 - y * y);
        return { x: across * Math.cos(turn), y, z: across * Math.sin(turn) };
      }),
    },
    { name: "box", points: block(0.5 + 0.5 * rng(), 0.5 + 0.5 * rng(), 0.5 + 0.5 * rng()) },
    { name: "plate", points: block(1, 0.001, 1) },
    {
      name: "cone",
      points: [
        { x: 0, y: 1, z: 0 },
        ...Array.from({ length: 12 }, (_: unknown, k: number): IAutoMovieVector3 => ({
          x: 0.7 * Math.cos((k * Math.PI) / 6),
          y: -0.5,
          z: 0.7 * Math.sin((k * Math.PI) / 6),
        })),
      ],
    },
  ];
}
