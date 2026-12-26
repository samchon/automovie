import type { AutoMovieCompiler } from "@automovie/compiler";

type Product = AutoMovieCompiler["model"]["product"];

/**
 * A session in which stages are built to read their statements, and never played.
 *
 * It reads the rig of each person once for all ids. Any other model it does not build, and tells a
 * root of its own choice for it, so what is read must not depend on where a thing has its root.
 */
export function inspectStages(compiler: () => AutoMovieCompiler): AutoMovieCompiler {
  const rigs: Map<string, unknown> = new Map();
  const product = (declaration: Readonly<Record<string, unknown>>, request: { readonly type: string }): unknown => {
    if (request.type === "entity")
      return { success: true, value: { root: { frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }, warnings: [] };
    const read = (): unknown => compiler().model.product(declaration as Parameters<Product>[0], request as Parameters<Product>[1]);
    if (request.type !== "rig") return read();
    const key: string = JSON.stringify({ ...declaration, id: "" });
    if (!rigs.has(key)) rigs.set(key, read());
    return rigs.get(key);
  };
  return { model: { product } } as unknown as AutoMovieCompiler;
}
