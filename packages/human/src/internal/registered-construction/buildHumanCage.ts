import type {
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import type { IHumanCage } from "./IHumanCage";
import type { IHumanCagePort } from "./IHumanCagePort";
import { branchHumanCage } from "./branchHumanCage";
import { bridgeHumanCage } from "./bridgeHumanCage";
import { capHumanCage } from "./capHumanCage";
import { humanCageInterval } from "./humanCageInterval";
import { humanCageStations } from "./humanCageStations";
import { humanCageSurface } from "./humanCageSurface";
import { loftHumanCage } from "./loftHumanCage";
import { loftHumanCageHead } from "./loftHumanCageHead";
import { loftHumanCageLimb } from "./loftHumanCageLimb";
import { orientHumanCage } from "./orientHumanCage";

export function buildHumanCage(
  body: IAutoMovieHumanBodyLaw.IDefinition,
  openings: IAutoMovieHumanEyelid.IOpenings,
  mouth: IAutoMovieHumanOralAnatomy,
): IHumanCage & Pick<IPrepareHumanSkinOptions, "lidMargins"> {
  const cage: IHumanCage = { vertices: [], faces: [], loops: new Map(), tapes: new Map() };
  const trunk = humanCageSurface(body, "trunk");
  const marks = body.standing.trunk!;
  const anatomy = body.prepared.params.body.anatomy;
  const join: number = body.prepared.neckConnection.boundary.y;
  // The shared neck connection ends the exposed torso before its buried
  // support dome. The first complete pelvis ring stands above the crotch.
  const heights: number[] = humanCageStations([
    (marks.crotch + marks.buttock) / 2, marks.buttock, (marks.buttock + marks.waist) / 2,
    marks.waist, marks.fold, marks.bust, marks.axilla, join,
  ], 8);
  heights.pop();
  const ports: IHumanCagePort[] = [];
  for (const side of ["left", "right"] as const) {
    const sign: number = side === "left" ? 1 : -1;
    ports.push({ name: `shoulder.${side}`, row: heights.indexOf(marks.axilla),
      column: sign * 8 - 2, width: 4, height: 4 });
    if (body.lane.sourceParts.has(`breast.${side}`))
      ports.push({ name: `breast.${side}`, row: heights.indexOf(marks.fold),
        column: sign * 3 - 2, width: 4, height: 12 });
  }
  const ribs: number[][] = loftHumanCage(cage, heights, 32, trunk.at, ports);
  for (const [site, y, target] of [
    ["hip", marks.buttock, anatomy.hipCircumference],
    ["highHip", (marks.buttock + marks.waist) / 2, anatomy.highHipCircumference],
    ["waist", marks.waist, anatomy.waistCircumference],
    ["underbust", marks.fold, anatomy.underbustCircumference],
    ["chest", marks.bust, anatomy.chestCircumference],
  ] as const) {
    const ring: number[] = ribs[heights.indexOf(y)]!;
    if (target === undefined) continue;
    if (!ring.includes(-1)) cage.loops.set(site, ring);
    cage.tapes.set(site, {
      target, frame: trunk.part.axis.at(y), controls: ring.filter((id) => id >= 0), horizontal: true,
    });
  }
  const thighs: number[][] = [];
  for (const side of ["left", "right"] as const) {
    const name: string = `breast.${side}`;
    if (cage.loops.has(name)) {
      const surface = humanCageSurface(body, name);
      const sections: number[][] = loftHumanCage(cage,
        humanCageInterval(surface.site("footprint"), surface.end, 8).slice(0, -1), 32, surface.at);
      bridgeHumanCage(cage, cage.loops.get(name)!, sections[0]!);
      capHumanCage(cage, sections.at(-1)!, surface.at(surface.end, 0));
      cage.tapes.get("chest")!.controls.push(...sections.flat());
    }
    loftHumanCageLimb(cage, body, side, true);
    thighs.push(loftHumanCageLimb(cage, body, side, false));
  }
  const pelvis: number[] = branchHumanCage(cage, thighs, true);
  cage.loops.set("pelvis", pelvis);
  bridgeHumanCage(cage, ribs[0]!, pelvis);
  const lidMargins = loftHumanCageHead(cage, body, ribs.at(-1)!, openings, mouth);
  orientHumanCage(cage);
  return { ...cage, lidMargins };
}
