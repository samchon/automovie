import { AutoMovieEnginePopulationRuntime } from "@automovie/engine";
import type {
  IAutoMovieInstanceSetPlacement,
  IAutoMovieInstanceSlot,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createInstanceVariationPlacement as crowd } from "../../../../tooling/test-runner/src/support/engine/createInstanceVariationPlacement";
import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

const LEGACY_KEYS: readonly string[] = [
  "facingDeg",
  "model",
  "node",
  "palette",
  "position",
  "scale",
  "slot",
  "traits",
];

/**
 * Legacy omission and each enhanced feature preserve their admitted output
 * shape; explicit members select the declared prototype and refuse an
 * unavailable identity.
 *
 * Scenarios:
 *
 * 1. Each enhanced declaration adds the four contract fields beside the legacy
 *    eight.
 * 2. An explicit prototype resolves the named model; its adjacent missing name
 *    refuses.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the actual member regenerator and compares its complete own-key population for legacy omission and each enhanced declaration, then observes explicit prototype model selection and the missing-id refusal.
 * @evidence contracts/development/testing.md#independent-expectations Literal legacy eight keys and four extended keys supply the exact shape oracle independently; literal short-body and missing-name error define prototype outcomes. Key-set checks do not establish all extended field values, which their transform/visibility/distribution units own.
 * @evidence contracts/development/common.md#meaningful-documentation Legacy and enhanced records expose the expected fields. An explicit prototype resolves its cited model, while the neighbouring missing name refuses.
 */
export function test_engine_instance_slot_variation(): void {
  const table: ReturnType<typeof crowd> = crowd({
    prototypes: [
      { id: "default", model: "body", weight: 1 },
      { id: "tall", model: "tall-body", weight: 2 },
      { id: "short", model: "short-body", weight: 1 },
    ],
  });
  // 1. Legacy and enhanced shapes.
  const legacy: IAutoMovieInstanceSlot =
    AutoMovieEnginePopulationRuntime.prepareInstanceSlot(crowd())(0);
  const enhanced: Array<[string, IAutoMovieInstanceSetPlacement]> = [
    [
      "prototypes",
      crowd({
        prototypes: [{ id: "default", model: "body", weight: 1 }],
      }),
    ],
    [
      "lattice",
      crowd({
        count: 8,
        layout: {
          kind: "lattice",
          rows: 2,
          columns: 2,
          layers: 2,
          spacing: { x: 1, y: 1, z: 1 },
        },
      }),
    ],
    [
      "explicit",
      crowd({
        count: 1,
        layout: {
          kind: "explicit",
          transforms: [
            {
              id: "one",
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
          ],
        },
      }),
    ],
    [
      "scale3",
      crowd({
        variation: {
          ...crowd().variation,
          scale3: { min: { x: 1, y: 1, z: 1 }, max: { x: 2, y: 2, z: 2 } },
        },
      }),
    ],
    [
      "rotationDeg",
      crowd({
        variation: {
          ...crowd().variation,
          rotationDeg: {
            x: { min: 0, max: 0 },
            y: { min: 0, max: 90 },
            z: { min: 0, max: 0 },
          },
        },
      }),
    ],
    [
      "visibleProbability",
      crowd({ variation: { ...crowd().variation, visibleProbability: 0.5 } }),
    ],
  ];
  TestValidator.equals(
    "only a set declaring an enhanced feature carries the enhanced fields",
    namedFacts([
      [
        "legacyKeys",
        (): boolean => keysOf(legacy).join(",") === LEGACY_KEYS.join(","),
      ],
      ...enhanced.map(
        ([name, placement]: [
          string,
          IAutoMovieInstanceSetPlacement,
        ]): readonly [string, () => boolean] =>
          [
            name,
            (): boolean =>
              keysOf(
                AutoMovieEnginePopulationRuntime.prepareInstanceSlot(placement)(
                  0,
                ),
              ).join(",") ===
              [...LEGACY_KEYS, "prototype", "rotation", "scale3", "visible"]
                .sort((left: string, right: string): number =>
                  left < right ? -1 : left > right ? 1 : 0,
                )
                .join(","),
          ] as const,
      ),
    ]),
    {
      legacyKeys: true,
      prototypes: true,
      lattice: true,
      explicit: true,
      scale3: true,
      rotationDeg: true,
      visibleProbability: true,
    },
  );

  // 2. Explicit prototype selection.
  function named(prototype: string): ReturnType<typeof crowd> {
    return crowd({
      count: 1,
      prototypes: table.prototypes,
      layout: {
        kind: "explicit",
        transforms: [
          {
            id: "named",
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
            prototype,
          },
        ],
      },
    });
  }
  const shortAt = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
    named("short"),
  );
  const missingAt = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
    named("ghost"),
  );
  TestValidator.equals(
    "an explicit member selects the prototype it names",
    namedFacts([
      ["named", (): boolean => shortAt(0).model === "short-body"],
      [
        "missing",
        (): boolean =>
          throwsError(
            (): IAutoMovieInstanceSlot => missingAt(0),
            'slot 0 references missing prototype "ghost"',
          ),
      ],
    ]),
    { named: true, missing: true },
  );
}

function keysOf(value: object): string[] {
  return Object.keys(value).sort((left: string, right: string): number =>
    left < right ? -1 : left > right ? 1 : 0,
  );
}
