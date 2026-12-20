import {
  AutoMovieGeometrySolidTrim,
  AutoMovieGeometrySolidVector as V,
  AutoMovieGeometryViewCurves,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyelid,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_EYELID_SAMPLES } from "../head/eyelid/HUMAN_EYELID_SAMPLES";
import { HUMAN_EYELID_SURFACE_ROWS } from "../head/eyelid/HUMAN_EYELID_SURFACE_ROWS";
import { appendHumanOrbitalPocket } from "../head/eyelid/appendHumanOrbitalPocket";
import { supportHumanOrbitalBand } from "../head/eyelid/supportHumanOrbitalBand";
import { humanEyelidProfilePrepareProfile } from "../head/eyelid-profile/humanEyelidProfilePrepareProfile";
import { humanHeadMassPartFrontReading } from "../head/head-mass-part/humanHeadMassPartFrontReading";
import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import type { IHumanCage } from "./IHumanCage";
import { bridgeHumanCage } from "./bridgeHumanCage";
import { capHumanCage } from "./capHumanCage";
import type { humanCageSurface } from "./humanCageSurface";
import { loftHumanCage } from "./loftHumanCage";

export function loftHumanCageEye(
  cage: IHumanCage,
  host: ReturnType<typeof humanCageSurface>,
  opening: IAutoMovieHumanEyelid.IColumns,
  height: number,
): NonNullable<IPrepareHumanSkinOptions["lidMargins"]>[string] {
  // Give each directed canthal arc one trim interval's worth of
  // controls. Preserve the two endpoints even on unequal arcs.
  const pitch: number = AutoMovieGeometrySolidTrim.DENSITY;
  const size: number = opening.columns.length;
  const indices: number[] = [];
  for (const [a, b] of [[opening.medial, opening.lateral], [opening.lateral, opening.medial]] as const) {
    const length: number = (size + b - a) % size;
    if (length < pitch) throw new RangeError("Unresolved canthal arc");
    for (let i = 0; i < pitch; ++i) indices.push((a + Math.round(i * length / pitch)) % size);
  }
  const lid: IAutoMovieHumanEyelid.IColumns = {
    ...opening, medial: 0, lateral: pitch,
    columns: indices.map((i) => opening.columns[i]!),
    reaches: indices.map((i) => opening.reaches[i]!),
  };
  const curves = AutoMovieGeometryViewCurves.create(host.part);
  const fullness: Map<IAutoMovieViewPart.IOutline, IAutoMovieViewOutline.IOutline> = new Map();
  const profile = humanEyelidProfilePrepareProfile(lid.globe, "contact");
  const columns: AutoMovieVector3Tuple[][] = lid.columns.map((sample, i) => {
    const width: number = lid.reaches[i]!;
    const y: number = sample.contact[1] + width * sample.outward[1];
    const z: number = sample.contact[2] + width * sample.outward[2];
    const x: number = humanHeadMassPartFrontReading(host.part, y, z, curves, fullness).forward;
    const origin: AutoMovieVector3Tuple = host.part.axis.at(y).origin;
    const jet = host.surface.jet(y, Math.atan2(z - origin[2], x - origin[0]));
    if (!jet.success) throw new RangeError("Missing orbital wall derivative");
    // Pull the projected outward ray back through the wall's first jet,
    // as in finishHumanOrbitalTrim. The chart station is world height.
    const { u, v } = jet.value;
    const s: number = sample.outward[1] / u[1];
    const t: number = (sample.outward[2] - s * u[2]) / v[2];
    return [[x, y, z], ...profile(sample, width, { x: x - lid.globe.centre[0], k: s * u[0] + t * v[0] })];
  });
  supportHumanOrbitalBand(lid.globe, columns, HUMAN_EYELID_SURFACE_ROWS.length);
  const contact: number = columns[0]!.length - 1;
  const anterior: number = HUMAN_EYELID_SURFACE_ROWS.length + 2;
  const steps: number = 4 * Math.ceil(HUMAN_EYELID_SAMPLES / (4 * pitch));
  const tip: AutoMovieVector3Tuple = appendHumanOrbitalPocket(lid,
    [lid.globe.centre[0], height, lid.globe.centre[2]], columns, steps);
  const end: number = columns[0]!.length;
  const stations: number[] = [0];
  for (let row = 1; row <= end; ++row) {
    let advance: number = 0;
    for (const column of columns) advance += V.distance(column[row - 1]!, row === end ? tip : column[row]!);
    stations.push(stations[row - 1]! + advance / columns.length);
  }
  const rings: number[][] = loftHumanCage(cage, stations.slice(0, end), columns.length, (station, phase) => {
    const index: number = Math.round(phase * columns.length / (2 * Math.PI));
    return { owner: lid.name, station, phase: lid.columns[index]!.phase,
      point: columns[index]![stations.indexOf(station)]! };
  });
  bridgeHumanCage(cage, cage.loops.get(lid.name)!, rings[0]!);
  capHumanCage(cage, rings.at(-1)!, { point: tip, owner: lid.name, station: stations[end]!, phase: 0 });
  cage.loops.set(`${lid.name}.anterior`, rings[anterior]!);
  cage.loops.set(`${lid.name}.posterior`, rings[contact]!);
  return { anterior: stations[anterior]!, posterior: stations[contact]! };
}
