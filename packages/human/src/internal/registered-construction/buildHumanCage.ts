import type {
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import type { IHumanCage } from "./IHumanCage";
import type { IHumanCagePort } from "./IHumanCagePort";
import { branchHumanCage } from "./branchHumanCage";
import { bridgeHumanCagePelvis } from "./bridgeHumanCagePelvis";
import { humanCageStations } from "./humanCageStations";
import { humanCageTapeSupport } from "./humanCageTapeSupport";
import { humanCageSurface } from "./humanCageSurface";
import { loftHumanCage } from "./loftHumanCage";
import { loftHumanCageChest } from "./loftHumanCageChest";
import { loftHumanCageHead } from "./loftHumanCageHead";
import { loftHumanCageLimb } from "./loftHumanCageLimb";
import { orientHumanCage } from "./orientHumanCage";

export function buildHumanCage(
  body: IAutoMovieHumanBodyLaw.IDefinition,
  lids: readonly IAutoMovieHumanEyelid.IColumns[],
  mouth: IAutoMovieHumanOralAnatomy,
): IHumanCage & Pick<IPrepareHumanSkinOptions, "lidMargins"> {
  const cage: IHumanCage = {
    vertices: [],
    faces: [],
    loops: new Map(),
    tapes: new Map(),
    surfaces: new Map(),
  };
  const trunk = humanCageSurface(body, "trunk", cage.surfaces);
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
    marks.waist, marks.fold, marks.bust, marks.axilla,
  ], 8);
  // The upper rim of the arm port lies at the acromion. Dividing the
  // whole axilla-to-neck run uniformly leaves a strip of the deltoid
  // on the torso above the port when the neck is close to the shoulder.
  const shoulder = body.prepared.trunk!.sections.has("acromion")
    ? trunk.site("acromion") : body.standing.trunk!.shoulder[1];
  heights.push(...humanCageStations([marks.axilla, shoulder, join], 4).slice(1));
  heights.pop();
  const ports: IHumanCagePort[] = [];
  for (const side of ["left", "right"] as const) {
    const sign: number = side === "left" ? 1 : -1;
    ports.push({ name: `shoulder.${side}`, row: heights.indexOf(marks.axilla),
      column: sign * 8 - 2, width: 4, height: 4 });
    if (body.lane.sourceParts.has(`breast.${side}`)) {
      // Retain the transverse pitch through the superior footprint.
      // The last two rows reduce back to the host at the shoulder.
      const row = heights.indexOf(marks.fold);
      ports.push({ name: `breast.${side}`, row,
        column: sign * 3 - 2, width: 4, height: heights.indexOf(shoulder) - row });
    }
  }
  const ribs: number[][] = loftHumanCage(cage, heights, 32, trunk.at, ports);
  const seat = heights.indexOf(marks.buttock);
  const highHip = heights.indexOf(marks.highHip);
  const waist = heights.indexOf(marks.waist);
  // Intervening pelvic rows are functions of the three fitted outlines.
  // Only their independent controls participate in the tape solve.
  const rows = [ribs[seat]!, ribs[highHip]!, ...ribs.slice(waist)];
  const levels = [marks.buttock, marks.highHip, ...heights.slice(waist)];
  const thighs: number[][] = [];
  for (const side of ["left", "right"] as const) {
    const name = `breast.${side}`;
    const rim = cage.loops.get(name);
    if (rim) {
      const start = cage.vertices.length;
      loftHumanCageChest(cage, trunk, humanCageSurface(body, name, cage.surfaces), rim, ribs);
      for (let id = start; id < cage.vertices.length; ++id) {
        rows.push([id]);
        levels.push(cage.vertices[id]!.point[1]);
      }
    }
    loftHumanCageLimb(cage, body, side, trunk);
    thighs.push(loftHumanCageLimb(cage, body, side));
  }
  cage.hip = {
    rows: ribs.slice(seat, waist + 1),
    middle: highHip - seat,
  };
  const tapes = [
    ["hip", marks.buttock, anatomy.hipCircumference],
    ["highHip", marks.highHip, anatomy.highHipCircumference],
    ["waist", marks.waist, anatomy.waistCircumference],
    ["underbust", marks.fold, anatomy.underbustCircumference],
    ["chest", marks.bust, anatomy.chestCircumference],
  ] as const;
  const landmarks = [...tapes.map(([, y]) => y), marks.axilla];
  for (const [site, y, target] of tapes) {
    const ring: number[] = ribs[heights.indexOf(y)]!;
    if (target === undefined) continue;
    if (!ring.includes(-1)) cage.loops.set(site, ring);
    cage.tapes.set(site, {
      target, frame: trunk.part.axis.at(y), horizontal: true,
      ...humanCageTapeSupport(rows, levels, landmarks, y),
    });
  }
  const pelvis: number[] = branchHumanCage(cage, thighs, true, body.prepared.body!.trunk.views.perineum);
  cage.loops.set("pelvis", pelvis);
  bridgeHumanCagePelvis(cage, ribs.slice(0, seat + 1), pelvis);
  const lidMargins = loftHumanCageHead(cage, body, ribs.at(-1)!, lids, mouth);
  orientHumanCage(cage);
  return { ...cage, lidMargins };
}
