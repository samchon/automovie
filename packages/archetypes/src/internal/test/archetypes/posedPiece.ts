import type { IAutoMovieModelPublication, IAutoMovieModelReader, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** Read a named piece in model coordinates, including each visible cell of a compound shape. */
export function posedPiece(model: IAutoMovieModelPublication.IRest, reader: IAutoMovieModelReader) {
  const materials = new Map(model.materials.map((material) => [material.id, material]));
  return (name: string, color: string, state: IAutoMovieModelReader.IState = {}): IAutoMovieVector3[] => {
    const points: IAutoMovieVector3[] = [];
    for (const part of model.parts) {
      if (part.name !== name) continue;
      const material = part.material === null ? undefined : materials.get(part.material);
      if (material?.opacity === 0) continue;
      assert.equal(material?.baseColor.hex, color, name);
      const result = reader.read({ type: "mesh", part: part.id, state });
      assert.deepEqual(result.warnings ?? [], []);
      const { positions } = requireArchetypeFixture(result).mesh;
      for (let i = 0; i < positions.length; i += 3)
        points.push({ x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! });
    }
    assert.ok(points.length, name);
    return points;
  };
}
