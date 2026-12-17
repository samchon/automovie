import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_LASH_LAW } from "../../../internal/eyelashes/HUMAN_LASH_LAW";
import type { IHumanLashRoot } from "../../../internal/eyelashes/IHumanLashRoot";
import type { IHumanLashRow } from "../../../internal/eyelashes/IHumanLashRow";
import type { IHumanLashSet } from "../../../internal/eyelashes/IHumanLashSet";
import type { IHumanLashShafts } from "../../../internal/eyelashes/IHumanLashShafts";
import type { IHumanLashSkin } from "../../../internal/eyelashes/IHumanLashSkin";
import type { IHumanLashMeasurement } from "./IHumanLashMeasurement";
import type { IHumanLashObstacle } from "./IHumanLashObstacle";
import { prepareHumanLashInspection } from "./prepareHumanLashInspection";

/** The right globe's centre. */
const CENTRE: AutoMovieVector3Tuple = [0, 0, 0.03];

/** Radius of the octahedral globe's vertices. */
const GLOBE: number = 0.011;

/**
 * A straight lid margin 12 mm in front of the globe centre along +Z: five
 * ciliary vertices, the posterior edge 2 mm behind them, and lid skin rising
 * and falling 4 mm while leaning 0.5 mm back.
 */
function lids(): number[] {
  const positions: number[] = [];
  for (const [x, y] of [[0.012, 0], [0.01, 0], [0.0115, 0.004], [0.0115, -0.004]] as const)
    for (let k: number = 0; k < 5; ++k) positions.push(x, y, 0.026 + 0.002 * k);
  return positions;
}

function skin(): IHumanLashSkin {
  const positions: number[] = lids();
  const indices: number[] = [];
  // Shelf, upper and lower lid quads on the ciliary line, each split into two triangles.
  for (const across of [5, 10, 15])
    for (let k: number = 0; k < 4; ++k) indices.push(k, k + 1, across + k + 1, k, across + k + 1, across + k);
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  return {
    revision: "lids",
    bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
    coordinates: new Float64Array(positions.length),
    owners: ["trunk"],
    restBones: [{
      bone: "rightEye",
      worldPosition: { x: CENTRE[0], y: CENTRE[1], z: CENTRE[2] },
      localRotation: identity,
      worldRotation: identity,
    }],
  };
}

function globe(): IHumanLashObstacle {
  const positions: number[] = [];
  for (let axis: number = 0; axis < 3; ++axis)
    for (const sign of [1, -1])
      positions.push(...CENTRE.map(
        (value: number, component: number): number => value + (component === axis ? sign * GLOBE : 0),
      ));
  const indices: number[] = [];
  for (const x of [0, 1]) for (const y of [2, 3]) for (const z of [4, 5]) indices.push(x, y, z);
  return { positions, indices };
}

/** One upper root on ciliary edge 1-2 and one lower root on edge 2-3, both at its middle. */
function set(): IHumanLashSet {
  function root(row: "upper" | "lower", first: number): IHumanLashRoot {
    return {
      side: "right", row, order: 0, arc: 0.002 * first + 0.001,
      edge: [first - 1, first, first + 1, first + 2], weight: 0.5,
      shelf: 5 + first + 1, posterior: [5 + first, 5 + first + 1], posteriorWeight: 0.5,
      away: row === "upper" ? 1 : -1,
      length: 0.01, lift: 0, curl: 0, fan: 0,
      radius: HUMAN_LASH_LAW[row].diameter / 2,
    };
  }
  function row(lash: IHumanLashRoot): IHumanLashRow {
    return {
      side: "right", row: lash.row, law: HUMAN_LASH_LAW[lash.row], margin: 0.008,
      span: [0, 0.008], central: 1, longest: lash.length, roots: [lash],
    };
  }
  return {
    side: "right", color: "black", length: 10,
    rows: [row(root("upper", 1)), row(root("lower", 2))],
    count: 2, segments: 2,
    vertices: Uint32Array.of(0, 1, 2, 3, 4, 6, 7, 8),
    sample(): IHumanLashShafts {
      throw new Error("Inspection reads drawn shafts only.");
    },
  };
}

function shafts(upper: AutoMovieVector3Tuple[], lower: AutoMovieVector3Tuple[]): IHumanLashShafts {
  return { points: Float64Array.from([...upper, ...lower].flat()), planes: new Float64Array(12) };
}

const UPPER: AutoMovieVector3Tuple[] = [[0.012, 0, 0.029], [0.016, 0.002, 0.029], [0.019, 0.006, 0.029]];
const LOWER: AutoMovieVector3Tuple[] = [[0.012, 0, 0.031], [0.016, -0.002, 0.031], [0.019, -0.006, 0.031]];

