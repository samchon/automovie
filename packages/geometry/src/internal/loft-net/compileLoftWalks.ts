import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSkinNet } from "./ILoftSkinNet";

/** Keep the ordered operations that read a vertex's neighbours, shared by equal lists of occurrences. */
export function compileLoftWalks(
  tree: ILoftComposition,
  starts: Uint32Array,
  near: Int32Array,
) {
  const programs: ILoftSkinNet.IWalk[] = [];
  const known: Map<string, number> = new Map();
  const program = new Uint32Array(starts.length - 1);
  for (let id = 0; id < program.length; ++id) {
    const parts = near.subarray(starts[id]!, starts[id + 1]!);
    const key = parts.join();
    let index = known.get(key);
    if (index === undefined) {
      const slots = new Map<number, number>();
      parts.forEach((part, i) => slots.set(part, i));
      let occurrence = 0;
      let blend = 0;
      const visit = (node: ILoftComposition): ILoftSkinNet.IWalk | null => {
        if (node.type === "part") return slots.get(occurrence++) ?? null;
        const radius = blend++;
        const children = node.children.map(visit);
        const present = children.filter((child) => child !== null);
        if (!present.length) return null;
        const cut = node.type === "difference" && children[0] === null;
        if (present.length === 1 && !cut) return present[0]!;
        return { type: node.type, radius, cut, children: present };
      };
      index = programs.push(visit(tree)!) - 1;
      known.set(key, index);
    }
    program[id] = index;
  }
  return { program, programs };
}
