import type { IHumanSomaRig } from "./IHumanSomaRig";

/**
 * Read the skeleton of SOMA-X's template rig from its USD stage.
 *
 * Follows `soma/io.py` `_load_rig_from_usd_stage`: USD matrices are row-major
 * with the translation in the last row.
 *
 * @param stage The text of `assets/SOMA_template_rig.usda`.
 */
export function readHumanSomaRig(stage: string): IHumanSomaRig {
  /** The bracketed value of the first attribute of this name after `from`. */
  function value(name: string, from: number): string {
    const at: number = stage.indexOf(`${name} = [`, from);
    if (at < 0) throw new Error(`The SOMA rig lacks ${name}.`);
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
    value("uniform token[] joints", skeletonAt),
  );
  const bind: number[] = numbers(
    value("uniform matrix4d[] bindTransforms", skeletonAt),
  );
  if (bind.length !== 16 * paths.length)
    throw new Error("SOMA joints and bind transforms differ in count.");
  return {
    joints: paths.map((path: string, i: number): IHumanSomaRig.IJoint => ({
      name: path.slice(path.lastIndexOf("/") + 1),
      position: [bind[16 * i + 12]!, bind[16 * i + 13]!, bind[16 * i + 14]!],
    })),
  };
}
