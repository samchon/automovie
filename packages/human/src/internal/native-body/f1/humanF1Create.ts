import { AutoMovieEngineConstruction, AutoMovieEngineLoftPoint } from "@automovie/engine";
import type { IAutoMovieConstructionRealization, IAutoMovieHumanF1, IAutoMovieViewLoft } from "@automovie/interface";
import { HUMAN_F1_LOOSE } from "./HUMAN_F1_LOOSE";
import { humanConicLoftCreate } from "../../conic/conic-loft/humanConicLoftCreate";
import { humanF1Assemble } from "./humanF1Assemble";
import { humanF1ConstructionFrom } from "./humanF1ConstructionFrom";
import { humanF1EyePieces } from "./humanF1EyePieces";


/**
 * Generate the sewn skin, independent eye globes and loose families.
 *
 * @param step Station spacing of a loose family's layers, mm.
 * @param phases Vertices round every layer of a loose family.
 * @param chord Largest distance the sewn body's triangles may stand off its
 *   surfaces, metres. Most of the generation time is this tessellation.
 */
export function humanF1Create(
  step: number = 4,
  phases: number = 128,
  chord: number = 0.001,
): IAutoMovieHumanF1.IPiece[] {
  const placed: IAutoMovieHumanF1.IAssembly = humanF1Assemble();
  const declared: IAutoMovieHumanF1.IConstruction = humanF1ConstructionFrom(placed);
  const real: IAutoMovieConstructionRealization.IRealization =
    AutoMovieEngineConstruction.realize(
      { name: "f1.body", root: declared.root, fills: declared.fills },
      { chord, sources: declared.sources },
    );
  const pieces: IAutoMovieHumanF1.IPiece[] = [
    {
      name: "body",
      positions: Array.from(real.mesh.positions),
      indices: Array.from(real.mesh.indices),
      diagnostics: real.diagnostics.map(
        (d: { node: string; contract: string; detail: string }): string =>
          d.node + " (" + d.contract + "): " + d.detail,
      ),
    },
    ...humanF1EyePieces(placed, real.joins, chord),
  ];
  for (const { family, mirrored, reach } of HUMAN_F1_LOOSE) {
    // Layers from the first knot to the last, widened by the member's reach, evenly spaced at most `step` apart.
    const from: number = family.knots[0]! - (reach?.[0] ?? 0);
    const to: number = family.knots.at(-1)! + (reach?.[1] ?? 0);
    const count: number = Math.max(2, Math.ceil((to - from) / step) + 1);
    const stations: number[] = Array.from(
      { length: count },
      (_: unknown, i: number): number =>
        from + ((to - from) * i) / (count - 1),
    );
    const loft: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
      family,
      stations,
    );
    const diagnostics: string[] = loft.diagnostics.map((d: unknown): string =>
      JSON.stringify(d),
    );
    if (loft.chain === null) {
      pieces.push({
        name: family.name,
        positions: [],
        indices: [],
        diagnostics,
      });
      continue;
    }
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> =
      loft.chain;

    // Past the last knot the loft's own cap layers follow, and the pole closes them by a fan.
    const layers: number[] = [
      ...stations,
      ...chain.layers
        .map((layer: { y: number }): number => layer.y)
        .filter((y: number): boolean => y > to),
    ];
    const rings: number[][][] = layers.map((s: number): number[][] => {
      const at: (phase: number) => number[] =
        AutoMovieEngineLoftPoint.sampler(chain, s);
      return Array.from(
        { length: phases },
        (_: unknown, j: number): number[] => at((2 * Math.PI * j) / phases),
      );
    });
    for (const sign of mirrored ? [1, -1] : [1]) {
      const positions: number[] = [];
      const indices: number[] = [];
      for (const ring of rings)
        for (const p of ring)
          positions.push(p[0]! / 1000, p[1]! / 1000, (sign * p[2]!) / 1000);
      if (chain.pole?.end === "top") {
        const apex: number = positions.length / 3;
        const last: number = (rings.length - 1) * phases;
        positions.push(
          chain.pole.point[0] / 1000,
          chain.pole.point[1] / 1000,
          (sign * chain.pole.point[2]) / 1000,
        );
        for (let j: number = 0; j < phases; ++j)
          indices.push(
            ...(sign > 0
              ? [last + j, apex, last + ((j + 1) % phases)]
              : [last + j, last + ((j + 1) % phases), apex]),
          );
      }
      for (let i: number = 0; i + 1 < rings.length; ++i)
        for (let j: number = 0; j < phases; ++j) {
          const a: number = i * phases + j;
          const b: number = i * phases + ((j + 1) % phases);

          // The reflection reverses the winding, so the twin's triangles are listed the other way round.
          if (sign > 0)
            indices.push(a, a + phases, b, b, a + phases, b + phases);
          else indices.push(a, b, a + phases, b, b + phases, a + phases);
        }
      pieces.push({
        name: family.name + (sign > 0 ? "" : ".mirror"),
        positions,
        indices,
        diagnostics,
      });
    }
  }
  return pieces;
}
