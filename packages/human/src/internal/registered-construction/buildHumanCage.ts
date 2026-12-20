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
  lids: readonly IAutoMovieHumanEyelid.IColumns[],
  mouth: IAutoMovieHumanOralAnatomy,
): IHumanCage & Pick<IPrepareHumanSkinOptions, "lidMargins"> {
  const cage: IHumanCage = { vertices: [], faces: [], loops: new Map(), tapes: new Map() };
  const trunk = humanCageSurface(body, "trunk");
  // Read named planes from the same loft that supplies the vertices.
  // An arm whose axilla has no separate trunk knot retains its arm landmark.
  const marks = {
    crotch: body.prepared.body!.trunk.views.perineum.y,
    buttock: trunk.site("buttock"),
    highHip: trunk.site("topHip"),
    waist: trunk.site("waist"),
    fold: trunk.site("underbust"),
    bust: trunk.site("chest"),
    axilla: body.prepared.trunk!.sections.has("axilla")
      ? trunk.site("axilla") : body.standing.trunk!.axilla,
  };
  const anatomy = body.prepared.params.body.anatomy;
  const join: number = body.prepared.neckConnection.boundary.y;
  // The shared neck connection ends the exposed torso before its buried
  // support dome. The first complete pelvis ring stands above the crotch.
  const heights: number[] = humanCageStations([
    (marks.crotch + marks.buttock) / 2, marks.buttock, marks.highHip,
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
    ["highHip", marks.highHip, anatomy.highHipCircumference],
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
      const start: number = cage.vertices.length;
      const sections: number[][] = loftHumanCage(cage,
        humanCageInterval(surface.site("footprint"), surface.end, 8).slice(0, -1), 32, surface.at);
      bridgeHumanCage(cage, cage.loops.get(name)!, sections[0]!);
      capHumanCage(cage, sections.at(-1)!, surface.at(surface.end, 0), surface.at);
      const chest = cage.tapes.get("chest");
      if (chest)
        for (let id = start; id < cage.vertices.length; ++id) chest.controls.push(id);
    }
    loftHumanCageLimb(cage, body, side, trunk);
    thighs.push(loftHumanCageLimb(cage, body, side));
  }
  const pelvis: number[] = branchHumanCage(cage, thighs, true);
  cage.loops.set("pelvis", pelvis);
  bridgeHumanCage(cage, ribs[0]!, pelvis);
  const lidMargins = loftHumanCageHead(cage, body, ribs.at(-1)!, lids, mouth);
  orientHumanCage(cage);
  return { ...cage, lidMargins };
}
