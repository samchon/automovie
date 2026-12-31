import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IFrameScene } from "../frame-reading/IFrameScene";
import { prepareSolidOwners } from "./prepareSolidOwners";

/** Both sweep paths need the same links, irrespective of the order of pairs. */
export function visitSolidLinks(
  solids: AutoMovieKinematicsStatementMeasuring.ISolids,
  bodies: IFrameScene["bodies"],
  add: (body: number, link: number) => void,
  owner = prepareSolidOwners(solids),
  numbers?: readonly number[],
): void {
  const visit = (solid: number): void => {
    const body = owner(solid);
    if (body < 0) return;
    const link = solid - solids.first[body]!;
    if (link >= 0 && link < bodies[body]!.rig.links.length) add(body, link);
  };
  for (const index of numbers ?? solids.pairs.keys()) {
    const { pair } = solids.pairs[index]!;
    visit(pair.a);
    visit(pair.b);
  }
}
