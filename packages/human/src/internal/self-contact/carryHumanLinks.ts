import { humanBoneForm } from "../skin-rig/humanBoneForm";

/**
 * Name the link for which each link of a person counts where skin meets skin.
 *
 * It is the nearest one from the link upwards that has a bone inside. A lid, a part of the tongue
 * or a part of a limb that spreads its twist has none, so its skin is that of the bone that carries
 * it. A link without any bone above it counts for itself.
 *
 * @param parents The link on which each link hangs, `null` at the root.
 */
export function carryHumanLinks(
  parents: ReadonlyMap<string, string | null>,
): ReadonlyMap<string, string> {
  return new Map(
    [...parents.keys()].map((link): [string, string] => {
      let at: string | null = link;
      while (at !== null && !humanBoneForm(at)) at = parents.get(at) ?? null;
      return [link, at ?? link];
    }),
  );
}
