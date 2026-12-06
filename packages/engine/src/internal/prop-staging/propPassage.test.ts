import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePassageBlockage,
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { connectorCorridors } from "./connectorCorridors";
import { createPropPassageBlocker } from "./createPropPassageBlocker";
import { openingFillBounds } from "./openingFillBounds";

test("bounds each connector segment at its arc-length stations", () => {
  const route: IAutoMovieVector3[] = [
    { x: 0, y: 1, z: 0 },
    { x: 3, y: 5, z: 0 },
    { x: 3, y: 5, z: 15 },
  ];
  // A 3-4-5 climb followed by 15 m puts the turn at one quarter of the route.
  const record: IAutoMovieBuiltConnector = {
    ...connector("turn", route),
    sections: [
      { at: 0, width: 2, clearHeight: 3 },
      { at: 0.125, width: 8, clearHeight: 2 },
      { at: 0.25, width: 4, clearHeight: 5 },
      { at: 0.5, width: 2, clearHeight: 8 },
      { at: 1, width: 2, clearHeight: 1 },
    ],
  };
  assert.deepEqual(connectorCorridors(record), [
    { min: { x: -4, y: 1, z: -4 }, max: { x: 7, y: 10, z: 4 } },
    { min: { x: 1, y: 5, z: -2 }, max: { x: 5, y: 13, z: 17 } },
  ]);
  assert.deepEqual(
    connectorCorridors({ ...connector("unset", route), width: 2 }),
    [],
  );
  assert.deepEqual(
    connectorCorridors({ ...record, route: [route[0]!, route[0]!] }),
    [],
  );
});

test("bounds the first opening fill through its rest hierarchy and model parts", () => {
  const environment: IAutoMovieBuiltEnvironment = workshop();
  environment.openings.push(opening("panel", "placeholder"));
  environment.elements.push(
    element("leaf", null, "panel-mesh", { x: 100, y: 0, z: 0 }),
  );
  environment.models.push(model("panel-mesh", []));
  const expected: IAutoMoviePropBox = {
    min: { x: 12, y: 0, z: 10 },
    max: { x: 22, y: 8, z: 18 },
  };
  const first: IAutoMoviePropBox | null = openingFillBounds(environment, "panel");
  assert.deepEqual(first, expected);
  first!.min.x = 0;
  assert.deepEqual(openingFillBounds(environment, "panel"), expected);
});

test("omits unresolved fills and keeps a vertexless held model at its world origin", () => {
  const environment: IAutoMovieBuiltEnvironment = workshop();
  for (const id of [
    "unknown",
    "open",
    "missing",
    "group",
    "external",
    "broken",
    "cyclic",
  ])
    assert.equal(openingFillBounds(environment, id), null, id);
  assert.deepEqual(openingFillBounds(environment, "point"), {
    min: { x: 40, y: 4, z: 40 },
    max: { x: 40, y: 4, z: 40 },
  });
});

test("reports one owned blockage per passage in opening then connector order", () => {
  const environment: IAutoMovieBuiltEnvironment = workshop();
  const route: IAutoMovieVector3[] = [
    { x: 10, y: 0, z: 10 },
    { x: 20, y: 0, z: 10 },
    { x: 20, y: 0, z: 16 },
  ];
  environment.connectors.push(
    { ...connector("z-run", route), width: 2, clearHeight: 2 },
    { ...connector("a-run", route), width: 2, clearHeight: 2 },
    connector("unknown-section", route),
  );
  const blocked = createPropPassageBlocker(environment);
  const broad: IAutoMoviePropBox = {
    min: { x: 12, y: 0.25, z: 9.5 },
    max: { x: 21, y: 1, z: 17 },
  };
  const expected: IAutoMoviePassageBlockage[] = [
    { kind: "opening", id: "panel" },
    { kind: "opening", id: "auxiliary" },
    { kind: "connector", id: "z-run" },
    { kind: "connector", id: "a-run" },
  ];
  const first = blocked(broad);
  assert.deepEqual(first, expected);
  first[0]!.id = "changed";
  first.shift();

  for (const touching of [
    { min: { x: 22, y: 1, z: 12 }, max: { x: 23, y: 2, z: 13 } },
    { min: { x: 14, y: 8, z: 12 }, max: { x: 15, y: 9, z: 13 } },
    { min: { x: 14, y: 1, z: 18 }, max: { x: 15, y: 2, z: 19 } },
    { min: { x: 8, y: 1, z: 9 }, max: { x: 9, y: 2, z: 11 } },
  ])
    assert.deepEqual(blocked(touching), []);
  assert.deepEqual(
    blocked({
      min: { x: 39, y: 3, z: 39 },
      max: { x: 41, y: 5, z: 41 },
    }),
    [{ kind: "opening", id: "point" }],
  );
  assert.deepEqual(blocked(broad), expected);
});

function connector(
  id: string,
  route: IAutoMovieVector3[],
): IAutoMovieBuiltConnector {
  return {
    id,
    kind: "passage",
    from: "room",
    to: "hall",
    bidirectional: true,
    route,
    elements: [],
  };
}

function opening(id: string, fill: string | null): IAutoMovieBuiltOpening {
  return { id, fill, kind: "door", boundary: "wall" };
}

function element(
  id: string,
  parent: string | null,
  model: string | null,
  translation: IAutoMovieVector3,
): IAutoMovieBuiltElement {
  return {
    id,
    parent,
    model,
    kind: "fixture",
    space: null,
    transform: {
      translation,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

function model(id: string, parts: IAutoMovieModelPart[]): IAutoMovieModel {
  return {
    id,
    parts,
    name: null,
    origin: "generated",
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
  };
}

function boxPart(
  id: string,
  translation: IAutoMovieVector3,
  height: number,
): IAutoMovieModelPart {
  return {
    id,
    name: null,
    material: null,
    attachedBone: null,
    geometry: {
      type: "primitive",
      shape: { type: "box", width: 2, height, depth: 2 },
    },
    transform: {
      translation,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

function workshop(): IAutoMovieBuiltEnvironment {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const root: IAutoMovieBuiltElement = element("root", null, null, { x: 10, y: 2, z: 20 });
  root.transform.rotation = { x: 0, y: 1, z: 0, w: 0 };
  root.transform.scale = { x: 2, y: 2, z: 2 };
  return {
    version: 1,
    id: "workshop",
    units: "meter",
    buildings: [],
    models: [
      model("panel-mesh", [
        boxPart("near", { x: 1, y: 0, z: 0 }, 4),
        boxPart("far", { x: -2, y: 1, z: 2 }, 2),
      ]),
      model("point-mesh", []),
    ],
    modelReferences: ["external-mesh"],
    elements: [
      root,
      element("leaf", "root", "panel-mesh", { x: -3, y: 1, z: 2 }),
      element("placeholder", null, "point-mesh", { x: 40, y: 4, z: 40 }),
      element("external-leaf", "root", "external-mesh", origin),
      element("orphan", "unlisted", "panel-mesh", origin),
      element("cycle-a", "cycle-b", "panel-mesh", origin),
      element("cycle-b", "cycle-a", null, origin),
    ],
    spaces: [],
    boundaries: [],
    openings: [
      opening("open", null),
      opening("missing", "unlisted"),
      opening("group", "root"),
      opening("external", "external-leaf"),
      opening("panel", "leaf"),
      opening("auxiliary", "leaf"),
      opening("broken", "orphan"),
      opening("cyclic", "cycle-a"),
      opening("point", "placeholder"),
    ],
    connectors: [],
    surfaces: [],
    walkable: [],
  };
}
