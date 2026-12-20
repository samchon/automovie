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
  const head = humanCageSurface(body, body.head.face);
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
  const ports: IHumanCagePort[] = [
    { name: "mouth", row: levels.indexOf(plan.stomion) - 3, height: 6, column: -5, width: 10 },
    { name: "alar", row: levels.indexOf(plan.subnasale), height: 4, column: -3, width: 6 },
  ];
  for (const side of ["left", "right"] as const) {
    ports.push({ name: `eye.${side}`, row: levels.indexOf(nasal), height: 8,
      column: side === "left" ? 1 : -9, width: 8 });
    ports.push({ name: `auricle.${side}`, row: levels.indexOf(plan.tip), height: 8,
      column: (side === "left" ? 16 : -16) - 2, width: 4 });
  }
  const nose = humanCageSurface(body, "nose");
  const lobule = humanCageSurface(body, "nose.lobule");
  const rows: number[][] = loftHumanCage(cage, levels, 64, (y, phase) => {
    const base: IHumanCageVertex = head.at(y, phase);
    // The nasal bridge occupies the medial strip between the eyes.
    // Keep its sagittal guide and use the original dorsal quadrants.
    if (y < plan.tip || y >= nose.end || Math.cos(phase) <= 0) return base;
    const offset: number = Math.round(Math.atan2(Math.sin(phase), Math.cos(phase)) * 64 / (2 * Math.PI));
    if (Math.abs(offset) > 1) return base;
    if (y === plan.tip && offset === 0) return lobule.at(lobule.end, 0);
    const guide: IHumanCageVertex = nose.at(y, offset * Math.PI / 4);
    return guide.point[0] > base.point[0] ? guide : base;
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
    const ear = humanCageSurface(body, `auricle.${side}`);
    const shell: number[][] = loftHumanCage(cage,
      humanCageInterval(ear.start, ear.end, 24).slice(0, -1), 32, ear.at);
    bridgeHumanCage(cage, cage.loops.get(ear.part.name)!, shell[0]!);
    capHumanCage(cage, shell.at(-1)!, ear.at(ear.end, 0), ear.at);

    const name: string = `nose.nostril.${side}`;
    const passage = humanCageSurface(body, name);
    const feature = body.head.source.parts.find((entry) => entry.feature.part === passage.part)?.feature;
    if (!feature) throw new RangeError(`Missing nostril attachment for ${name}`);
    const lining: number[][] = loftHumanCage(cage,
      humanCageInterval(feature.contact, passage.end, 4).slice(0, -1), 8, passage.at);
    capHumanCage(cage, lining.at(-1)!, passage.at(passage.end, 0));
    cage.loops.set(name, lining[0]!);
    apertures.push(lining[0]!);

    // Trace the posterior and anterior outlines of the transverse ala
    // through alare. Each side owns half the perimeter of the joined
    // nostril pair. The buried sagittal pole is outside the visible rim.
    const ala = humanCageSurface(body, `nose.ala.${side}`);
    const sign: number = side === "left" ? 1 : -1;
    const quarter: number = lining[0]!.length / 2;
    const stations: number[] = humanCageInterval(ala.start, ala.end, quarter);
    for (let j = 1; j < 2 * quarter; ++j) {
      const phase: number = sign * Math.sign(j - quarter) * Math.PI / 2;
      const station: number = stations[Math.min(j, 2 * quarter - j)]!;
      base.push(cage.vertices.push(ala.at(station, phase)) - 1);
    }
  }
  cage.loops.set("nose.base", base);
  bridgeHumanCage(cage, cage.loops.get("alar")!, base);
  bridgeHumanCage(cage, base, branchHumanCage(cage, apertures, false));
  return margins;
}
