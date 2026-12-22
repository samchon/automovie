import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanOralCavitySection,
} from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageVertex } from "./IHumanCageVertex";
import { bridgeHumanCage } from "./bridgeHumanCage";
import { capHumanCage } from "./capHumanCage";
import { humanCageSurface } from "./humanCageSurface";

export function loftHumanCageMouth(
  cage: IHumanCage,
  body: IAutoMovieHumanBodyLaw.IDefinition,
  mouth: IAutoMovieHumanOralAnatomy,
): void {
  const upper = humanCageSurface(body, "lip.upper", cage.surfaces);
  const lower = humanCageSurface(body, "lip.lower", cage.surfaces);
  const host: number[] = cage.loops.get("mouth")!;
  // Clockwise in the registered face, starting at the upper midpoint.
  // Reflection happens only at mesh publication. A single sample at
  // each cheilion belongs to both arcs.
  const count: number = host.length;
  const border: number[] = [];
  const crest: number[] = [];
  const wet: number[] = [];
  for (let i = 0; i < count; ++i) {
    const clock: number = 2 * Math.PI * i / count;
    const z: number = -mouth.width * Math.sin(clock);
    const top: boolean = i <= count / 4 || i >= 3 * count / 4;
    const lip = top ? upper : lower;
    const arc: number = top ? 0 : Math.PI;
    const outer: IHumanCageVertex = lip.at(z, arc);
    const front: IHumanCageVertex = lip.at(z, Math.PI / 2);
    const inner: IHumanCageVertex = lip.at(z, Math.PI - arc);
    // The exposed port uses the head's transverse phase, not a lip's
    // local conic phase. Its sign follows the post-reflection host rim.
    const phase: number = Math.atan2(-z, inner.point[0] - body.head.source.massPart.axis.at(inner.point[1]).origin[0]);
    border.push(cage.vertices.push(outer) - 1);
    crest.push(cage.vertices.push(front) - 1);
    wet.push(cage.vertices.push({
      point: inner.point, owner: body.head.face, station: inner.point[1], phase,
    }) - 1);
  }
  bridgeHumanCage(cage, host, border);
  bridgeHumanCage(cage, border, crest, true);
  bridgeHumanCage(cage, crest, wet, true);
  cage.loops.set("lip.vermilion", border);
  cage.loops.set("lip.wet", wet);
  // Registered oral sections are coronal ellipses. Their lateral sweep
  // is a quadratic recession behind the midsagittal section.
  let previous: number[] = wet;
  const sections: IAutoMovieHumanOralCavitySection[] = [mouth.vestibule, ...mouth.cavity];
  for (const section of sections) {
    const ring: number[] = wet.map((_, i) => {
      const clock: number = 2 * Math.PI * i / count;
      const side: number = Math.sin(clock);
      const up: number = Math.cos(clock);
      const point: AutoMovieVector3Tuple = [
        section.x - section.sweep * side ** 2,
        section.y + up * (up > 0 ? section.up : section.down),
        -section.width * side,
      ];
      return cage.vertices.push({ owner: "mouth.sac", point, station: section.x - mouth.pharynx[0],
        phase: Math.PI / 2 - clock }) - 1;
    });
    if (previous === wet) {
      const band: number[] = wet.map((id, i) => {
        const a: IHumanCageVertex = cage.vertices[id]!;
        const b: IHumanCageVertex = cage.vertices[ring[i]!]!;
        // Carry the labial mucosa posteriorly across the lip thickness at the
        // wet-line height before flaring vertically into the oral vestibule,
        // keeping the interior band behind both outer vermilion borders.
        const point: AutoMovieVector3Tuple = [
          a.point[0] + 0.75 * (b.point[0] - a.point[0]),
          a.point[1],
          a.point[2] + 0.75 * (b.point[2] - a.point[2]),
        ];
        return cage.vertices.push({ owner: "band.mouth", point,
          station: a.point[0] - point[0], phase: 2 * Math.PI * i / count }) - 1;
      });
      bridgeHumanCage(cage, wet, band, true);
      previous = band;
    }
    bridgeHumanCage(cage, previous, ring, true);
    previous = ring;
  }
  capHumanCage(cage, previous, { owner: "mouth.sac", point: [...mouth.pharynx, 0], station: 0, phase: 0 });
}
