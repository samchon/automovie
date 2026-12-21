import type {
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import type { IHumanCage } from "./IHumanCage";
import type { IHumanCagePort } from "./IHumanCagePort";
import type { IHumanCageVertex } from "./IHumanCageVertex";
import { branchHumanCage } from "./branchHumanCage";
import { bridgeHumanCage } from "./bridgeHumanCage";
import { capHumanCage } from "./capHumanCage";
import { humanCageInterval } from "./humanCageInterval";
import { humanCageSurface } from "./humanCageSurface";
import { loftHumanCage } from "./loftHumanCage";
import { loftHumanCageEye } from "./loftHumanCageEye";
import { loftHumanCageMouth } from "./loftHumanCageMouth";

export function loftHumanCageHead(
  cage: IHumanCage,
  body: IAutoMovieHumanBodyLaw.IDefinition,
  trunk: number[],
  lids: readonly IAutoMovieHumanEyelid.IColumns[],
  mouth: IAutoMovieHumanOralAnatomy,
): NonNullable<IPrepareHumanSkinOptions["lidMargins"]> {
  const head = humanCageSurface(body, body.head.face, cage.surfaces);
  const plan = body.head.source.plan;
  const join: number = body.prepared.neckConnection.boundary.y;
  const neck: number[] = humanCageInterval(join, plan.menton, 8);
  const small: number[][] = loftHumanCage(cage, neck.slice(0, -2), 16, head.at);
  bridgeHumanCage(cage, trunk, small[0]!, true);
  cage.loops.set("neck", small[0]!);
  const middle: number[] = loftHumanCage(cage, [neck.at(-2)!], 32, head.at)[0]!;
  bridgeHumanCage(cage, small.at(-1)!, middle, true);

  // The anterior wall is a sheet with separate ports. Anchor each row
  // to a facial landmark, keeping the upper vault outside the lid band.
  const nasal: number = (plan.tip + plan.eye) / 2;
  const brow: number = plan.eye + (plan.eye - nasal);
  const levels: number[] = [
    ...humanCageInterval(plan.menton, plan.stomion, 6),
    ...humanCageInterval(plan.stomion, plan.subnasale, 6).slice(1),
    ...humanCageInterval(plan.subnasale, plan.tip, 4).slice(1),
    ...humanCageInterval(plan.tip, nasal, 4).slice(1),
    ...humanCageInterval(nasal, plan.eye, 4).slice(1),
    ...humanCageInterval(plan.eye, brow, 4).slice(1),
    ...humanCageInterval(brow, plan.vertex, 16).slice(1, -1),
  ];
  const alarRow: number = levels.indexOf(plan.subnasale);
  let alarEnd: number = levels.indexOf(plan.tip);
  const nasalRow: number = levels.indexOf(nasal);
  const alas = {
    left: humanCageSurface(body, "nose.ala.left", cage.surfaces),
    right: humanCageSurface(body, "nose.ala.right", cage.surfaces),
  };
  let alaMaxY: number = -Infinity;
  for (const side of ["left", "right"] as const) {
    const ala = alas[side];
    for (const s of [ala.start, (ala.start + ala.end) / 2, ala.end])
      for (const ph of [-Math.PI / 2, 0, Math.PI / 2]) {
        const y: number = ala.at(s, ph).point[1];
        if (y > alaMaxY) alaMaxY = y;
      }
  }
  // Keep the alar port tall enough to enclose tall male alae (e.g. m1) so
  // nose.base never pokes above the port rim into head.mass.
  while (alarEnd + 1 < nasalRow && levels[alarEnd]! < alaMaxY) ++alarEnd;
  const ports: IHumanCagePort[] = [
    { name: "mouth", row: levels.indexOf(plan.stomion) - 3, height: 6, column: -5, width: 10 },
    { name: "alar", row: alarRow, height: alarEnd - alarRow, column: -3, width: 6 },
  ];
  const ears: Record<"left" | "right", { surface: ReturnType<typeof humanCageSurface>; start: number }> = {
    left: resolveEar("left"),
    right: resolveEar("right"),
  };
  function resolveEar(side: "left" | "right"): { surface: ReturnType<typeof humanCageSurface>; start: number } {
    const surface = humanCageSurface(body, `auricle.${side}`, cage.surfaces);
    const feature = body.head.source.parts.find((entry) => entry.feature.part === surface.part)?.feature;
    return { surface, start: feature?.contact ?? surface.start };
  }
  for (const side of ["left", "right"] as const) {
    ports.push({ name: `eye.${side}`, row: levels.indexOf(nasal), height: 8,
      column: side === "left" ? 1 : -9, width: 8 });
    // Place each auricle port directly around the ear's actual contact loop
    // in the head's (height, phase) chart so the bridge slopes cleanly outward
    // without stretching across the cheek or tucking under the skull rim.
    const ear = ears[side];
    const center: number = side === "left" ? Math.PI / 2 : -Math.PI / 2;
    let minY: number = Infinity;
    let maxY: number = -Infinity;
    let minPhase: number = Infinity;
    let maxPhase: number = -Infinity;
    for (let k = 0; k < 32; ++k) {
      const point = ear.surface.at(ear.start, 2 * Math.PI * k / 32).point;
      const origin = head.part.axis.at(point[1]).origin;
      const raw: number = Math.atan2(point[2] - origin[2], point[0] - origin[0]);
      const phase: number = center + Math.atan2(Math.sin(raw - center), Math.cos(raw - center));
      if (point[1] < minY) minY = point[1];
      if (point[1] > maxY) maxY = point[1];
      if (phase < minPhase) minPhase = phase;
      if (phase > maxPhase) maxPhase = phase;
    }
    let rowStart: number = 1;
    for (let r = 1; r < levels.length - 3; ++r) {
      if (levels[r]! <= minY - 1) rowStart = r;
    }
    let rowEnd: number = levels.length - 2;
    for (let r = levels.length - 2; r > rowStart + 1; --r) {
      if (levels[r]! >= maxY + 1) rowEnd = r;
    }
    let colStart: number = Math.floor(minPhase * 64 / (2 * Math.PI) - 0.15);
    let colEnd: number = Math.ceil(maxPhase * 64 / (2 * Math.PI) + 0.15);
    if (side === "left") colStart = Math.max(colStart, 10);
    else colEnd = Math.min(colEnd, -10);
    ports.push({
      name: `auricle.${side}`,
      row: rowStart,
      height: Math.max(2, rowEnd - rowStart),
      column: colStart,
      width: Math.max(2, colEnd - colStart),
    });
  }
  const nose = humanCageSurface(body, "nose", cage.surfaces);
  const lobule = humanCageSurface(body, "nose.lobule", cage.surfaces);
  const tipLevel: number = levels[alarEnd]!;
  const rows: number[][] = loftHumanCage(cage, levels, 64, (y, phase) => {
    const base: IHumanCageVertex = head.at(y, phase);
    // The nasal bridge occupies the medial strip between the eyes. Keep its
    // sagittal guide, extend smoothly onto the lateral nasal walls (|offset|<=2),
    // and compensate Catmull-Clark limit shrinkage along the dorsal ridge.
    if (y < tipLevel || y >= nose.end || Math.cos(phase) <= 0) return base;
    const offset: number = Math.round(Math.atan2(Math.sin(phase), Math.cos(phase)) * 64 / (2 * Math.PI));
    if (Math.abs(offset) > 2) return base;
    if (y === tipLevel && offset === 0) {
      const tip: IHumanCageVertex = lobule.at(lobule.end, 0);
      const lift: number = 0.35 * Math.max(0, tip.point[0] - base.point[0]);
      return { ...tip, point: [tip.point[0] + lift, tip.point[1], tip.point[2]] };
    }
    const nosePhase: number = offset === 0 ? 0
      : Math.sign(offset) * (Math.abs(offset) === 1 ? Math.PI / 4 : 3 * Math.PI / 8);
    const guide: IHumanCageVertex = nose.at(y, nosePhase);
    if (guide.point[0] <= base.point[0]) return base;
    if (offset === 0) {
      const lift: number = 0.2 * (guide.point[0] - base.point[0]);
      return { ...guide, point: [guide.point[0] + lift, guide.point[1], guide.point[2]] };
    }
    return guide;
  }, ports);
  bridgeHumanCage(cage, middle, rows[0]!, true);
  cage.loops.set("scalp", rows[levels.indexOf(brow)]!);
  capHumanCage(cage, rows.at(-1)!, head.at(plan.vertex, 0), head.at);

  const margins: Record<string, NonNullable<IPrepareHumanSkinOptions["lidMargins"]>[string]> = {};
  for (const lid of lids)
    margins[lid.name] = loftHumanCageEye(cage, head, lid, plan.eye);
  loftHumanCageMouth(cage, body, mouth);
  const apertures: number[][] = [];
  const base: number[] = [];
  for (const side of ["left", "right"] as const) {
    const { surface: ear, start: earStart } = ears[side];
    const shell: number[][] = loftHumanCage(cage,
      humanCageInterval(earStart, ear.end, 24).slice(0, -1), 32, ear.at);
    bridgeHumanCage(cage, cage.loops.get(ear.part.name)!, shell[0]!);
    capHumanCage(cage, shell.at(-1)!, ear.at(ear.end, 0), ear.at);

    const name: string = `nose.nostril.${side}`;
    const passage = humanCageSurface(body, name, cage.surfaces);
    const feature = body.head.source.parts.find((entry) => entry.feature.part === passage.part)?.feature;
    if (!feature) throw new RangeError(`Missing nostril attachment for ${name}`);
    const lining: number[][] = loftHumanCage(cage,
      humanCageInterval(feature.contact, passage.end, 4).slice(0, -1), 8, passage.at);
    capHumanCage(cage, lining.at(-1)!, passage.at(passage.end, 0));
    cage.loops.set(name, lining[0]!);
    apertures.push(lining[0]!);

    // Trace the posterior and anterior outlines of the transverse ala
    // through alare. Left runs posterior->lateral->anterior and mirrored
    // right runs anterior->lateral->posterior so both halves join into one
    // simple closed loop around the nostril pair without twisting.
    const ala = alas[side];
    const quarter: number = lining[0]!.length / 2;
    const stations: number[] = humanCageInterval(ala.start, ala.end, quarter);
    for (let j = 1; j < 2 * quarter; ++j) {
      const phase: number = Math.sign(j - quarter) * Math.PI / 2;
      const station: number = stations[Math.min(j, 2 * quarter - j)]!;
      base.push(cage.vertices.push(ala.at(station, phase)) - 1);
    }
  }
  cage.loops.set("nose.base", base);
  bridgeHumanCage(cage, cage.loops.get("alar")!, base);
  bridgeHumanCage(cage, base, branchHumanCage(cage, apertures, false));
  return margins;
}
