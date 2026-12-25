import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieConstructionProfileBody } from "../../geometry/construction/IAutoMovieConstructionProfileBody";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import { solidBodyCreate } from "../solid-body/solidBodyCreate";
import { solidBodyDraw } from "../solid-body/solidBodyDraw";
import { constructionProfileSkin } from "./constructionProfileSkin";
import { extendProfilePole } from "./extendProfilePole";

const { solidMeshWriteOwner, solidMeshWriteVertex } = AutoMovieGeometrySolidMeshOperations;

/** One of `pieces` equal sectors of a cone whose tip lies at the station zero. */
function sector(index: number, pieces: number): IAutoMovieSolidSurface {
  const turn: number = (2 * Math.PI) / pieces;
  const at = (v: number): [number, number] => {
    // The last ray of a sector is the first of the next, to the last digit.
    const angle: number = v === 1 ? ((index + 1) % pieces) * turn : (index + v) * turn;
    return [Math.cos(angle), Math.sin(angle)];
  };
  return {
    name: `cone/${index}`,
    orientation: 1,
    ...(pieces === 1 && { period: 1 }),
    point: (u, v) => {
      const [c, s] = at(v);
      return { success: true, value: [u * c, u * s, u] };
    },
    jet: (u, v) => {
      const [c, s] = at(v);
      return { success: true, value: {
        p: [u * c, u * s, u], u: [c, s, 1], v: [-u * turn * s, u * turn * c, 0],
        uu: [0, 0, 0], uv: [-turn * s, turn * c, 0], vv: [-u * turn * turn * c, -u * turn * turn * s, 0],
      } };
    },
  };
}

/** A cone of sectors with the rows 1 and 2, whose fan runs from the row 1 to the tip. */
function cone(pieces: number): { body: IAutoMovieSolidBody.IBody; end: IAutoMovieConstructionProfileBody.IEnd } {
  const stations: number[] = [1, 2];
  const columns: number[] = pieces === 1
    ? Array.from({ length: 13 }, (_, k) => k / 12)
    : [0, 0.25, 0.5, 0.75, 1];
  const surfaces: IAutoMovieSolidSurface[] = Array.from({ length: pieces }, (_, i) => sector(i, pieces));
  const body: IAutoMovieSolidBody.IBody = solidBodyCreate("cone", surfaces.map((surface) => ({
    surface, stations, phases: pieces === 1 ? columns.slice(0, -1) : columns,
  })));
  const ids: Map<string, number> = new Map();
  const vertex = (i: number, u: number, j: number): number => {
    if (j === columns.length - 1) return vertex((i + 1) % pieces, u, 0);
    const key: string = `${i}/${u}/${j}`;
    const known: number | undefined = ids.get(key);
    if (known !== undefined) return known;
    const point = surfaces[i]!.point!(u, columns[j]!);
    assert.ok(point.success);
    const id: number = solidMeshWriteVertex(
      body.mesh, point.value, solidMeshWriteOwner(body.mesh, surfaces[i]!), u, columns[j]!,
    );
    ids.set(key, id);
    return id;
  };
  const checks: IAutoMovieConstructionProfileBody.IEndCheck[] = [];
  for (let i: number = 0; i < pieces; ++i) {
    const along: [number, number][] = columns.map((_, j) => [1, j]);
    const back: [number, number][] = columns.map((_, j) => [2, j]);
    const rings: ["start" | "end" | "island", [number, number][]][] = pieces === 1
      ? [["start", along.slice(0, -1)], ["end", back.slice(0, -1)]]
      : [["island", [[1, 0], ...back, ...along.slice(1).reverse()]]];
    body.faces[i]!.meshLoops = rings.map(([kind, ring]) => ({
      kind,
      vertices: ring.map(([u, j]) => vertex(i, u, j)),
      chart: ring.map(([u, j]) => [u, columns[j]!]),
    }));
    for (let j: number = 0; j + 1 < columns.length; ++j)
      checks.push({
        face: i,
        phase: (columns[j]! + columns[j + 1]!) / 2,
        from: vertex(i, 1, j),
        to: vertex(i, 1, j + 1),
      });
  }
  return {
    body,
    end: {
      surface: surfaces[0]!,
      station: 0,
      regular: 1,
      vertices: checks.map(({ from }) => from).reverse(),
      checks,
    },
  };
}

/** Cut a square hole into the first face, from one station to another. */
function pierce(body: IAutoMovieSolidBody.IBody, from: number, to: number, a: number, b: number): number[] {
  const face = body.faces[0]!;
  const chart: [number, number][] = [[from, a], [from, b], [to, b], [to, a]];
  const vertices: number[] = chart.map(([u, v]) => {
    const point = face.surface.point!(u, v);
    assert.ok(point.success);
    return solidMeshWriteVertex(body.mesh, point.value, solidMeshWriteOwner(body.mesh, face.surface), u, v);
  });
  face.cycles.push({ kind: "hole", vertices, chart, neighbours: [] });
  return vertices;
}

describe("extendProfilePole", () => {
  for (const pieces of [1, 3])
    test(`a hole that reaches into the fan of ${pieces} piece(s) leaves a closed tip`, () => {
      const { body, end } = cone(pieces);
      const hole: number[] = pieces === 1 ? pierce(body, 0.5, 1.5, 0.3, 0.45) : pierce(body, 0.5, 1.5, 0.3, 0.7);
      const reports: string[] = [];
      const report = (_node: string, _contract: string, detail: string): void => void reports.push(detail);
      extendProfilePole(body, end, report);
      // Halfway between the tip at 0 and the edge of the hole at 0.5.
      assert.equal(end.regular, 0.25);
      assert.deepEqual(body.faces.map(({ stations }) => stations), body.faces.map(() => [0.25, 1, 2]));
      const drawn = solidBodyDraw(body);
      assert.ok(drawn.success, JSON.stringify(drawn));
      constructionProfileSkin(body, [end], drawn.value, report);
      assert.deepEqual(reports, []);
      // Every edge has two triangles, but those of the hole and of the open base.
      const edges: Map<string, number> = new Map();
      for (let i: number = 0; i < body.mesh.indices.length; ++i) {
        const pair: number[] = [body.mesh.indices[i]!, body.mesh.indices[i % 3 === 2 ? i - 2 : i + 1]!];
        const key: string = pair.sort((a, b) => a - b).join("/");
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
      const open: number[][] = [...edges].filter(([, uses]) => uses === 1).map(([key]) => key.split("/").map(Number));
      const height = (id: number): number => body.mesh.positions[3 * id + 2]!;
      assert.equal(open.filter((edge) => edge.every((id) => hole.includes(id))).length, hole.length);
      assert.ok(open.every((edge) => edge.every((id) => hole.includes(id) || height(id) === 2)));
    });

  test("a hole before the fan changes nothing", () => {
    const { body, end } = cone(3);
    pierce(body, 1.2, 1.5, 0.3, 0.7);
    const before: string = JSON.stringify([body.faces, end]);
    extendProfilePole(body, end, () => assert.fail());
    assert.equal(JSON.stringify([body.faces, end]), before);
  });

  test("a cut through the tip is told as a fault of the cut", () => {
    const { body, end } = cone(3);
    pierce(body, 0, 1.5, 0.3, 0.7);
    const reports: string[] = [];
    const report = (_node: string, _contract: string, detail: string): void => void reports.push(detail);
    extendProfilePole(body, end, report);
    assert.equal(end.regular, 1);
    constructionProfileSkin(body, [end], body.faces.map(() => []), report);
    assert.equal(reports.length, 1);
    assert.match(reports[0]!, /tip/);
  });
});
