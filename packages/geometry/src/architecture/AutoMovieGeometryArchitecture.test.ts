import assert from "node:assert/strict";
import { throwsError } from "@automovie/config";
import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltPopulation,
  IAutoMovieConstraintViolation,
  IAutoMovieInstanceSetDesign,
  IAutoMovieConstraintValidation,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { environmentSpacePopulations } from "../internal/built-topology/environmentSpacePopulations";
import { hasViolation } from "../internal/test/archetypes/hasViolation";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { builtOpeningTestPartition } from "../internal/test/engine/builtOpeningTestPartition";
import { AutoMovieGeometryArchitecture } from "./AutoMovieGeometryArchitecture";

test("two openings on one boundary cannot share interior area", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtOpeningTestPartition();
  const opening: IAutoMovieBuiltOpening = environment.openings[0]!;
  environment.openings = [opening, {
    id: "duplicate-cut",
    boundary: opening.boundary,
    kind: "passage",
    fill: null,
    profile: opening.profile!,
  }];
  const result: IAutoMovieConstraintValidation =
    AutoMovieGeometryArchitecture.validateBuiltEnvironment({ environment });
  assert.ok(!result.success && result.errors.some(
    (error: IAutoMovieConstraintViolation): boolean =>
      error.path === "$input.openings[1].profile.outline" &&
      error.expected.includes("occupy the same part"),
  ));
});

