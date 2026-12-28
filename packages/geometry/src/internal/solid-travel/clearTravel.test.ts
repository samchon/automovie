import type { IAutoMovieQuaternion, IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { normalize } from "../rotation/quaternion";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import { createSurfaceGap } from "../surface-gap/createSurfaceGap";
import { createSurfaceGapWorkspace } from "../surface-gap/createSurfaceGapWorkspace";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import { readSurfaceGap } from "../surface-gap/readSurfaceGap";
import type { ITraveller } from "./ITraveller";
import { clearClosely } from "./clearClosely";
import { clearTravel } from "./clearTravel";
import { prepareTraveller } from "./prepareTraveller";
import { surfaceInterval } from "./surfaceInterval";

const MARGIN: number = 0.001;
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
type Stop = readonly [position: IAutoMovieVector3, rotation: IAutoMovieQuaternion];

const goes = (solid: IAutoMovieRigSolid, ...stops: readonly Stop[]): ITraveller => prepareTraveller({
  id: solid.id, solids: [solid], stops: stops.map(([position, rotation], time) => ({ time, place: { position, rotation } })),
}, [], (fault) => { throw fault; })!;

/** Follow one pace, and read the gap of the solids at a second by the reading that knows nothing of a pace. */
function follow(one: ITraveller, two: ITraveller) {
  const [own, other] = [one.solids[0]!, two.solids[0]!];
  const work = createSurfaceGapWorkspace([own.body, other.body]);
  const out: ISurfaceGap = createSurfaceGap();
  const [a, b] = [own, other].map(({ source }) => prepareSurfaceGap(source).value!);
  const again = createSurfaceGapWorkspace([a!, b!]);
  const reached: number = clearTravel(one, own, two, other, 0, 1, MARGIN, work, out);
  return {
    reached,
    /** Go on by exact steps for as long as they lead on, and tell where they end and the strict gap that is read there. */
    goOn(): readonly [last: number, witness: number | null, steps: number] {
      let last: number = reached;
      for (let steps: number = 0; ; ++steps) {
        const next: number = clearClosely(one, own, two, other, last, 1, MARGIN, work, out);
        if (next === last || next === 1) return [next, surfaceInterval(one, own, two, other, next, MARGIN, work, out)[1], steps];
        last = next;
      }
    },
    gapAt(second: number): number {
      assert.ok(readSurfaceGap(a!, one.place(second), b!, two.place(second), Infinity, again, out));
      return out.distance;
    },
  };
}

test("a way that is proven clear is clear, and ends next to the margin", () => {
  let seed: number = 1;
  const next = (): number => {
    seed = (seed * 48271) % 2147483647;
    return (2 * seed) / 2147483647 - 1;
  };
  const point = (size: number): IAutoMovieVector3 => ({ x: size * next(), y: size * next(), z: size * next() });
  const turn = (): IAutoMovieQuaternion => normalize({ ...point(1), w: next() });
  const common = () => ({ id: "solid", material: "wood", transform: { position: point(0.3), rotation: turn() } });
  const shapes: readonly (() => IAutoMovieRigSolid)[] = [
    () => ({ ...common(), kind: "sphere", radius: 0.2 }),
    () => ({ ...common(), kind: "capsule", radius: 0.1, halfLength: 0.3 }),
    () => ({ ...common(), kind: "box", halfExtents: { x: 0.4, y: 0.1, z: 0.2 } }),
    () => ({ ...common(), kind: "cylinder", radius: 0.3, halfLength: 0.1 }),
    () => ({ ...common(), kind: "hull", points: Array.from({ length: 8 }, () => point(0.3)) }),
    () => ({
      ...common(), kind: "mesh", closed: false,
      positions: Float64Array.of(-0.3, 0, 0, 0.3, 0, 0, 0, 0.3, 0.1), indices: Uint32Array.of(0, 1, 2),
    }),
  ];
  let [whole, part]: [number, number] = [0, 0];
  for (const first of shapes) for (const second of shapes) for (let i: number = 0; i < 4; ++i) {
    const { reached, gapAt, goOn } = follow(
      goes(first(), [point(0.5), turn()], [point(0.5), turn()]),
      goes(second(), [{ ...point(0.5), x: 1.5 }, turn()], [{ ...point(0.3), x: i % 2 === 0 ? 1.5 : -1.5 }, turn()]),
    );
    for (let k: number = 0; k <= 32; ++k) {
      const gap: number = gapAt((reached * k) / 32);
      assert.ok(gap >= MARGIN - 1e-9, `${first().kind} and ${second().kind} have ${gap} m at ${k}/32 of ${reached} s`);
    }
    if (reached === 1) ++whole;
    else {
      ++part;
      const gap: number = gapAt(reached);
      assert.ok(gap <= MARGIN + 1e-9, `${first().kind} and ${second().kind} still have ${gap} m at ${reached} s`);
      if (reached === 0) continue;
      const [last, witness, steps] = goOn();
      // A direction that is read in binary64 leans by up to 1e-7 between two edges, which costs its square.
      const told: string =`${first().kind} and ${second().kind} have ${gapAt(last)} m at ${last} s after ${steps} steps`;
      assert.ok(witness === null && last > reached && steps <= 64 &&gapAt(last) <= MARGIN + 1e-13, told);
    }
  }
  assert.ok(whole > 30 && part > 30, `${whole} whole ways and ${part} parts`);
});

test("a ground clears what stays above it, and proves nothing where it is turned or its wall is asked", () => {
  const terrain: IAutoMovieRigSolid = {
    id: "ground", material: "soil", kind: "terrain",
    ground: {
      kind: "ground", key: "floor", spaceId: "field", surfaceId: "floor", holes: [],
      rule: { kind: "constant", value: 0 },
      boundary: [{ x: -2, z: -2 }, { x: 2, z: -2 }, { x: 2, z: 2 }, { x: -2, z: 2 }],
    },
  };
  const ball: IAutoMovieRigSolid = { id: "ball", material: "wood", kind: "sphere", radius: 0.5, transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } };
  const quarter: IAutoMovieQuaternion = normalize({ x: 0, y: 1, z: 0, w: 1 });
  const passes = (from: IAutoMovieVector3, to: IAutoMovieVector3, stand: IAutoMovieQuaternion = STILL): number => {
    const [ground, moving] = [goes(terrain, [{ x: 0, y: 0, z: 0 }, stand]), goes(ball, [from, STILL], [to, STILL])];
    const { reached } = follow(ground, moving);
    assert.equal(follow(moving, ground).reached, reached);
    return reached;
  };
  assert.equal(passes({ x: -1, y: 0.6, z: 0 }, { x: 1, y: 0.6, z: 0 }), 1);
  assert.equal(passes({ x: -1, y: 0.6, z: 0 }, { x: 1, y: 0.6, z: 0 }, quarter), 1);
  assert.equal(passes({ x: -1, y: 0.6, z: 0 }, { x: 1, y: 0.6, z: 0 }, normalize({ x: 0.01, y: 0, z: 0, w: 1 })), 0);
  // It falls half a metre and meets the ground after 0.1 less the margin.
  const met: number = passes({ x: 0, y: 0.6, z: 0 }, { x: 0, y: 0.1, z: 0 });
  assert.ok(met > 0.198 - 1e-9 && met < 0.198, String(met));
  // Below its height the ground goes on without an end, so nothing beside it is clear of a floor that sinks.
  assert.equal(passes({ x: 0, y: -3, z: 0 }, { x: 0, y: -4, z: 0 }), 0);
});