test("lashes leaving their lids apart clear the lids, the globe and each other", (): void => {
  const measure: ReturnType<typeof prepareHumanLashInspection> = prepareHumanLashInspection(skin());
  const clear: IHumanLashMeasurement = measure(set(), lids(), shafts(UPPER, LOWER), globe());
  const reach: number = HUMAN_LASH_LAW.upper.diameter / 2 + HUMAN_LASH_LAW.lower.diameter / 2;
  // Each shaft is a 2:1 then a 3:4 run, 4.47 and 5 mm long.
  const length: number = Math.hypot(0.004, 0.002) + Math.hypot(0.003, 0.004);
  assert.equal(clear.side, "right");
  assert.equal(clear.lashes, 2);
  assert.ok(nclose(clear.attachment, 0, 1e-15));
  assert.ok(nclose(clear.tangent, 0, 1e-12) && nclose(clear.plane, 0, 1e-12));
  assert.equal(clear.lidCrossings, 0);
  assert.equal(clear.globeCrossings, 0);
  // The nearest shaft points are the roots, 12.04 mm from the centre.
  assert.ok(nclose(clear.globeClearance!, Math.hypot(0.012, 0.001) - GLOBE, 1e-15));
  // The shafts diverge from roots 2 mm apart along the margin.
  assert.ok(nclose(clear.rowClearance, 0.002 - reach, 1e-15));
  assert.equal(clear.rowContacts, 0);
  assert.ok(nclose(clear.longest[0], length, 1e-15) && nclose(clear.longest[1], length, 1e-15));
  const bare: IHumanLashMeasurement = measure(set(), lids(), shafts(UPPER, LOWER));
  assert.equal(bare.globeCrossings, null);
  assert.equal(bare.globeClearance, null);

  // A root 0.1 mm off its edge, and a margin bent out of the shelf plane at its next vertex.
  const lifted: AutoMovieVector3Tuple[] = [[0.012, 0.0001, 0.029], UPPER[1]!, UPPER[2]!];
  assert.ok(nclose(measure(set(), lids(), shafts(lifted, LOWER)).attachment, 1e-4, 1e-15));
  const bent: number[] = lids();
  bent[3 * 3 + 1] = 0.001;
  const turned: IHumanLashMeasurement = measure(set(), bent, shafts(UPPER, LOWER));
  assert.ok(turned.tangent > 0.1 && turned.plane > 0.1);
});

test("a shaft curling back through its lid or into the globe is counted once per piece", (): void => {
  const measure: ReturnType<typeof prepareHumanLashInspection> = prepareHumanLashInspection(skin());
  // The upper shaft's second piece re-enters the upper lid at y = 2.6 mm; the
  // lower shaft runs back along the shelf plane, which it never crosses, into the globe.
  const back: AutoMovieVector3Tuple[] = [[0.012, 0, 0.029], [0.014, 0.002, 0.029], [0.01, 0.003, 0.029]];
  const inward: AutoMovieVector3Tuple[] = [[0.012, 0, 0.031], [0.009, 0, 0.031], [0.006, 0, 0.031]];
  const crossed: IHumanLashMeasurement = measure(set(), lids(), shafts(back, inward), globe());
  assert.equal(crossed.lidCrossings, 1);
  assert.equal(crossed.globeCrossings, 1);
  assert.ok(crossed.globeClearance! < 0);
  assert.equal(crossed.rowContacts, 0);
});

test("a lower shaft through an upper shaft's joint is a contact of every adjoining piece pair", (): void => {
  const measure: ReturnType<typeof prepareHumanLashInspection> = prepareHumanLashInspection(skin());
  const through: AutoMovieVector3Tuple[] = [[0.012, 0, 0.031], UPPER[1]!, [0.02, 0.004, 0.027]];
  const touching: IHumanLashMeasurement = measure(set(), lids(), shafts(UPPER, through));
  const reach: number = HUMAN_LASH_LAW.upper.diameter / 2 + HUMAN_LASH_LAW.lower.diameter / 2;
  assert.equal(touching.rowContacts, 4);
  assert.ok(nclose(touching.rowClearance, -reach, 1e-15));
  assert.equal(touching.lidCrossings, 0);
});

test("measurement refuses another skin generation or mismatched shafts", (): void => {
  const measure: ReturnType<typeof prepareHumanLashInspection> = prepareHumanLashInspection(skin());
  assert.throws(
    (): IHumanLashMeasurement => measure(set(), lids().slice(3), shafts(UPPER, LOWER)),
    /skin generation it was prepared for/u,
  );
  assert.throws((): IHumanLashMeasurement => measure(set(), lids(), shafts(UPPER, LOWER.slice(1))), RangeError);
});
