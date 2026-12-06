import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSurface,
  IAutoMoviePropRelation,
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IStagedProp } from "./IStagedProp";
import { validateSupports } from "./validateSupports";

test("judges each measurable support at its registry address without a space", () => {
  const building: IAutoMovieBuiltEnvironment = {
    version: 1,
    id: "workshop",
    units: "meter",
    buildings: [],
    models: [],
    modelReferences: [],
    elements: [],
    spaces: [],
    boundaries: [],
    openings: [],
    connectors: [],
    surfaces: [
      patch("ground", 1),
      patch("far", 1, 10),
      patch("touch", 1.5),
      patch("near", 1.5000000005),
    ],
    walkable: [],
  };
  const board: IStagedProp = staged("board", 7, 1.5, [
    surface("ground"),
    { kind: "attached", target: host("bench") },
    { kind: "on-support", target: host("bench") },
    surface("far"),
    surface("unlisted"),
    { kind: "on-support", target: host("board") },
    { kind: "on-support", target: host("unstaged") },
    surface("touch"),
    surface("near"),
  ]);
  const bench: IStagedProp = staged("bench", 2, 1, []);
  const findings: Parameters<IAutoMovieViolationAppendSink["push"]>[] = [];
  validateSupports([board, bench], new Map([[building.id, building]]), {
    push: (...finding) => {
      findings.push(finding);
    },
  });

  assert.deepEqual(findings, [
    [
      "range",
      "$input.props[7].placement.relations[0].target.surface",
      'staged occupancy floats above support surface "ground"',
      0.5,
    ],
    [
      "range",
      "$input.props[7].placement.relations[2].target.affordance",
      'staged occupancy sinks into prop "bench" affordance "top"',
      -0.5,
    ],
    [
      "range",
      "$input.props[7].placement.relations[3].target.surface",
      'staged occupancy does not stand over support surface "far"',
      "far",
    ],
  ]);
});

function surface(id: string): IAutoMoviePropRelation {
  return {
    kind: "on-support",
    target: { kind: "surface", environment: "workshop", surface: id },
  };
}

function host(node: string): IAutoMoviePropRelation["target"] {
  return { kind: "prop-affordance", prop: node, affordance: "top" };
}

function footprint(origin: number): IAutoMovieVector3[] {
  return [
    { x: origin, y: 0, z: origin },
    { x: origin + 4, y: 0, z: origin },
    { x: origin + 4, y: 0, z: origin + 4 },
    { x: origin, y: 0, z: origin + 4 },
  ];
}

function patch(
  id: string,
  y: number,
  origin: number = 0,
): IAutoMovieBuiltSurface {
  return {
    space: "room",
    surface: {
      id,
      kind: "platform",
      polygon: footprint(origin),
      anchor: { x: origin, y, z: origin },
    },
  };
}

function staged(
  node: string,
  index: number,
  y: number,
  relations: IAutoMoviePropRelation[],
): IStagedProp {
  return {
    index,
    located: null,
    occupancy: { min: { x: 1, y, z: 1 }, max: { x: 2, y: y + 1, z: 2 } },
    piece: { node, model: node, position: { x: 0, y, z: 0 } },
    prop: {
      node,
      articulation: null,
      placement: { relations, footprint: null, clearance: [] },
      model: {
        id: node,
        name: null,
        origin: "generated",
        parts: [],
        skeleton: null,
        body: null,
        materials: [],
        asset: null,
        affordances: [
          {
            id: "top",
            kind: "stack-top",
            frame: {
              translation: { x: 0, y: 1, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
            extent: footprint(0),
          },
        ],
      },
    },
  };
}
