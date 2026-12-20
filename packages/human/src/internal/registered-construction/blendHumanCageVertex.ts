import type { IHumanCageVertex } from "./IHumanCageVertex";

// A physical seam belongs to one chart. Across owners take the nearer
// boundary's address, never an arithmetic mean of unrelated stations.
export function blendHumanCageVertex(a: IHumanCageVertex, b: IHumanCageVertex, t: number): IHumanCageVertex {
  const reference: IHumanCageVertex = t <= 1 / 2 ? a : b;
  const same: boolean = a.owner === b.owner;
  const turn: number = b.phase - a.phase;
  return {
    point: [
      a.point[0] + t * (b.point[0] - a.point[0]),
      a.point[1] + t * (b.point[1] - a.point[1]),
      a.point[2] + t * (b.point[2] - a.point[2]),
    ],
    owner: reference.owner,
    station: same ? a.station + t * (b.station - a.station) : reference.station,
    phase: same ? a.phase + t * Math.atan2(Math.sin(turn), Math.cos(turn)) : reference.phase,
  };
}
