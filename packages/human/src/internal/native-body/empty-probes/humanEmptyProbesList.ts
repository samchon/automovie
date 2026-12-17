import type { AutoMovieHumanEmptyProbes } from "../../../generation/anatomy/AutoMovieHumanEmptyProbes";
import type { IHumanProbeWall } from "../../conic/empty-probe-walls/IHumanProbeWall";
import { prepareHumanProbeWall } from "../../conic/empty-probe-walls/prepareHumanProbeWall";
import { humanEmptyProbesBetweenWalls } from "./humanEmptyProbesBetweenWalls";
import { humanEmptyProbesMiddle } from "./humanEmptyProbesMiddle";
import { humanEmptyProbesReflect } from "./humanEmptyProbesReflect";
import { humanEmptyProbesSplit } from "./humanEmptyProbesSplit";

/**
 * Every empty probe of a person: one per cutter and side it is mirrored to,
 * one between the legs, and one between each pair of adjacent fingers on each
 * hand.
 *
 * @param listing The person's cutters, leg and fingers.
 * @returns The probes, cutters first, then the legs, then the fingers of the
 *   stored hand and of its twin.
 */
export function humanEmptyProbesList(
  listing: IListing,
): AutoMovieHumanEmptyProbes.IProbe[] {
  const probes: AutoMovieHumanEmptyProbes.IProbe[] = [];
  for (const cutter of listing.cutters) {
    const probe: AutoMovieHumanEmptyProbes.IProbe = humanEmptyProbesMiddle(
      cutter.family.name,
      cutter.cut(cutter.family),
    );
    probes.push(probe);
    if (cutter.mirrored) probes.push(humanEmptyProbesReflect(probe));
  }
  probes.push(
    humanEmptyProbesSplit(
      "legs",
      { family: listing.leg, reflected: false },
      { family: listing.leg, reflected: true },
    ),
  );
  const fingers: AutoMovieHumanEmptyProbes.IProbe[] = [];
  const walls: IHumanProbeWall[] =
    listing.fingers.length < 2
      ? []
      : listing.fingers.map(prepareHumanProbeWall);
  for (let k: number = 0; k + 1 < walls.length; ++k) {
    const a: IHumanProbeWall = walls[k]!;
    const b: IHumanProbeWall = walls[k + 1]!;
    fingers.push(
      humanEmptyProbesBetweenWalls(
        `${a.family.name}-${b.family.name.split(".").at(-1)}`,
        a,
        b,
      ),
    );
  }
  probes.push(...fingers, ...fingers.map(humanEmptyProbesReflect));
  return probes;
}

type IListing = AutoMovieHumanEmptyProbes.IListing;
