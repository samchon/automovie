import { nclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieSoundAbsorption,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmSoundRoom } from "../index";

function pt(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

describe("AutoMovieFilmSoundRoom.faces", (): void => {
  test("converts faces across unrelated shapes and axes with openings, holes and unmeasured materials", (): void => {
    const surfaces: Record<string, IAutoMovieSoundAbsorption> = {
      concrete: { bands: [{ hz: 250, absorption: 0.02 }, { hz: 1000, absorption: 0.04 }] },
      glass: { bands: [{ hz: 250, absorption: 0.12 }, { hz: 1000, absorption: 0.04 }] },
      timber: { bands: [{ hz: 500, absorption: 0.1 }, { hz: 2000, absorption: 0.2 }] },
    };

    const faces: IAutoMovieEnvironmentRoomFace[] = [
      // Horizontal floor on Y = 0 with a triangular pillar hole.
      {
        id: "floor",
        kind: "floor",
        outline: [pt(0, 0, 0), pt(6, 0, 0), pt(6, 0, 5), pt(0, 0, 5)],
        holes: [[pt(2, 0, 2), pt(3, 0, 2), pt(2, 0, 3)]],
        openings: [],
        normal: pt(0, 1, 0),
        material: "concrete",
        behind: null,
      },
      // Slanted wall along Z = 5 with a partially glazed window and an open doorway.
      {
        id: "northWall",
        kind: "wall",
        outline: [pt(0, 0, 5), pt(6, 0, 5), pt(6, 3, 5), pt(0, 3, 5)],
        holes: [],
        openings: [
          {
            id: "window",
            outline: [pt(1, 1, 5), pt(3, 1, 5), pt(3, 2, 5), pt(1, 2, 5)],
            to: null,
            placement: "win",
            fill: [{ material: "glass", area: 1 }, { material: "timber", area: 0.5 }],
          },
          {
            id: "arch",
            outline: [pt(4, 0, 5), pt(5, 0, 5), pt(5, 2, 5), pt(4, 2, 5)],
            to: "corridor",
            placement: null,
            fill: [],
          },
        ],
        normal: pt(0, 0, -1),
        material: "unknownMaterial" as unknown as IAutoMovieEnvironmentRoomFace["material"],
        behind: null,
      },
    ];

    const converted = AutoMovieFilmSoundRoom.faces(
      faces,
      (material) => surfaces[material as string] ?? null,
    );
    assert.equal(converted.length, 2);

    // Floor retains concrete absorption and turns its hole into an open (absorption 1) patch.
    assert.deepEqual(converted[0]!.absorption, surfaces.concrete);
    assert.equal(converted[0]!.patches?.length, 1);
    assert.ok(converted[0]!.patches![0]!.absorption!.bands.every(({ absorption }) => absorption === 1));

    // Unmeasured wall material resolves to null absorption; window blends glass (0.5), timber (0.25) and open (0.25).
    assert.equal(converted[1]!.absorption, null);
    const [win, arch] = converted[1]!.patches!;
    assert.deepEqual(win!.absorption!.bands.map(({ hz }) => hz), [250, 500, 1000, 2000]);
    // At 500 Hz: glass log-interpolates halfway between 250 (0.12) and 1000 (0.04) = 0.08; timber = 0.10; open = 1.0.
    // Weighted mean: 0.5 * 0.08 + 0.25 * 0.10 + 0.25 * 1.0 = 0.315.
    assert.ok(nclose(win!.absorption!.bands[1]!.absorption, 0.315, 1e-12));
    assert.ok(arch!.absorption!.bands.every(({ absorption }) => absorption === 1));
  });
});
