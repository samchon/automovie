import { prepareHumanProbeWall } from "../../conic/AutoMovieHumanEmptyProbeWalls";
import type { IHumanProbeWall } from "../../conic/AutoMovieHumanEmptyProbeWalls";
import type { AutoMovieHumanEmptyProbes } from "../../../generation/AutoMovieHumanEmptyProbes";

import type { IProbe } from "./IProbe";
import { middle } from "./middle";
import { split } from "./split";
import { reflect } from "./reflect";
import { betweenWalls } from "./betweenWalls";

type IListing = AutoMovieHumanEmptyProbes.IListing;

export function list(listing: IListing): IProbe[] {
  const probes: IProbe[] = [];
  for (const cutter of listing.cutters) {
    const probe: IProbe = middle(
      cutter.family.name,
      cutter.cut(cutter.family),
    );
    probes.push(probe);
    if (cutter.mirrored) probes.push(reflect(probe));
  }
  probes.push(
    split(
      "legs",
      { family: listing.leg, reflected: false },
      { family: listing.leg, reflected: true },
    ),
  );
  const fingers: IProbe[] = [];
  const walls: IHumanProbeWall[] =
    listing.fingers.length < 2
      ? []
      : listing.fingers.map(prepareHumanProbeWall);
  for (let k: number = 0; k + 1 < walls.length; ++k) {
    const a: IHumanProbeWall = walls[k]!;
    const b: IHumanProbeWall = walls[k + 1]!;
    fingers.push(
      betweenWalls(
        `${a.family.name}-${b.family.name.split(".").at(-1)}`,
        a,
        b,
      ),
    );
  }
  probes.push(...fingers, ...fingers.map(reflect));
  return probes;
}
