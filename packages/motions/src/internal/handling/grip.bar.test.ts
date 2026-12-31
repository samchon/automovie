import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform, AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type { IAutoMovieFrameOffset, IAutoMovieNumberLength } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { placePerson } from "../test/staging/placePerson";
import { rotatedBy } from "../test/staging/rotatedBy";
import { useStageCompiler } from "../test/staging/useStageCompiler";
import * as fingersModule from "../whole-body/FINGERS";
import { grip } from "./grip";

const FINGERS = ["Index", "Middle", "Ring", "Little"] as const;

/** The least distance of the thumb from the two fingers beside it. */
const BESIDE = "ThumbFromFingers";

/** Metres between a bar and the two last segments of each digit, for a hand that holds it with its digits bent so. */
function distancesOf(
  person: placePerson.IProps["person"],
  prepared: (step: string) => void,
): (fingers: grip.IFingers) => (radius: number) => ReadonlyMap<string, number> {
  const hands = (["left", "right"] as const).map((side) => ({ body: "a", side }));
  const product = placePerson.withRig({ id: "a", person, at: { x: 0, y: 0, z: 0 } });
  prepared("product");
  const { value: rig } = AutoMovieKinematicsRigAdmission.admit({ rig: product.rig });
  assert.ok(rig !== null);
  prepared("admitted");
  const indices = new Map(rig.links.map(({ id }, index) => [id, index]));
  const declared = new Map(rig.rig.links.map((link) => [link.id, link]));
  const linkOf = (id: string): number => indices.get(id) ?? assert.fail(`${person} has no ${id}`);
  const sweep = (values: Float64Array): Float64Array => {
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig, want: {},
      pose: { body: 0, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, values, velocity: null, rates: null },
    });
    assert.ok(swept.success);
    return swept.value.frames;
  };
  const rest = sweep(Float64Array.from(rig.coordinates, (one) => one.rest));
  prepared("rest");
  const metres = ({ from, to, share }: IAutoMovieNumberLength): number => {
    const [a, b] = [from, to].map((one) => 7 * linkOf((one as { readonly frame?: string }).frame!));
    return (share as number) * Math.sqrt([0, 1, 2].reduce((sum, axis) => {
      const delta = rest[a! + axis]! - rest[b! + axis]!;
      return sum + delta * delta;
    }, 0));
  };

  const sides = hands.map((hand) => {
    const segmentOf = (name: string) => {
      const link = linkOf(`${hand.side}${name}`);
      const cores = declared.get(rig.links[link]!.id)!.solids.map((solid) => {
        assert.ok(solid.kind !== "mesh" && solid.kind !== "terrain");
        return AutoMovieGeometrySeparationOperations.prepareSeparationCore(solid);
      });
      return { name, link, cores };
    };
    const thumb = ["ThumbProximal", "ThumbDistal"].map(segmentOf);
    const segments = [...thumb, ...FINGERS.flatMap((finger) => [`${finger}Intermediate`, `${finger}Distal`]).map(segmentOf)];
    // The last two segments also face the bar. Prepare their solids once.
    const beside = ["Index", "Middle"].flatMap((finger) => [
      segmentOf(`${finger}Proximal`),
      ...segments.filter(({ name }) => name.startsWith(finger)),
    ]);
    prepared(hand.side);
    return { hand, thumb, segments, beside };
  });

  return (fingers) => {
    const bends = new Map(hands.flatMap((hand) => grip.bends(hand, fingers)).map(({ coordinate: { of, axis }, value }) => [`${of} ${axis}`, value as number]));
    const frames = sweep(Float64Array.from(rig.coordinates, ({ of, axis, rest: open }) => bends.get(`${of} ${axis}`) ?? open));
    const out = AutoMovieGeometrySeparationOperations.createSeparation();
    type Segment = Pick<(typeof sides)[number]["segments"][number], "link" | "cores">;
    const apart = (a: Segment, b: Segment): number => {
      const work = AutoMovieGeometrySeparationOperations.createSeparationWorkspace([...a.cores, ...b.cores]);
      return Math.min(...a.cores.flatMap((one) => b.cores.map((other) => {
        assert.ok(AutoMovieGeometrySeparationOperations.separateCores(one, frames, 7 * a.link, other, frames, 7 * b.link, Infinity, work, out));
        return out.distance;
      })));
    };
    // The thumb-to-finger distance depends on the hand shape alone.
    const handsAtRest = sides.map(({ hand, thumb, segments, beside }) => ({
      hand, segments, gap: Math.min(...thumb.flatMap((one) => beside.map((other) => apart(one, other)))),
    }));
    return (radius) => new Map(handsAtRest.flatMap(({ hand, segments, gap }) => {
      // The declaration tells where the axis of the bar lies in the frame of the palm.
      const { shift, by, from: palm } = (grip.bar({ ...hand, on: { type: "world" }, radius }).b as IAutoMovieFrameOffset).from as IAutoMovieFrameOffset;
      const length = (one: NonNullable<typeof shift>["x"]): number =>
        one === undefined ? 0 : typeof one === "number" ? one : metres(one as IAutoMovieNumberLength);
      const site = rig.rig.sites!.find(({ id }) => id === (palm as { readonly frame?: string }).frame)!;
      assert.ok(site.on.type === "link");
      const placed = AutoMovieGeometryRigidTransform.prepareCompose(site.on.frame);
      const bar = AutoMovieGeometrySeparationOperations.prepareSeparationCore({
        kind: "cylinder", id: "bar", material: "steel", radius, halfLength: 0.1,
        transform: placed({
          position: { x: length(shift?.x), y: length(shift?.y), z: length(shift?.z) },
          rotation: AutoMovieGeometryQuaternion.multiply(rotatedBy("y", (by.rotation.turns?.[0]?.degrees ?? 0) as number), rotatedBy("z", 90)),
        }),
      });
      const carrier: number = linkOf(site.on.id);
      const gaps: [string, number][] = [
        ...segments.map((one): [string, number] => [one.name, apart(one, { link: carrier, cores: [bar] })]),
        [BESIDE, gap],
      ];
      return gaps.map(([name, distance]) => [`${hand.side}${name}`, distance] as const);
    }));
  };
}

