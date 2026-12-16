import assert from "node:assert/strict";

import type {
  IAutoMovieHumanBodyLane,
  IAutoMovieLoftChain,
  IAutoMovieSolidBody,
} from "@automovie/interface";
import { test } from "vitest";

import { humanBodyPublicationOf } from "./humanBodyPublicationOf";

/** Only the two finite layers and their optional measured jets enter admission. */
function chain(name: string): IAutoMovieLoftChain {
  return {
    name, order: 1, samples: 16, rule: "polar",
    layers: [0, 10].map((y: number): IAutoMovieLoftChain.ILayer => ({
      y, coefficients: [0, 10, 0, 0, 0, 10], slopes: [0, 0, 0, 0, 0, 0],
    })),
  };
}

test("rejects non-finite station, coefficient, lift and frame derivatives independently", (): void => {
  const failures: Partial<IAutoMovieLoftChain.ILayer>[] = [
    { y: NaN },
    { coefficients: [0, NaN] },
    { slopes: [NaN] },
    { curvatures: [Infinity] },
    { lift: [NaN] },
    { liftSlopes: [-Infinity] },
    { liftCurvatures: [NaN] },
    { frame: { origin: [NaN, 0, 0], u: [1, 0, 0], v: [0, 0, 1] } },
    { frameSlopes: { origin: [0, 1, 0], u: [NaN, 0, 0], v: [0, 0, 0] } },
    { frameCurvatures: { origin: [0, 0, 0], u: [0, 0, 0], v: [0, Infinity, 0] } },
  ];
  const sound: IAutoMovieLoftChain = chain("kept");
  const invalid: IAutoMovieLoftChain[] = failures.map(
    (fields: Partial<IAutoMovieLoftChain.ILayer>, i: number): IAutoMovieLoftChain => {
      const c: IAutoMovieLoftChain = chain(String(i));
      c.layers[1] = { ...c.layers[1]!, ...fields };
      return c;
    },
  );
  const result: IAutoMovieHumanBodyLane.IOutput =
    humanBodyPublicationOf([...invalid, sound], [], []);
  assert.deepEqual(result.chains.map((c: IAutoMovieLoftChain): string => c.name), ["kept"]);
  assert.equal(result.chains[0], sound);
  assert.equal(result.diagnostics.length, invalid.length);
});

test("a rejected boundary supplier invalidates only its dependent bodies", (): void => {
  const wall: IAutoMovieLoftChain = chain("wall");
  const edge: IAutoMovieLoftChain = chain("edge");
  edge.layers[0]!.y = Infinity;
  const independent: IAutoMovieSolidBody.IPublished = {
    name: "whole", faces: [{ chain: wall.name, cycles: [] }], points: [],
  };
  const dependent: IAutoMovieSolidBody.IPublished = {
    name: "cut",
    faces: [{ chain: wall.name, cycles: [] }],
    points: [
      { chain: edge.name, chart: [0, 0] },
      { chain: edge.name, chart: [0, 1] },
    ],
  };
  const result: IAutoMovieHumanBodyLane.IOutput = humanBodyPublicationOf(
    [wall, edge], [dependent, independent], [],
  );
  assert.equal(result.bodies.length, 1);
  assert.equal(result.bodies[0], independent);
  assert.equal(result.diagnostics.length, 2);
  assert.equal(result.diagnostics[1]!.producer, "lane.cut");
});
