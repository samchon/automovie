import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyLaw } from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageSurface } from "./IHumanCageSurface";
import { bridgeHumanCage } from "./bridgeHumanCage";
import { bridgeHumanCageShoulder } from "./bridgeHumanCageShoulder";
import { capHumanCage } from "./capHumanCage";
import { humanCageInterval } from "./humanCageInterval";
import { humanCageStations } from "./humanCageStations";
import { humanCageSurface } from "./humanCageSurface";
import { humanCageTapeSupport } from "./humanCageTapeSupport";
import { loftHumanCage } from "./loftHumanCage";
import { loftHumanCageDigits } from "./loftHumanCageDigits";

export function loftHumanCageLimb(
  cage: IHumanCage,
  body: IAutoMovieHumanBodyLaw.IDefinition,
  side: "left" | "right",
  trunk?: IHumanCageSurface,
): number[] {
  const arm: boolean = trunk !== undefined;
  const name: string = `${arm ? "arm" : "leg"}.${side}`;
  const source: ReturnType<typeof humanCageSurface> = humanCageSurface(body, name, cage.surfaces);
  const measures = body.prepared.params.body.anatomy;
  const sites: string[] = arm ? ["deltoid", "biceps", "elbow", "forearm", "wrist"]
    : ["thigh", "lowerThigh", "knee", "calf", "ankle"];
  const targets: (number | undefined)[] = arm
    ? [undefined, measures.upperArmCircumference, measures.elbowCircumference,
      measures.forearmCircumference, measures.wristCircumference]
    : [measures.thighCircumference, measures.lowerThighCircumference, measures.kneeCircumference,
      measures.calfCircumference, measures.ankleCircumference];
  // #5387 fixes sixteen phases. A quarter turn supplies the four
  // longitudinal intervals between consecutive measured rings.
  const levels = sites.map(source.site);
  const stations: number[] = humanCageStations(levels, 16 / 4);
  const rings: number[][] = loftHumanCage(cage, stations, 16, source.at);
  for (const [i, site] of sites.entries()) {
    const key: string = `${name}.${site}`;
    cage.loops.set(key, rings[i * (16 / 4)]!);
    if (targets[i] === undefined) continue;
    const frame = source.part.axis.at(levels[i]!);
    if (!arm && i === 0) {
      // The two thigh sections already meet under the saddle. Expanding
      // about the femur pushes each inner wall through the opposite leg.
      // Scale in the same plane about its medial support instead.
      const sign = Math.sign(frame.origin[2]);
      const medial = rings[0]!.reduce((a, b) =>
        sign * cage.vertices[a]!.point[2] < sign * cage.vertices[b]!.point[2] ? a : b);
      cage.tapes.set(key, {
        target: targets[i]!, frame: { ...frame, origin: cage.vertices[medial]!.point },
        horizontal: false, ...humanCageTapeSupport(rings, stations, levels, levels[i]!),
      });
    } else cage.tapes.set(key, {
      target: targets[i]!, frame, horizontal: false, controls: rings[i * (16 / 4)]!,
    });
  }
  if (trunk) {
    bridgeHumanCageShoulder(cage, trunk.surface, source.surface, cage.loops.get(`shoulder.${side}`)!, rings[0]!, trunk.part);
    const wrist: number = stations.at(-1)!;
    const palm: number[] = humanCageInterval(wrist, source.site("knuckles"), 8).slice(1);
    // Centre the web over the metacarpal shaft. The buried base would
    // leave the distal palm across the emerging thumb.
    const centres = body.hands[side].thumb.centres;
    const thumb: AutoMovieVector3Tuple = V.scale(V.add(centres[0]!, centres[1]!), 0.5);
    // Cut the radial side in this hand's own frame. A mirrored hand
    // need not put the metacarpal at the same chart phase.
    let best: number = Infinity;
    let column: number = 0;
    let row: number = 0;
    for (let r = 2; r < palm.length - 2; ++r) {
      const frame = source.part.axis.at(palm[r]!);
      const offset: AutoMovieVector3Tuple = V.sub(thumb, frame.origin);
      const distance: number = V.norm(offset);
      if (distance < best) {
        best = distance;
        row = r;
        column = Math.round(20 * Math.atan2(V.dot(offset, frame.v), V.dot(offset, frame.u)) / (2 * Math.PI));
      }
    }
    const hand: number[][] = loftHumanCage(cage, palm, 20, source.at, [
      { name: `thumb.port.${side}`, row: row - 1, column: column - 1, width: 2, height: 2 },
    ]);
    bridgeHumanCage(cage, rings.at(-1)!, hand[0]!, true);
    loftHumanCageDigits(cage, body, side, hand.at(-1)!, source);
  } else {
    const foot: ReturnType<typeof humanCageSurface> = humanCageSurface(body, `foot.${side}`, cage.surfaces);
    const back: number = foot.site("ankle posterior contact");
    const front: number = foot.site("ankle anterior contact");
    const ball: number = foot.site("ball");
    // Stop the forefoot rim behind the most posterior exposed toe root
    // (the fifth metatarsal lies proximal to the first) so the toe web
    // advances monotonically forward without folding back through the foot.
    let minToeRootX: number | undefined;
    for (const number of [1, 2, 3, 4, 5]) {
      const toe = humanCageSurface(body, `toe.${side}.${number}`, cage.surfaces);
      const firstSite = toe.part.side.positive.knots.find(
        (k) => k.site.startsWith("shaft ") || k.site.startsWith("joint ") || k.site === "end",
      );
      if (firstSite !== undefined) {
        const x: number = toe.at(firstSite.station, 0).point[0];
        if (minToeRootX === undefined || x < minToeRootX) minToeRootX = x;
      }
    }
    const ballX: number = foot.at(ball, 0).point[0];
    const forefoot: number = minToeRootX !== undefined && ballX > minToeRootX - 6
      ? Math.max(front + 10, ball - (ballX - (minToeRootX - 6)))
      : ball;
    const rows: number[] = [
      ...humanCageInterval(foot.start, back, 4).slice(1),
      ...humanCageInterval(back, front, 4).slice(1),
      ...humanCageInterval(front, forefoot, 8).slice(1),
    ];
    const port: string = `ankle.port.${side}`;
    const sole: number[][] = loftHumanCage(cage, rows, 20, foot.at, [
      { name: port, row: rows.indexOf(back), column: -2, height: 4, width: 4 },
    ]);
    capHumanCage(cage, sole[0]!, foot.at(foot.start, 0), foot.at);
    bridgeHumanCage(cage, rings.at(-1)!, cage.loops.get(port)!);
    loftHumanCageDigits(cage, body, side, sole.at(-1)!);
  }
  return rings[0]!;
}
