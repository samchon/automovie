import type {
  IAutoMovieSummarizeCompiledSlotChunks,
  IAutoMovieVector3,
} from "@automovie/interface";

export function summarizeCompiledSlotChunks(
  count: number,
  chunkSize: number,
  position: (slot: number) => IAutoMovieVector3,
): IAutoMovieSummarizeCompiledSlotChunks.IResult {
  let wMinX: number = Infinity;
  let wMinY: number = Infinity;
  let wMinZ: number = Infinity;
  let wMaxX: number = -Infinity;
  let wMaxY: number = -Infinity;
  let wMaxZ: number = -Infinity;
  let wCx: number = 0;
  let wCy: number = 0;
  let wCz: number = 0;
  let wSeen: number = 0;
  const chunks: IAutoMovieSummarizeCompiledSlotChunks.IResultChunk[] = [];
  for (let start: number = 0; start < count; start += chunkSize) {
    const size: number = Math.min(chunkSize, count - start);
    let cMinX: number = Infinity;
    let cMinY: number = Infinity;
    let cMinZ: number = Infinity;
    let cMaxX: number = -Infinity;
    let cMaxY: number = -Infinity;
    let cMaxZ: number = -Infinity;
    let cCx: number = 0;
    let cCy: number = 0;
    let cCz: number = 0;
    let cSeen: number = 0;
    const end: number = start + size;
    for (let slot: number = start; slot < end; ++slot) {
      const point: IAutoMovieVector3 = position(slot);
      const px: number = point.x;
      const py: number = point.y;
      const pz: number = point.z;
      if (px < cMinX) cMinX = px;
      if (py < cMinY) cMinY = py;
      if (pz < cMinZ) cMinZ = pz;
      if (px > cMaxX) cMaxX = px;
      if (py > cMaxY) cMaxY = py;
      if (pz > cMaxZ) cMaxZ = pz;
      ++cSeen;
      const cPrev: number = (cSeen - 1) / cSeen;
      cCx = cCx * cPrev + px / cSeen;
      cCy = cCy * cPrev + py / cSeen;
      cCz = cCz * cPrev + pz / cSeen;

      if (px < wMinX) wMinX = px;
      if (py < wMinY) wMinY = py;
      if (pz < wMinZ) wMinZ = pz;
      if (px > wMaxX) wMaxX = px;
      if (py > wMaxY) wMaxY = py;
      if (pz > wMaxZ) wMaxZ = pz;
      ++wSeen;
      const wPrev: number = (wSeen - 1) / wSeen;
      wCx = wCx * wPrev + px / wSeen;
      wCy = wCy * wPrev + py / wSeen;
      wCz = wCz * wPrev + pz / wSeen;
    }
    chunks.push({
      index: chunks.length,
      start,
      count: size,
      bounds: {
        min: { x: cMinX, y: cMinY, z: cMinZ },
        max: { x: cMaxX, y: cMaxY, z: cMaxZ },
      },
      centroid: { x: cCx, y: cCy, z: cCz },
    });
  }
  return {
    chunks,
    summary: {
      bounds: {
        min: { x: wMinX, y: wMinY, z: wMinZ },
        max: { x: wMaxX, y: wMaxY, z: wMaxZ },
      },
      centroid: { x: wCx, y: wCy, z: wCz },
    },
  };
}
