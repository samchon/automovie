import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { lawLeaders } from "../articulated-rig/lawLeaders";
import { readTie } from "./readTie";

/** The law of each joint that a pose of a published model sets from others, the first where a rig binds one twice. */
export function statedLaws(
  joints: IAutoMovieModelProducts["joints"], rig: IAutoMovieModelProducts["statedRig"],
): readonly IJointLaw[] {
  const single: ReadonlySet<string> = new Set(
    joints.flatMap(({ id, axes }) => (axes.length === 1 ? [id] : [])),
  );
  const laws: Map<string, IJointLaw> = new Map();
  for (const coupling of rig?.couplings ?? []) {
    const law: IJointLaw | undefined = readTie(coupling)?.law;
    if (
      law &&
      !laws.has(law.id) &&
      [law.id, ...lawLeaders(law)].every((id) => single.has(id))
    )
      laws.set(law.id, coupling.type === "table"
        ? { ...law, terms: [{ type: "table", id: coupling.leader.of, table: coupling.rows, stay: true }] }
        : law);
  }
  return [...laws.values()];
}