describe("A bar in a hand", (): void => {
  const products = new Map<string, number>();
  useStageCompiler({
    observe(event) {
      if (event.type === "execute" && ["human.rigPlacement", "human.parameterRig", "human.jaw", "human.rig"].includes(event.name))
        products.set(event.name, (products.get(event.name) ?? 0) + 1);
    },
  });

  // Each person is prepared alone, so that the time of a hook is that of one rig.
  describe.each(["f-average", "m-average", "f-small", "m-tall"] as const)("of %s", (person): void => {
    let read: ReturnType<typeof distancesOf> | undefined;
    const completed: string[] = [];
    beforeAll(() => {
      const before = new Map(products);
      read = distancesOf(person, (step) => completed.push(step));
      const work = [...products].map(([name, total]) => ({ name, count: total - (before.get(name) ?? 0) }));
      const detail = JSON.stringify({ person, completed, work });
      assert.equal(work.find(({ name }) => name === "human.rig")?.count, 1, detail);
      assert.ok(work.every(({ count }) => count <= 1), detail);
    });
    // If preparation stops, distinguish the last admitted rig from the last swept hand.
    afterAll(() => {
      assert.deepEqual(completed, ["product", "admitted", "rest", "left", "right"]);
    });

    // By the measured joints of men who gripped a cylinder, its axis lies 3 to 10 mm behind the knuckles.
    test.each([
      { shape: "gripped", radii: [0.005, 0.0075, 0.01] },
      { shape: "grippedThick", radii: [0.01, 0.0125, 0.015] },
      { shape: "grippedWide", radii: [0.015, 0.0175, 0.02] },
    ] as const)("lies at the roots of the fingers, where the shape $shape closes every digit on it", ({ shape, radii }): void => {
      assert.ok(read !== undefined);
      const missed: string[] = [];
      const distances = read(fingersModule.FINGERS[shape]);
      for (const radius of radii) for (const [name, apart] of distances(radius))
        if (apart < -0.002 || (!name.endsWith(BESIDE) && apart > 0.015)) missed.push(`${radius} ${name} ${apart}`);
      assert.deepEqual(missed, []);
    });
  });
});
