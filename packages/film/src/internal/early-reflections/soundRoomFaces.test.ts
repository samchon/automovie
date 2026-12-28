import type {
  AutoMovieModelMaterial,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieSoundAbsorption,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { soundRoomFaces } from "./soundRoomFaces";

describe("soundRoomFaces", (): void => {
  test("precomputes band logarithms and walks sorted centres linearly with exact log-frequency interpolation", (): void => {
    let hzReads: number = 0;
    function band(hz: number, absorption: number): IAutoMovieSoundAbsorption.IBand {
      return {
        get hz(): number {
          ++hzReads;
          return hz;
        },
        absorption,
      };
    }
    const glass: IAutoMovieSoundAbsorption = {
      bands: [band(125, 0.35), band(500, 0.18), band(2000, 0.07), band(8000, 0.04)],
    };
    const wood: IAutoMovieSoundAbsorption = {
      bands: [band(250, 0.15), band(1000, 0.1), band(4000, 0.06)],
    };
    const face: IAutoMovieEnvironmentRoomFace = {
      id: "wall",
      kind: "wall",
      normal: { x: 0, y: 0, z: 1 },
      behind: null,
      outline: [
        { x: 0, y: 0, z: 0 },
        { x: 4, y: 0, z: 0 },
        { x: 4, y: 3, z: 0 },
        { x: 0, y: 3, z: 0 },
      ],
      material: { id: "plaster" } as unknown as AutoMovieModelMaterial,
      holes: [],
      openings: [
        {
          id: "window",
          to: null,
          placement: null,
          outline: [
            { x: 0, y: 0, z: 0 },
            { x: 2, y: 0, z: 0 },
            { x: 2, y: 2, z: 0 },
            { x: 0, y: 2, z: 0 },
          ],
          fill: [
            { material: { id: "glass" } as unknown as AutoMovieModelMaterial, area: 2 },
            { material: { id: "wood" } as unknown as AutoMovieModelMaterial, area: 1 },
          ],
        },
      ],
    };
    const result = soundRoomFaces([face], (material) => {
      const id = (material as unknown as { id: string }).id;
      if (id === "glass") return glass;
      if (id === "wood") return wood;
      return { bands: [{ hz: 1000, absorption: 0.1 }] };
    });
    const opening = result[0]!.patches![0]!.absorption!;
    assert.deepEqual(
      opening.bands.map((b) => b.hz),
      [125, 250, 500, 1000, 2000, 4000, 8000],
    );
    // At 250 Hz (geometric midpoint of 125 and 500 Hz for glass):
    // glass = 0.5*(0.35 + 0.18) = 0.265, wood = 0.15, open(area 1/4) = 1.
    // Weighted = 0.5*0.265 + 0.25*0.15 + 0.25*1 = 0.42.
    const at250 = opening.bands.find((b) => b.hz === 250)!;
    assert.ok(Math.abs(at250.absorption - 0.42) < 1e-12, `at250=${at250.absorption}`);
    // Each band's hz is read strictly once across both materials (4 + 3 = 7).
    assert.equal(hzReads, 7);

    // Positive control: raising wood absorption at 250 Hz raises the averaged opening band.
    const louderWood: IAutoMovieSoundAbsorption = {
      bands: [{ hz: 250, absorption: 0.95 }, { hz: 1000, absorption: 0.1 }, { hz: 4000, absorption: 0.06 }],
    };
    const updated = soundRoomFaces([face], (material) => {
      const id = (material as unknown as { id: string }).id;
      if (id === "glass") return glass;
      if (id === "wood") return louderWood;
      return { bands: [{ hz: 1000, absorption: 0.1 }] };
    });
    const updated250 = updated[0]!.patches![0]!.absorption!.bands.find((b) => b.hz === 250)!;
    assert.ok(Math.abs(updated250.absorption - (0.42 + 0.25 * 0.8)) < 1e-12);
  });
});