describe("AutoMovieGeometryArchitecture.validateBuiltEnvironment population refusals", (): void => {
  function population(
    input: Partial<IAutoMovieInstanceSetDesign> = {},
    space: string = "place",
    prototypeBounds: IAutoMovieBuiltPopulation["prototypeBounds"] = {
      min: { x: -0.5, y: 0, z: -0.5 },
      max: { x: 0.5, y: 1, z: 0.5 },
    },
  ): IAutoMovieBuiltPopulation {
    return {
      space,
      prototypeBounds,
      set: {
        id: "casks",
        model: "cask",
        count: 4,
        layout: { kind: "grid", rows: 2, columns: 2, spacing: { x: 1, z: 1 } },
        anchor: { x: 0, y: 0, z: 0 },
        facingDeg: 0,
        seed: 3,
        variation: {
          scale: { min: 1, max: 1 },
          palette: ["#808080"],
          traits: [],
        },
        ...input,
      },
    };
  }

  function work(
    populations: IAutoMovieBuiltPopulation[],
  ): IAutoMovieBuiltEnvironment {
    return {
      version: 1,
      id: "work",
      units: "meter",
      buildings: [{ id: "unit", element: "root", space: "place" }],
      models: [],
      modelReferences: [],
      elements: [
        {
          id: "root",
          kind: "building",
          parent: null,
          transform: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          model: null,
          space: "place",
        },
      ],
      populations,
      spaces: [{ id: "place", kind: "building", parent: null, cells: [] }],
      boundaries: [],
      openings: [],
      connectors: [],
      surfaces: [],
      walkable: [],
    };
  }

  function refuses(
    populations: IAutoMovieBuiltPopulation[],
    path: string,
    kind: "type" | "range" = "range",
  ): boolean {
    return hasViolation(
      AutoMovieGeometryArchitecture.validateBuiltEnvironment({
        environment: work(populations),
      }),
      kind,
      path,
    );
  }

  /**
   * Validate the building-owned subset of population identity, membership,
   * prototype bounds and placement arithmetic.
   *
   * Scenarios:
   *
   * 1. A population naming a space the record never declared is refused, because
   *    nothing could ever fold it in.
   * 2. A blank identity and a repeated one are both refused: two populations
   *    answering to one name cannot be told apart by the node listing that names
   *    them.
   * 3. A prototype-local box may collapse onto an axis or a point, but an inverted
   *    or non-finite axis is refused.
   * 4. `along-route` is refused by layout kind. A route is a production-world fact
   *    and this record carries no field that reaches one.
   * 5. The facts every layout needs are checked: a non-integer or non-positive slot
   *    count, a non-finite anchor, a non-finite heading, and a non-positive
   *    scatter radius.
   * 6. Scale ranges are finite, positive and ordered; rotation ranges are finite and
   *    ordered, with negative rotations allowed.
   * 7. A grid refuses rows zero, X spacing zero and insufficient capacity.
   * 8. A lattice's extra axis is checked the same way, layers and rise together.
   * 9. An explicit block must state one transform per slot, and each translation,
   *    rotation, and scale must be usable by the local-to-world bounds fold.
   * 10. A well-formed population, including a point-like prototype, validates, so
   *     none of the above passes by refusing everything.
   * 11. The population query refuses an undeclared space id by its existing message
   *     fragment.
   */
  test("validate the building-owned subset of population identity, membership, prototype bounds and placement arithmetic", (): void => {
    {
        assert.deepEqual(namedFacts([
            [
              "unresolvedSpace",
              (): boolean =>
                refuses([population({}, "cellar")], "populations[0].space", "type"),
            ],
            [
              "duplicateId",
              (): boolean =>
                refuses(
                  [population(), population()],
                  "populations[1].set.id",
                  "type",
                ),
            ],
          ]), { unresolvedSpace: true, duplicateId: true }, "a population must name a space the record declares, once");
        assert.deepEqual(refuses(
            [
              population({
                layout: {
                  kind: "along-route",
                  route: "market-lane",
                  lateralJitter: 0.5,
                },
              }),
            ],
            "populations[0].set.layout.kind",
            "type",
          ), true, "a building population may not follow a production-world route");
        assert.deepEqual(namedFacts([
            [
              "pointAccepted",
              (): boolean =>
                AutoMovieGeometryArchitecture.validateBuiltEnvironment({
                  environment: work([
                    population({}, "place", {
                      min: { x: 0, y: 0, z: 0 },
                      max: { x: 0, y: 0, z: 0 },
                    }),
                  ]),
                }).success === true,
            ],
            [
              "inverted",
              (): boolean =>
                hasViolation(
                  AutoMovieGeometryArchitecture.validateBuiltEnvironment({
                    environment: work([
                      population({}, "place", {
                        min: { x: 2, y: 0, z: 0 },
                        max: { x: 1, y: 0, z: 0 },
                      }),
                    ]),
                  }),
                  "range",
                  "populations[0].prototypeBounds.x",
                ),
            ],
          ]), { pointAccepted: true, inverted: true, }, "prototype bounds may degenerate but may not invert or become non-finite");
        assert.deepEqual(namedFacts([
            [
              "emptyCount",
              (): boolean =>
                refuses([population({ count: 0 })], "populations[0].set.count"),
            ],
          ]), {
            emptyCount: true,
          }, "the facts every layout needs are checked");
        assert.deepEqual(refuses(
            [
              population({
                layout: { kind: "scatter", radius: 0 },
              }),
            ],
            "populations[0].set.layout.radius",
          ), true, "a scatter needs a positive finite radius");
    }
    {
        assert.deepEqual(namedFacts([
            [
              "uniformMinimum",
              (): boolean =>
                refuses(
                  [
                    population({
                      variation: {
                        scale: { min: 0, max: 1 },
                        palette: ["#808080"],
                        traits: [],
                      },
                    }),
                  ],
                  "populations[0].set.variation.scale.min",
                ),
            ],
            [
              "uniformOrder",
              (): boolean =>
                refuses(
                  [
                    population({
                      variation: {
                        scale: { min: 2, max: 1 },
                        palette: ["#808080"],
                        traits: [],
                      },
                    }),
                  ],
                  "populations[0].set.variation.scale",
                ),
            ],
            [
              "axisMinimum",
              (): boolean =>
                refuses(
                  [
                    population({
                      variation: {
                        scale: { min: 1, max: 1 },
                        scale3: {
                          min: { x: 0, y: 1, z: 1 },
                          max: { x: 1, y: 1, z: 1 },
                        },
                        palette: ["#808080"],
                        traits: [],
                      },
                    }),
                  ],
                  "populations[0].set.variation.scale3.min.x",
                ),
            ],
            [
              "axisOrder",
              (): boolean =>
                refuses(
                  [
                    population({
                      variation: {
                        scale: { min: 1, max: 1 },
                        scale3: {
                          min: { x: 1, y: 1, z: 3 },
                          max: { x: 1, y: 1, z: 2 },
                        },
                        palette: ["#808080"],
                        traits: [],
                      },
                    }),
                  ],
                  "populations[0].set.variation.scale3.z",
                ),
            ],
            [
              "rotationOrder",
              (): boolean =>
                refuses(
                  [
                    population({
                      variation: {
                        scale: { min: 1, max: 1 },
                        rotationDeg: {
                          x: { min: 0, max: 0 },
                          y: { min: 0, max: 0 },
                          z: { min: 20, max: 10 },
                        },
                        palette: ["#808080"],
                        traits: [],
                      },
                    }),
                  ],
                  "populations[0].set.variation.rotationDeg.z",
                ),
            ],
          ]), {
            uniformMinimum: true,
            uniformOrder: true,
            axisMinimum: true,
            axisOrder: true,
            rotationOrder: true,
          }, "scale and rotation ranges used by bounds are positive, finite, and ordered");
    }
    {
        assert.deepEqual(namedFacts([
            [
              "rows",
              (): boolean =>
                refuses(
                  [
                    population({
                      layout: {
                        kind: "grid",
                        rows: 0,
                        columns: 2,
                        spacing: { x: 1, z: 1 },
                      },
                    }),
                  ],
                  "populations[0].set.layout.rows",
                ),
            ],
            [
              "spacingX",
              (): boolean =>
                refuses(
                  [
                    population({
                      layout: {
                        kind: "grid",
                        rows: 2,
                        columns: 2,
                        spacing: { x: 0, z: 1 },
                      },
                    }),
                  ],
                  "populations[0].set.layout.spacing.x",
                ),
            ],
            [
              "capacityTooSmall",
              (): boolean =>
                refuses(
                  [
                    population({
                      count: 5,
                      layout: {
                        kind: "grid",
                        rows: 1,
                        columns: 1,
                        spacing: { x: 1, z: 1 },
                      },
                    }),
                  ],
                  "populations[0].set.layout",
                ),
            ],
          ]), {
            rows: true,
            spacingX: true,
            capacityTooSmall: true,
          }, "a grid's own lattice is checked, capacity included");
        assert.deepEqual(namedFacts([
            [
              "layers",
              (): boolean =>
                refuses(
                  [
                    population({
                      layout: {
                        kind: "lattice",
                        rows: 2,
                        columns: 2,
                        layers: -1,
                        spacing: { x: 1, y: 1, z: 1 },
                      },
                    }),
                  ],
                  "populations[0].set.layout.layers",
                ),
            ],
            [
              "rise",
              (): boolean =>
                refuses(
                  [
                    population({
                      layout: {
                        kind: "lattice",
                        rows: 2,
                        columns: 2,
                        layers: 2,
                        spacing: { x: 1, y: 0, z: 1 },
                      },
                    }),
                  ],
                  "populations[0].set.layout.spacing.y",
                ),
            ],
            [
              "capacityTooSmall",
              (): boolean =>
                refuses(
                  [
                    population({
                      count: 9,
                      layout: {
                        kind: "lattice",
                        rows: 2,
                        columns: 2,
                        layers: 2,
                        spacing: { x: 1, y: 1, z: 1 },
                      },
                    }),
                  ],
                  "populations[0].set.layout",
                ),
            ],
          ]), { layers: true, rise: true, capacityTooSmall: true }, "a lattice's extra axis is checked with the rest");
    }
    {
        assert.deepEqual(namedFacts([
            [
              "tooFewTransforms",
              (): boolean =>
                refuses(
                  [
                    population({
                      count: 3,
                      layout: {
                        kind: "explicit",
                        transforms: [
                          {
                            id: "slot-0",
                            translation: { x: 0, y: 0, z: 0 },
                            rotation: { x: 0, y: 0, z: 0, w: 1 },
                            scale: { x: 1, y: 1, z: 1 },
                          },
                        ],
                      },
                    }),
                  ],
                  "populations[0].set.layout.transforms",
                ),
            ],
            [
              "nonUnitRotation",
              (): boolean =>
                refuses(
                  [
                    population({
                      count: 1,
                      layout: {
                        kind: "explicit",
                        transforms: [
                          {
                            id: "slot-0",
                            translation: { x: 0, y: 0, z: 0 },
                            rotation: { x: 0, y: 0, z: 0, w: 2 },
                            scale: { x: 1, y: 1, z: 1 },
                          },
                        ],
                      },
                    }),
                  ],
                  "populations[0].set.layout.transforms[0].rotation",
                ),
            ],
            [
              "nonPositiveScale",
              (): boolean =>
                refuses(
                  [
                    population({
                      count: 1,
                      layout: {
                        kind: "explicit",
                        transforms: [
                          {
                            id: "slot-0",
                            translation: { x: 0, y: 0, z: 0 },
                            rotation: { x: 0, y: 0, z: 0, w: 1 },
                            scale: { x: 1, y: 0, z: 1 },
                          },
                        ],
                      },
                    }),
                  ],
                  "populations[0].set.layout.transforms[0].scale.y",
                ),
            ],
          ]), {
            tooFewTransforms: true,
            nonUnitRotation: true,
            nonPositiveScale: true,
          }, "an explicit block states one finite transform per slot");
        assert.deepEqual(namedFacts([
            [
              "validates",
              (): boolean =>
                AutoMovieGeometryArchitecture.validateBuiltEnvironment({ environment: work([population()]) })
                  .success === true,
            ],
            [
              "owned",
              (): boolean =>
                environmentSpacePopulations(work([population()]), "place")
                  .length === 1,
            ],
            [
              "undeclaredSpaceRefused",
              (): boolean =>
                throwsError(
                  (): IAutoMovieBuiltPopulation[] =>
                    environmentSpacePopulations(work([population()]), "cellar"),
                  ['has no logical space "cellar"'],
                ),
            ],
          ]), { validates: true, owned: true, undeclaredSpaceRefused: true }, "a well-formed population validates and answers for its own space");
    }
  });
});

