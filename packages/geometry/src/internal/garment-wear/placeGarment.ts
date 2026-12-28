import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGarmentRing } from "./IGarmentRing";
import { frameGarmentPart } from "./frameGarmentPart";
import { prepareGarmentPlacement } from "./prepareGarmentPlacement";

/**
 * Stand every flat piece at its declared place. GarmentCode's bodies all face
 * `+Z`, so a placement is stated toward the wearer's left, up and front. One within a
 * part stands in the frame of that part instead.
 *
 * @param left Unit level vector toward the wearer's left.
 * @param rings The parts of the wearer. A piece within a part that is not among them stands in the garment's frame.
 * @returns World `XYZ` triples per draw vertex.
 */
export function placeGarment(
  topology: Pick<IAutoMovieGarmentTopology, "flat" | "panels">,
  placements: IAutoMovieGarmentCut["placements"],
  at: IAutoMovieVector3,
  left: IAutoMovieVector3,
  rings?: ReadonlyMap<string, IGarmentRing>,
): Float64Array {
  const own: IGarmentRing.IFrame = {
    origin: at,
    side: left,
    along: { x: 0, y: 1, z: 0 },
    front: { x: -left.z, y: 0, z: left.x },
  };
  const prepared: Map<
    string,
    {
      readonly frame: IGarmentRing.IFrame;
      readonly placement: ReturnType<typeof prepareGarmentPlacement>;
    }
  > = new Map();
  for (const [id, placement] of Object.entries(placements)) {
    const { around, within } = placement;
    const ring: IGarmentRing | undefined = within && around !== undefined
      ? rings?.get(around)
      : undefined;
    prepared.set(id, {
      frame: ring ? frameGarmentPart(ring) : own,
      placement: prepareGarmentPlacement(placement),
    });
  }
  const positions: Float64Array = new Float64Array(3 * topology.flat.length);
  for (let i: number = 0; i < topology.flat.length; ++i) {
    const { x, y } = topology.flat[i]!;
    const id: string = topology.panels[i]!;
    const { frame: { origin, side, along, front }, placement: p } = prepared.get(id)!;
    const dx: number = x - p.pivotX;
    const dy: number = y - p.pivotY;
    const across: number = dx * p.cy;
    const out: number = -dx * p.sy;
    const upLocal: number = dy * p.cp - out * p.sp;
    const aside: number = p.tx + across * p.cr - upLocal * p.sr;
    const up: number = p.ty + across * p.sr + upLocal * p.cr;
    const before: number = p.tz + dy * p.sp + out * p.cp;
    const base: number = 3 * i;
    positions[base] =
      origin.x + aside * side.x + up * along.x + before * front.x;
    positions[base + 1] =
      origin.y + aside * side.y + up * along.y + before * front.y;
    positions[base + 2] =
      origin.z + aside * side.z + up * along.z + before * front.z;
  }
  return positions;
}
