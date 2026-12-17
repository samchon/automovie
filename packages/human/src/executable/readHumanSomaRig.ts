import type { IHumanSomaRig } from "./IHumanSomaRig";

/**
 * Read SOMA-X's template rig from its USD stage.
 *
 * Follows `soma/io.py` `_load_rig_from_usd_stage`: USD matrices are row-major
 * with the translation in the last row, and the mesh's own joint list maps its
 * indices onto the skeleton's.
 *
 * @param stage The text of `assets/SOMA_template_rig.usda`.
 */
export function readHumanSomaRig(stage: string): IHumanSomaRig {
  /** The bracketed value of the first attribute of this name after `from`. */
  function value(name: string, from: number, to: number): string {
    const at: number = stage.indexOf(`${name} = [`, from);
    if (at < 0 || at >= to) throw new Error(`The SOMA rig lacks ${name}.`);
    const open: number = stage.indexOf("[", at + name.length);
    return stage.slice(open + 1, stage.indexOf("]", open));
  }
  function numbers(text: string): number[] {
    return (text.match(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gu) ?? []).map(Number);
  }
  function tokens(text: string): string[] {
    return [...text.matchAll(/"([^"]+)"/gu)].map(
      (m: RegExpMatchArray): string => m[1]!,
    );
  }

  const skeletonAt: number = stage.search(/def Skeleton "/u);
  if (skeletonAt < 0) throw new Error("The SOMA rig lacks a skeleton.");
  const paths: string[] = tokens(
    value("uniform token[] joints", skeletonAt, stage.length),
  );
  const bind: number[] = numbers(
    value("uniform matrix4d[] bindTransforms", skeletonAt, stage.length),
  );
  if (bind.length !== 16 * paths.length)
    throw new Error("SOMA joints and bind transforms differ in count.");
  const joints: IHumanSomaRig.IJoint[] = paths.map(
    (path: string, i: number): IHumanSomaRig.IJoint => {
      const cut: number = path.lastIndexOf("/");
      const m: number = 16 * i;
      return {
        name: path.slice(cut + 1),
        parent: paths.indexOf(path.slice(0, Math.max(cut, 0))),
        rotation: [
          bind[m]!, bind[m + 4]!, bind[m + 8]!,
          bind[m + 1]!, bind[m + 5]!, bind[m + 9]!,
          bind[m + 2]!, bind[m + 6]!, bind[m + 10]!,
        ],
        position: [bind[m + 12]!, bind[m + 13]!, bind[m + 14]!],
      };
    },
  );

  const meshAt: number = stage.indexOf('def Mesh "c_skin_mid"');
  if (meshAt < 0) throw new Error("The SOMA rig lacks c_skin_mid.");
  const next: number = stage.indexOf("def Mesh ", meshAt + 1);
  const meshEnd: number = next < 0 ? stage.length : next;
  const points: number[] = numbers(
    value("point3f[] points", meshAt, meshEnd),
  );
  const faces: number[] = numbers(
    value("int[] faceVertexIndices", meshAt, meshEnd),
  );
  const sides: number[] = numbers(
    value("int[] faceVertexCounts", meshAt, meshEnd),
  );
  const shares: number[] = numbers(
    value("float[] primvars:skel:jointWeights", meshAt, meshEnd),
  );
  const bound: number[] = tokens(
    value("uniform token[] skel:joints", meshAt, meshEnd),
  ).map((path: string): number => paths.indexOf(path));
  const influences: number[] = numbers(
    value("int[] primvars:skel:jointIndices", meshAt, meshEnd),
  ).map((slot: number): number => bound[slot]!);
  const width: number = (3 * influences.length) / points.length;
  if (!Number.isInteger(width) || shares.length !== influences.length)
    throw new Error("SOMA skinning arrays differ in shape.");
  const triangles: number[] = [];
  let cursor: number = 0;
  for (const side of sides) {
    for (let i: number = 2; i < side; ++i)
      triangles.push(
        faces[cursor]!,
        faces[cursor + i - 1]!,
        faces[cursor + i]!,
      );
    cursor += side;
  }
  return { joints, points, triangles, width, influences, shares };
}
