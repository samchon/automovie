import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { couplingCoordinates } from "../least-work/couplingCoordinates";
import { coordinateUnknowns } from "../staging-reading/coordinateUnknowns";
import { prepareWays } from "../staging-reading/prepareWays";
import type { IRigTie } from "./IRigTie";

/**
 * List what the rig of a body ties without a statement: its couplings, a range that
 * another coordinate narrows, the three coordinates of a ball, and a surface that lies on
 * another one in every pose.
 *
 * Parts that stay apart or inside each other are pairs of solids. The solve of every part reads
 * those that come near, as it does for the shared clearance, so they join no parts.
 *
 * @param roots The numbering of the unknowns, by `numberUnknowns`.
 */
export function rigTies(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  body: number,
  ways: ReturnType<typeof prepareWays> = prepareWays(staging, roots, []),
  includeConstants: boolean = false,
): readonly IRigTie[] {
  const { rig }: { readonly rig: IAutoMovieResolvedRig } = staging.bodies[body]!;
  const ties: IRigTie[] = [];
  for (const coupling of rig.couplings) {
    if (coupling.type === "sum") add(AutoMovieGeometryRigRoomOperations.coordinatesOf(coupling), true);
    // The one that frees may stay where it is, so nothing has to move with the locked one.
    else if (coupling.type === "latch")
      add([coupling.locked, coupling.by], false);
    else if (coupling.type === "loop")
      ties.push({
        by: "coupling",
        unknowns: wayBetween([coupling.a.link, coupling.b.link]),
        reads: couplingCoordinates(rig, coupling).map((one) => roots[body]! + 1 + one),
        moves: true,
      });
    else if (coupling.type === "swing")
      add([coupling.ball, coupling.ball + 1, coupling.follower], true);
    else add([coupling.leader, coupling.follower], true);
  }
  rig.coordinates.forEach(({ by }, coordinate: number): void => {
    if (by !== null) add([coordinate, by.coordinate], false, "range");
  });
  for (const { first, count } of rig.links)
    if (count === 3 && rig.coordinates[first]!.motion === "swing-x")
      add([first, first + 1, first + 2], false, "ball");
  for (const relation of rig.rig.relations ?? []) {
    if (relation.type !== "covered") continue;
    const links: readonly number[] = rig.sites.filter(
      ({ id, link }): boolean => link >= 0 && (id === relation.of || id === relation.on),
    ).map(({ link }): number => link);
    const unknowns = wayBetween(links);
    ties.push({ by: "surface", reads: unknowns, unknowns, moves: false });
  }
  return ties.filter(
    ({ unknowns, reads }): boolean => unknowns.length > 1 || (includeConstants && reads.length > 1),
  );

  function add(
    coordinates: ArrayLike<number>,
    moves: boolean,
    by: IRigTie["by"] = "coupling",
  ): void {
    ties.push({
      by,
      reads: Array.from(coordinates, (one) => roots[body]! + 1 + one),
      unknowns: coordinateUnknowns(staging, roots, {
        body,
        coordinates: Int32Array.from(coordinates),
        shares: null,
      }),
      moves,
    });
  }

  function wayBetween(links: readonly number[]): readonly number[] {
    const ends = links.map((link: number) => ({ body, link, target: false }));
    return Array.from(
      ways({ compared: [{ ends, unknowns: [], world: false }], moved: null, lets: "none" }).reads,
    );
  }
}
