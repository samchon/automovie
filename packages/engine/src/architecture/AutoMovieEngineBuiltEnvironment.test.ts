import type {
  IAutoMovieInstanceSetDesign,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineBuiltEnvironment } from "../index";

test("bounds compact placements with variation and incomplete rows", (): void => {
  function set(
    input: Partial<IAutoMovieInstanceSetDesign> &
      Pick<IAutoMovieInstanceSetDesign, "layout" | "count">,
  ): IAutoMovieInstanceSetDesign {
    return {
      id: "field",
      model: "field-model",
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      seed: 11,
      variation: { scale: { min: 1, max: 1 }, palette: ["#808080"], traits: [] },
      ...input,
    };
  }

  function bounded(
    design: IAutoMovieInstanceSetDesign,
    min: IAutoMovieVector3,
    max: IAutoMovieVector3,
    prototypeBounds: {
      min: { x: number; y: number; z: number };
      max: { x: number; y: number; z: number };
    } = {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 0, y: 0, z: 0 },
    },
  ): boolean {
    const measured: IAutoMovieSubjectBox =
      AutoMovieEngineBuiltEnvironment.instanceSetPlacementBounds(
        design,
        prototypeBounds,
      );
    return vclose(measured.min, min) && vclose(measured.max, max);
  }

  assert.deepEqual(
    namedFacts([
      [
        "fullGrid",
        (): boolean =>
          bounded(
            set({
              count: 6,
              layout: {
                kind: "grid",
                rows: 2,
                columns: 3,
                spacing: { x: 2, z: 2 },
              },
            }),
            { x: -2, y: 0, z: 0 },
            { x: 2, y: 0, z: 2 },
          ),
      ],
      [
        "anchoredAndPartlyFilled",
        (): boolean =>
          bounded(
            set({
              count: 2,
              anchor: { x: 10, y: 3, z: -4 },
              layout: {
                kind: "grid",
                rows: 1,
                columns: 4,
                spacing: { x: 2, z: 2 },
              },
            }),
            { x: 7, y: 3, z: -4 },
            { x: 9, y: 3, z: -4 },
          ),
      ],
    ]),
    { fullGrid: true, anchoredAndPartlyFilled: true },
    "a grid spans the rectangle its rows and columns lay out",
  );

  const shortRow: IAutoMovieInstanceSetDesign = set({
    count: 4,
    facingDeg: 45,
    layout: { kind: "grid", rows: 2, columns: 3, spacing: { x: 2, z: 2 } },
  });
  const filled: IAutoMovieInstanceSetDesign = set({
    count: 6,
    facingDeg: 45,
    layout: { kind: "grid", rows: 2, columns: 3, spacing: { x: 2, z: 2 } },
  });
  assert.deepEqual(
    namedFacts([
      [
        "shortRow",
        (): boolean =>
          bounded(
            shortRow,
            { x: -Math.SQRT2, y: 0, z: -Math.SQRT2 },
            { x: Math.SQRT2, y: 0, z: 2 * Math.SQRT2 },
          ),
      ],
      [
        "filledRow",
        (): boolean =>
          bounded(
            filled,
            { x: -Math.SQRT2, y: 0, z: -Math.SQRT2 },
            { x: 2 * Math.SQRT2, y: 0, z: 2 * Math.SQRT2 },
          ),
      ],
    ]),
    { shortRow: true, filledRow: true },
    "a short last row is not measured as a full one",
  );

  assert.deepEqual(
    namedFacts([
      [
        "threeLayers",
        (): boolean =>
          bounded(
            set({
              count: 12,
              layout: {
                kind: "lattice",
                rows: 2,
                columns: 2,
                layers: 3,
                spacing: { x: 1, y: 0.5, z: 1 },
              },
            }),
            { x: -0.5, y: 0, z: 0 },
            { x: 0.5, y: 1, z: 1 },
          ),
      ],
      [
        "onePartialLayer",
        (): boolean =>
          bounded(
            set({
              count: 3,
              layout: {
                kind: "lattice",
                rows: 2,
                columns: 2,
                layers: 2,
                spacing: { x: 2, y: 4, z: 2 },
              },
            }),
            { x: -1, y: 0, z: 0 },
            { x: 1, y: 0, z: 2 },
          ),
      ],
    ]),
    { threeLayers: true, onePartialLayer: true },
    "a lattice rises by its used layers and no further",
  );

  assert.deepEqual(
    bounded(
      set({
        count: 4,
        anchor: { x: 1, y: 1, z: 1 },
        layout: {
          kind: "explicit",
          transforms: [
            { x: 0, y: 0, z: 0 },
            { x: 3, y: 0, z: 0 },
            { x: 0, y: 2, z: 0 },
            { x: 0, y: 0, z: 5 },
            { x: 100, y: 100, z: 100 },
          ].map(
            (
              translation: { x: number; y: number; z: number },
              index: number,
            ): {
              id: string;
              translation: { x: number; y: number; z: number };
              rotation: { x: number; y: number; z: number; w: number };
              scale: { x: number; y: number; z: number };
            } => ({
              id: `slot-${index}`,
              translation,
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            }),
          ),
        },
      }),
      { x: 0, y: 1, z: 0.5 },
      { x: 5, y: 5, z: 6.5 },
      {
        min: { x: -1, y: 0, z: -0.5 },
        max: { x: 1, y: 2, z: 0.5 },
      },
    ),
    true,
    "an explicit block measures the slots its count claims",
  );

  assert.deepEqual(
    bounded(
      set({
        count: 40,
        anchor: { x: 4, y: 1, z: -2 },
        facingDeg: 90,
        layout: { kind: "scatter", radius: 3 },
      }),
      { x: 1, y: 1, z: -5 },
      { x: 7, y: 1, z: 1 },
    ),
    true,
    "a scatter is the disk the author declared, and a heading cannot turn it",
  );

  const oneRotated: IAutoMovieInstanceSetDesign = set({
    count: 1,
    anchor: { x: 10, y: 2, z: -3 },
    facingDeg: 90,
    layout: { kind: "grid", rows: 1, columns: 1, spacing: { x: 1, z: 1 } },
  });
  assert.deepEqual(
    bounded(
      oneRotated,
      { x: 8, y: 2, z: -4 },
      { x: 12, y: 6, z: -2 },
      {
        min: { x: -1, y: 0, z: -2 },
        max: { x: 1, y: 4, z: 2 },
      },
    ),
    true,
    "a single slot carries its whole prototype box through the heading",
  );

  assert.deepEqual(
    bounded(
      set({
        count: 1,
        variation: {
          scale: { min: 0.5, max: 2 },
          palette: ["#808080"],
          traits: [],
        },
        layout: {
          kind: "grid",
          rows: 1,
          columns: 1,
          spacing: { x: 1, z: 1 },
        },
      }),
      { x: 0.5, y: -2, z: 0 },
      { x: 4, y: 2, z: 0 },
      {
        min: { x: 1, y: -1, z: 0 },
        max: { x: 2, y: 1, z: 0 },
      },
    ),
    true,
    "a uniform scale range includes both ends for an off-origin local box",
  );

  assert.deepEqual(
    bounded(
      set({
        count: 1,
        variation: {
          scale: { min: 1, max: 1 },
          scale3: {
            min: { x: 2, y: 3, z: 1 },
            max: { x: 2, y: 3, z: 1 },
          },
          rotationDeg: {
            x: { min: 0, max: 0 },
            y: { min: 0, max: 0 },
            z: { min: 90, max: 90 },
          },
          palette: ["#808080"],
          traits: [],
        },
        layout: {
          kind: "grid",
          rows: 1,
          columns: 1,
          spacing: { x: 1, z: 1 },
        },
      }),
      { x: -3, y: 0, z: 0 },
      { x: 0, y: 4, z: 0 },
      {
        min: { x: 0, y: 0, z: 0 },
        max: { x: 2, y: 1, z: 0 },
      },
    ),
    true,
    "a fixed local rotation and non-uniform scale remain exact",
  );

  const varyingRotation: IAutoMovieInstanceSetDesign = set({
    count: 1,
    variation: {
      scale: { min: 1, max: 1 },
      rotationDeg: {
        x: { min: -15, max: 15 },
        y: { min: 0, max: 0 },
        z: { min: 0, max: 0 },
      },
      palette: ["#808080"],
      traits: [],
    },
    layout: { kind: "grid", rows: 1, columns: 1, spacing: { x: 1, z: 1 } },
  });
  const radius: number = Math.sqrt(14);
  assert.deepEqual(
    {
      bounded: bounded(
        varyingRotation,
        { x: -radius, y: -radius, z: -radius },
        { x: radius, y: radius, z: radius },
        {
          min: { x: -1, y: -2, z: -3 },
          max: { x: 1, y: 2, z: 3 },
        },
      ),
      repeat: ((): boolean => {
        const first: IAutoMovieSubjectBox =
          AutoMovieEngineBuiltEnvironment.instanceSetPlacementBounds(
            varyingRotation,
            {
              min: { x: -1, y: -2, z: -3 },
              max: { x: 1, y: 2, z: 3 },
            },
          );
        const second: IAutoMovieSubjectBox =
          AutoMovieEngineBuiltEnvironment.instanceSetPlacementBounds(
            varyingRotation,
            {
              min: { x: -1, y: -2, z: -3 },
              max: { x: 1, y: 2, z: 3 },
            },
          );
        return vclose(first.min, second.min) && vclose(first.max, second.max);
      })(),
    },
    { bounded: true, repeat: true },
    "a varying rotation uses a deterministic conservative sphere",
  );

  assert.deepEqual(
    throwsError(
      (): IAutoMovieSubjectBox =>
        AutoMovieEngineBuiltEnvironment.instanceSetPlacementBounds(
          set({
            count: 5,
            layout: {
              kind: "along-route",
              route: "market-lane",
              lateralJitter: 0.4,
            },
          }),
          { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } },
        ),
      ['along world route "market-lane"'],
    ),
    true,
    "a route-following set is refused, because a building cannot resolve a route",
  );

  assert.deepEqual(
    throwsError(
      (): IAutoMovieSubjectBox =>
        AutoMovieEngineBuiltEnvironment.instanceSetPlacementBounds(
          set({
            count: 0,
            layout: {
              kind: "grid",
              rows: 1,
              columns: 1,
              spacing: { x: 1, z: 1 },
            },
          }),
          { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } },
        ),
      ["population slot count must be an integer > 0"],
    ),
    true,
    "an empty population has no placement bound",
  );

  assert.deepEqual(
    throwsError(
      (): IAutoMovieSubjectBox =>
        AutoMovieEngineBuiltEnvironment.instanceSetPlacementBounds(
          set({
            count: 2,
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
          { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } },
        ),
      ["one transform per slot"],
    ),
    true,
    "an incomplete explicit population has no placement bound",
  );
});
