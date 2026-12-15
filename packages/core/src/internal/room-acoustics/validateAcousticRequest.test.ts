import assert from "node:assert/strict";
import type {
  IAutoMovieAcousticReceiver,
  IAutoMovieAcousticRequest,
  IAutoMovieConstraintError,
} from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieCoreAnalysisMaxSamples } from "../../analysis/AutoMovieCoreAnalysisMaxSamples";
import { validateAcousticRequest } from "./validateAcousticRequest";

function request(
  overrides: Partial<IAutoMovieAcousticRequest> = {},
): IAutoMovieAcousticRequest {
  return {
    id: "hall-acoustics",
    subject: "space:hall",
    inputRevision: "r7",
    volume: 100,
    surfaces: [{ id: "boundaries", area: 100, absorption: 0.5 }],
    partitions: [
      { id: "wall", area: 10, transmissionLoss: 30 },
      { id: "door", area: 1, transmissionLoss: 10 },
    ],
    sources: [
      {
        id: "fan",
        position: { x: 0, y: 0, z: 0 },
        soundPower: 80,
        directivity: 0.24 * Math.PI,
      },
    ],
    receivers: [{ id: "desk", position: { x: 1, y: 0, z: 0 } }],
    targets: [],
    ...overrides,
  };
}

function receivers(count: number): IAutoMovieAcousticReceiver[] {
  return Array.from(
    { length: count },
    (_: unknown, index: number): IAutoMovieAcousticReceiver => ({
      id: `r${index}`,
      position: { x: index + 1, y: 0, z: 0 },
    }),
  );
}

function located(
  errors: readonly IAutoMovieConstraintError[],
): [string, string][] {
  return errors.map((error: IAutoMovieConstraintError): [string, string] => [
    error.path,
    error.kind,
  ]);
}

function refusal(
  overrides: Partial<IAutoMovieAcousticRequest>,
): [string, string, string] {
  const errors: IAutoMovieConstraintError[] =
    validateAcousticRequest(request(overrides));
  assert.equal(errors.length, 1, "each malformed field is refused alone");
  return [errors[0]!.path, errors[0]!.kind, errors[0]!.reason];
}

