import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieSoundAbsorption,
  IAutoMovieSoundRoom,
  IAutoMovieSoundRoomFace,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ECHO_TOUCH } from "./ECHO_TOUCH";
import type { IEchoBeam } from "./IEchoBeam";
import type { IReflector } from "./IReflector";
import type { IRoomEchoes } from "./IRoomEchoes";
import { prepareEchoPath } from "./prepareEchoPath";
import { prepareReflectors } from "./prepareReflectors";
import { prepareRoomEchoes } from "./prepareRoomEchoes";
import { visitEchoBeams } from "./visitEchoBeams";

function p(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
function takes(share: number): IAutoMovieSoundAbsorption {
  return { bands: [{ hz: 1000, absorption: share }] };
}

/** A room 3 m high over a plan that runs as the walls of the other tests do, each wall with its own loss. */
function over(
  plan: readonly (readonly [number, number])[],
  ceiling: number,
): IAutoMovieSoundRoom {
  const faces: IAutoMovieSoundRoomFace[] = plan.map(([x, z], index) => {
    const [nextX, nextZ] = plan[(index + 1) % plan.length]!;
    return {
      id: `wall${index}`,
      absorption: takes((index + 1) / 20),
      outline: [p(x, 0, z), p(x, 3, z), p(nextX, 3, nextZ), p(nextX, 0, nextZ)],
    };
  });
  faces.push(
    { id: "floor", absorption: takes(0.5), outline: plan.map(([x, z]) => p(x, 0, z)) },
    {
      id: "ceiling",
      absorption: takes(ceiling),
      outline: plan.map(([x, z]) => p(x, 3, z)).reverse(),
    },
  );
  return {
    id: "hall", size: { volumeCubicMeters: 72, surfaceSquareMeters: 108 },
    reverberationTimeSeconds: 0.4, faces,
  };
}
const box: IAutoMovieSoundRoom = over([[0, 0], [0, 4], [6, 4], [6, 0]], 0.6);
const angle: IAutoMovieSoundRoom = over(
  [[0, 0], [0, 6], [2, 6], [2, 2], [6, 2], [6, 0]],
  0.6,
);
const source: IAutoMovieVector3 = p(1.13, 1.21, 1.57);
const listener: IAutoMovieVector3 = p(4.31, 1.67, 1.09);

type IWay = Pick<IEchoBeam, "face" | "image" | "before">;

/** Every order of faces that one can write, whether a sound can take it or not. */
function everyWay(
  faces: readonly IReflector[],
  from: IAutoMovieVector3,
  order: number,
  before: IEchoBeam | null = null,
): IWay[] {
  return order === 0 ? [] : faces.flatMap((face): IWay[] => {
    const depth: number = face.depth(from);
    if (depth <= ECHO_TOUCH) return [];
    const image: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
      from, face.normal, -2 * depth,
    );
    const way: IEchoBeam = { face, image, before, reaches: (): boolean => true };
    return [way, ...everyWay(faces, image, order - 1, way)];
  });
}

/** The echoes as numbers, in their order. */
function heard(paths: readonly IRoomEchoes.IPath[]): unknown[] {
  return paths.map(({ image, losses }): unknown =>
    [image, losses.map(({ decibels }): number => decibels(1000))]);
}

/** How many beams meet each number of faces. */
function count(room: IAutoMovieSoundRoom, order: number): number[] {
  const counts: number[] = Array<number>(order).fill(0);
  visitEchoBeams(prepareReflectors(room), source, order, (beam): void => {
    let met: number = 0;
    for (let at: IEchoBeam | null = beam.before; at; at = at.before) ++met;
    ++counts[met]!;
  });
  return counts;
}

describe("the beams of a source in a room", (): void => {
  test("find each image of a box once", (): void => {
    const { paths }: IRoomEchoes = prepareRoomEchoes({ ...box, reflections: 4 })(source, listener)!;
    // Allen and Berkley: the images that n faces mirror stand on a lattice, 4 n² + 2 of them.
    assert.deepEqual(
      [1, 2, 3, 4].map((met) => paths.filter(({ losses }) => losses.length === met).length),
      [6, 18, 38, 66],
    );
    const places: string[] = paths.map(({ image: { x, y, z } }): string =>
      [x, y, z].map((value): string => value.toFixed(6)).join());
    assert.equal(new Set(places).size, 128);
  });

  test("lose no echo that a search of every order of faces finds, nor its place", (): void => {
    const places: readonly (readonly [IAutoMovieSoundRoom, IAutoMovieVector3, IAutoMovieVector3])[] = [
      [box, source, listener],
      [box, p(0.4, 0, 3.7), p(5.9, 2.9, 0.1)],
      [angle, p(1.1, 1.3, 3.2), p(3.4, 1.7, 0.9)],
      [angle, p(1.1, 1.3, 5.2), p(5.4, 1.7, 0.9)],
      [angle, p(0.7, 1.3, 1.2), p(1.6, 0.2, 1.7)],
    ];
    for (const [room, from, to] of places) {
      const faces: readonly IReflector[] = prepareReflectors(room);
      const follow: ReturnType<typeof prepareEchoPath> = prepareEchoPath(faces);
      const all: IRoomEchoes.IPath[] = everyWay(faces, from, 3).flatMap((way) =>
        follow(from, to, way) ?? []);
      assert.ok(all.some(({ losses }): boolean => losses.length === 3));
      assert.deepEqual(
        heard(prepareRoomEchoes({ ...room, reflections: 3 })(from, to)!.paths),
        heard(all),
      );
    }
  });

  test("follow the orders of faces that a sound can take, not all that one can write", (): void => {
    const written: number[] = [1, 2, 3, 4, 5, 6].map((order) =>
      everyWay(prepareReflectors(box), source, order).length);
    // Written down they more than triple with each further face.
    assert.deepEqual(written, [6, 36, 162, 624, 2190, 7260]);
    // The directions in which two sounds part at an edge cut the sphere around the source into
    // beams, whose number is a polynomial of the fourth degree: its fourth differences are equal.
    const taken: number[] = count(box, 6);
    assert.deepEqual(taken, [6, 30, 114, 322, 742, 1486]);
    let steps: number[] = taken;
    for (let degree: number = 0; degree < 4; ++degree)
      steps = steps.slice(1).map((value, index): number => value - steps[index]!);
    assert.deepEqual(steps, [24, 24]);
    // A hollow plan of eight faces could take 8 · 7³ orders of four.
    assert.deepEqual(count(angle, 4), [8, 47, 203, 661]);
  });

  test("end at a face that gives nothing back", (): void => {
    const open: IAutoMovieSoundRoom = over([[0, 0], [0, 4], [6, 4], [6, 0]], 1);
    const met: Set<IReflector> = new Set();
    const faces: readonly IReflector[] = prepareReflectors(open);
    visitEchoBeams(faces, source, 3, ({ face }): void => void met.add(face));
    assert.deepEqual([...met], faces.slice(0, 5));
    assert.deepEqual(count(box, 0), []);
  });
});
