import assert from "node:assert/strict";
import type {
  IAutoMovieAcousticRequest,
  IAutoMovieAcousticSurface,
} from "@automovie/interface";
import { describe, test } from "vitest";
import { acousticSettings } from "./acousticSettings";

function request(
  overrides: Partial<IAutoMovieAcousticRequest> = {},
): IAutoMovieAcousticRequest {
  return {
    id: "hall-acoustics",
    subject: "space:hall",
    inputRevision: "r7",
    volume: 100,
    surfaces: [{ id: "boundaries", area: 100, absorption: 0.5 }],
    partitions: [{ id: "wall", area: 10, transmissionLoss: 30 }],
    sources: [
      {
        id: "fan",
        position: { x: 0, y: 0, z: 0 },
        soundPower: 80,
        directivity: 1,
      },
    ],
    receivers: [{ id: "desk", position: { x: 1, y: 0, z: 0 } }],
    targets: [
      {
        key: "room.reverberationTime",
        unit: "s",
        value: 0.5,
        comparison: "at-most",
      },
    ],
    ...overrides,
  };
}

describe("acousticSettings", (): void => {
  test("serializes the physical study in fixed field order without the run header", (): void => {
    assert.equal(
      acousticSettings(request()),
      '{"volume":100,' +
        '"surfaces":[{"id":"boundaries","area":100,"absorption":0.5}],' +
        '"partitions":[{"id":"wall","area":10,"transmissionLoss":30}],' +
        '"sources":[{"id":"fan","position":{"x":0,"y":0,"z":0},"soundPower":80,"directivity":1}],' +
        '"receivers":[{"id":"desk","position":{"x":1,"y":0,"z":0}}],' +
        '"targets":[{"key":"room.reverberationTime","unit":"s","value":0.5,"comparison":"at-most"}]}',
    );
    assert.equal(
      acousticSettings(
        request({ id: "lobby-acoustics", subject: "space:lobby", inputRevision: "r8" }),
      ),
      acousticSettings(request()),
      "renaming the run or revising its input revision alone is the same study",
    );
  });

  test("keeps only declared fields, so extra members and member order do not change the study", (): void => {
    const annotated = {
      absorption: 0.5,
      note: "painted plaster",
      area: 100,
      id: "boundaries",
    };
    const surface: IAutoMovieAcousticSurface = annotated;
    assert.equal(
      acousticSettings(request({ surfaces: [surface] })),
      acousticSettings(request()),
    );
  });

  test("changes with every physical field and target it carries", (): void => {
    const base: string = acousticSettings(request());
    const variants: string[] = [
      acousticSettings(request({ volume: 101 })),
      acousticSettings(
        request({ surfaces: [{ id: "boundaries", area: 100, absorption: 0.4 }] }),
      ),
      acousticSettings(
        request({ partitions: [{ id: "wall", area: 10, transmissionLoss: 31 }] }),
      ),
      acousticSettings(
        request({
          sources: [
            {
              id: "fan",
              position: { x: 0, y: 0, z: 0 },
              soundPower: 81,
              directivity: 1,
            },
          ],
        }),
      ),
      acousticSettings(
        request({ receivers: [{ id: "desk", position: { x: 2, y: 0, z: 0 } }] }),
      ),
      acousticSettings(
        request({
          targets: [
            {
              key: "room.reverberationTime",
              unit: "s",
              value: 0.6,
              comparison: "at-most",
            },
          ],
        }),
      ),
    ];
    assert.equal(
      new Set([base, ...variants]).size,
      variants.length + 1,
      "each changed field is a different study",
    );
  });
});