describe("validateAcousticRequest", (): void => {
  test("admits a declared hall and every closed boundary of its ranges", (): void => {
    assert.deepEqual(validateAcousticRequest(request()), []);
    assert.deepEqual(
      validateAcousticRequest(
        request({
          surfaces: [
            { id: "glass", area: 10, absorption: 0 },
            { id: "foam", area: 10, absorption: 1 },
          ],
          partitions: [{ id: "opening", area: 1, transmissionLoss: 0 }],
        }),
      ),
      [],
      "absorption 0 and 1 and a lossless partition are inside their ranges",
    );
    assert.deepEqual(
      validateAcousticRequest(
        request({ partitions: [], sources: [], receivers: [] }),
      ),
      [],
      "a study may declare no partition, source or receiver; the analysis gaps those metrics instead",
    );
    assert.deepEqual(
      validateAcousticRequest(
        request({ receivers: receivers(AutoMovieCoreAnalysisMaxSamples) }),
      ),
      [],
      "exactly the sample limit of receivers is admitted",
    );
  });

  test("refuses each malformed field at its own path, kind and reason", (): void => {
    const source = {
      id: "s",
      position: { x: 0, y: 0, z: 0 },
      soundPower: 80,
      directivity: 1,
    };
    const target = {
      key: "room.reverberationTime",
      unit: "s",
      value: 1,
      comparison: "at-most" as const,
    };
    assert.deepEqual(
      [
        refusal({ subject: " " }),
        refusal({ inputRevision: "" }),
        refusal({ volume: 0 }),
        refusal({ surfaces: [] }),
        refusal({
          surfaces: [
            { id: "s", area: 1, absorption: 0.5 },
            { id: "s", area: 1, absorption: 0.5 },
          ],
        }),
        refusal({ surfaces: [{ id: "s", area: 0, absorption: 0.5 }] }),
        refusal({ surfaces: [{ id: "s", area: 1, absorption: -0.1 }] }),
        refusal({ surfaces: [{ id: "s", area: 1, absorption: 1.2 }] }),
        refusal({
          partitions: [
            { id: "p", area: 1, transmissionLoss: 30 },
            { id: "p", area: 1, transmissionLoss: 30 },
          ],
        }),
        refusal({ partitions: [{ id: "p", area: -1, transmissionLoss: 30 }] }),
        refusal({ partitions: [{ id: "p", area: 1, transmissionLoss: -3 }] }),
        refusal({ sources: [source, { ...source, position: { x: 2, y: 0, z: 0 } }] }),
        refusal({ sources: [{ ...source, directivity: 0 }] }),
        refusal({
          receivers: [
            { id: "r", position: { x: 1, y: 0, z: 0 } },
            { id: "r", position: { x: 2, y: 0, z: 0 } },
          ],
        }),
        refusal({ receivers: receivers(AutoMovieCoreAnalysisMaxSamples + 1) }),
        refusal({ targets: [{ ...target, key: " " }] }),
        refusal({ targets: [{ ...target, unit: "" }] }),
        refusal({ targets: [target, { ...target, value: 2 }] }),
      ],
      [
        ["$input.request.subject", "type", "an acoustic study must state a non-blank subject"],
        ["$input.request.inputRevision", "type", "an acoustic study must state a non-blank input revision"],
        ["$input.request.volume", "range", "a room volume must be above zero, but was 0"],
        ["$input.request.surfaces", "type", "an acoustic study needs at least one absorbing surface"],
        ["$input.request.surfaces[1].id", "type", 'acoustic surface "s" is declared twice'],
        ["$input.request.surfaces[0].area", "range", 'acoustic surface "s" area must be above zero, but was 0'],
        ["$input.request.surfaces[0].absorption", "range", 'acoustic surface "s" absorption must be a fraction within [0, 1], but was -0.1'],
        ["$input.request.surfaces[0].absorption", "range", 'acoustic surface "s" absorption must be a fraction within [0, 1], but was 1.2'],
        ["$input.request.partitions[1].id", "type", 'acoustic partition "p" is declared twice'],
        ["$input.request.partitions[0].area", "range", 'acoustic partition "p" area must be above zero, but was -1'],
        ["$input.request.partitions[0].transmissionLoss", "range", 'acoustic partition "p" transmission loss must be at or above zero, but was -3'],
        ["$input.request.sources[1].id", "type", 'acoustic source "s" is declared twice'],
        ["$input.request.sources[0].directivity", "range", 'acoustic source "s" directivity must be above zero, but was 0'],
        ["$input.request.receivers[1].id", "type", 'acoustic receiver "r" is declared twice'],
        ["$input.request.receivers", "range", "an acoustic study carries one sample per receiver and may not exceed 4096, but had 4097"],
        ["$input.request.targets[0].key", "type", "an analysis target must name a non-blank metric key"],
        ["$input.request.targets[0].unit", "type", 'analysis target "room.reverberationTime" must state the unit its value is in'],
        ["$input.request.targets[1].key", "type", 'analysis target "room.reverberationTime" is declared more than once'],
      ],
    );
  });

  test("reports every fault of one request in field order", (): void => {
    assert.deepEqual(
      located(
        validateAcousticRequest(
          request({
            subject: "",
            volume: -1,
            surfaces: [
              { id: "s", area: -1, absorption: 2 },
              { id: "s", area: 1, absorption: 0.5 },
            ],
            partitions: [{ id: "p", area: 0, transmissionLoss: -1 }],
            sources: [
              {
                id: "fan",
                position: { x: 0, y: 0, z: 0 },
                soundPower: 80,
                directivity: -1,
              },
            ],
            targets: [{ key: "", unit: "", value: 1, comparison: "at-most" }],
          }),
        ),
      ),
      [
        ["$input.request.subject", "type"],
        ["$input.request.volume", "range"],
        ["$input.request.surfaces[1].id", "type"],
        ["$input.request.surfaces[0].area", "range"],
        ["$input.request.surfaces[0].absorption", "range"],
        ["$input.request.partitions[0].area", "range"],
        ["$input.request.partitions[0].transmissionLoss", "range"],
        ["$input.request.sources[0].directivity", "range"],
        ["$input.request.targets[0].key", "type"],
        ["$input.request.targets[0].unit", "type"],
      ],
    );
  });
});