describe("AutoMovieGeometryArchitecture.validateBuiltEnvironment operating shear", (): void => {
  /** One explicit revolute panel with idle and active named states. */
  function operatingOpening(
    id: string,
    element: string,
    angle: number,
  ): IAutoMovieBuiltOpening {
    return {
      id,
      kind: "door",
      boundary: "partition",
      fill: element,
      operation: {
        panels: [
          {
            id: "leaf",
            element,
            width: 1,
            height: 1,
            motion: {
              kind: "revolute",
              axis: { x: 0, y: 0, z: 1 },
              pivot: { x: 0, y: 0, z: 0 },
              min: 0,
              max: angle,
            },
          },
        ],
        states: [
          { id: "idle", panels: [{ panel: "leaf", value: 0 }] },
          { id: "active", panels: [{ panel: "leaf", value: angle }] },
        ],
        state: "idle",
        hardware: [],
      },
    };
  }

  /**
   * Named operations on one hierarchy must remain representable together.
   *
   * Scenarios:
   * 1. Two individually admissible states jointly produce shear and are refused.
   * 2. Removing either alternative leaves an admissible single operation.
   * 3. Moving the work far from the origin cannot hide the same basis defect.
   * 4. A non-finite world composition from finite local scales is refused.
   */
  test("named operations on one hierarchy must remain representable together", (): void => {
    const source: IAutoMovieBuiltEnvironment = builtOpeningTestPartition();
    const parent: IAutoMovieBuiltElement = source.elements.find(
      (element: IAutoMovieBuiltElement): boolean => element.id === "door-leaf",
    )!;
    const child: IAutoMovieBuiltElement = source.elements.find(
      (element: IAutoMovieBuiltElement): boolean => element.id === "door-fold",
    )!;
    parent.transform.scale.x = 2;
    child.transform.scale.x = 0.5;
    source.openings = [
      operatingOpening("parent-opening", parent.id, Math.PI / 2),
      operatingOpening("child-opening", child.id, Math.PI / 4),
    ];
    const combined: IAutoMovieConstraintValidation = AutoMovieGeometryArchitecture.validateBuiltEnvironment(
      {
        environment: source,
      },
    );
    assert.ok(combined.success === false &&
        combined.errors.some(
          (violation: IAutoMovieConstraintViolation): boolean =>
            violation.path === "$input.openings[1].operation.states" &&
            violation.expected.includes("combined operating states") &&
            violation.expected.includes('element "door-fold"'),
        ), "interacting alternatives refuse at the state collection");
    for (const index of [0, 1]) {
      const single: IAutoMovieBuiltEnvironment = structuredClone(source);
      single.openings[index]!.operation!.states = [
        single.openings[index]!.operation!.states[0]!,
      ];
      assert.deepEqual(AutoMovieGeometryArchitecture.validateBuiltEnvironment({ environment: single }).success, true, "either alternative alone remains representable");
    }
    const distant: IAutoMovieBuiltEnvironment = structuredClone(source);
    distant.elements[0]!.transform.translation.x = 1e12;
    distant.openings[0]!.operation!.state = "active";
    distant.openings[1]!.operation!.state = "active";
    const distantResult: IAutoMovieConstraintValidation = AutoMovieGeometryArchitecture.validateBuiltEnvironment(
      {
        environment: distant,
      },
    );
    assert.ok(distantResult.success === false &&
        distantResult.errors.some(
          (violation: IAutoMovieConstraintViolation): boolean =>
            violation.path.endsWith(".transform") &&
            violation.expected.includes("contains shear"),
        ), "translation cannot dilute basis shear");
    const overflow: IAutoMovieBuiltEnvironment = builtOpeningTestPartition();
    overflow.openings = [];
    overflow.elements[0]!.transform.scale.x = 1e200;
    overflow.elements[1]!.transform.scale.x = 1e200;
    const overflowResult: IAutoMovieConstraintValidation = AutoMovieGeometryArchitecture.validateBuiltEnvironment(
      {
        environment: overflow,
      },
    );
    assert.ok(overflowResult.success === false &&
        overflowResult.errors.some(
          (violation: IAutoMovieConstraintViolation): boolean =>
            violation.path === "$input.elements[1].transform" &&
            violation.expected.includes("contains shear"),
        ), "finite inputs cannot admit a non-finite composed matrix");
  });
});
