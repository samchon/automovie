import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform, AutoMovieGeometrySeparationOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieFrameOffset, IAutoMovieNumberLength } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { barShape } from "../../executable/cases/staged/barShape";
import { closurePath } from "../test/closurePath";
import { placePerson } from "../test/staging/placePerson";
import { rotatedBy } from "../test/staging/rotatedBy";
import { stageWork } from "../test/staging/stageWork";
import { useStageCompiler } from "../test/staging/useStageCompiler";
import * as fingersModule from "../whole-body/FINGERS";
import { grip } from "./grip";

const FINGERS = ["Index", "Middle", "Ring", "Little"] as const;

/** The least distance of the thumb from the two fingers beside it. */
const BESIDE = "ThumbFromFingers";

/** Bar radii from 5 to 30 mm. A stated shape serves those up to 20 mm. */
const RADII = [0.005, 0.01, 0.015, 0.02, 0.025, 0.03] as const;

/** Metres between a bar and the two last segments of each digit, for a hand that holds it with its digits bent so. */
function distancesOf(
  person: placePerson.IProps["person"],
  prepared: (step: string) => void,
) {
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

  const palm = (rig.rig.sites ?? []);
  const siteOf = (hand: (typeof hands)[number]) => {
    const { from } = (grip.bar({ ...hand, on: { type: "world" }, radius: 0.01 }).b as IAutoMovieFrameOffset).from as IAutoMovieFrameOffset;
    const site = palm.find(({ id }) => id === (from as { readonly frame?: string }).frame)!;
    assert.ok(site.on.type === "link");
    return { carrier: linkOf(site.on.id), frame: site.on.frame };
  };
  const poseOf = (link: number) => ({
    position: { x: rest[7 * link]!, y: rest[7 * link + 1]!, z: rest[7 * link + 2]! },
    rotation: { x: rest[7 * link + 3]!, y: rest[7 * link + 4]!, z: rest[7 * link + 5]!, w: rest[7 * link + 6]! },
  });
  /** Metres by which the middle knuckle lies ahead of the palm site, toward the fingers. */
  const knuckle = (side: "left" | "right"): number => {
    const { carrier, frame } = siteOf({ body: "a", side });
    const site = AutoMovieGeometryRigidTransform.prepareCompose(poseOf(carrier))(frame);
    return AutoMovieGeometryVector3.dot(
      AutoMovieGeometryVector3.subtract(poseOf(linkOf(`${side}MiddleProximal`)).position, site.position),
      AutoMovieGeometryQuaternion.rotateVector(site.rotation, { x: 0, y: 0, z: 1 }),
    );
  };
  /** Metres from the palm site to the axis that the grip declares, toward the fingers. */
  const declaredAhead = (side: "left" | "right"): number => {
    const { shift } = (grip.bar({ body: "a", side, on: { type: "world" }, radius: 0.01 }).b as IAutoMovieFrameOffset).from as IAutoMovieFrameOffset;
    return metres(shift?.z as IAutoMovieNumberLength);
  };
  /** Angles of a shape that lie outside what the rig lets a joint do. */
  const outside = (fingers: grip.IFingers): string[] => hands.flatMap((hand) => grip.bends(hand, fingers)).flatMap(({ coordinate: { of, axis }, value }) => {
    const one = rig.coordinates.find((coordinate) => coordinate.of === of && coordinate.axis === axis) ?? assert.fail(`${person} has no ${of} ${axis}`);
    return (value as number) >= one.least && (value as number) <= one.most ? [] : [`${of} ${axis} ${value as number}`];
  });

  const posture = (fingers: grip.IFingers) => {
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
    /** @param ahead Stands another axis so far from the palm site toward the fingers than the grip declares. */
    return (radius: number, ahead?: (side: "left" | "right") => number): ReadonlyMap<string, number> => new Map(handsAtRest.flatMap(({ hand, segments, gap }) => {
      // The declaration tells where the axis of the bar lies in the frame of the palm.
      const { shift, by } = (grip.bar({ ...hand, on: { type: "world" }, radius }).b as IAutoMovieFrameOffset).from as IAutoMovieFrameOffset;
      const length = (one: NonNullable<typeof shift>["x"]): number =>
        one === undefined ? 0 : typeof one === "number" ? one : metres(one as IAutoMovieNumberLength);
      const { carrier, frame } = siteOf(hand);
      const placed = AutoMovieGeometryRigidTransform.prepareCompose(frame);
      const bar = AutoMovieGeometrySeparationOperations.prepareSeparationCore({
        kind: "cylinder", id: "bar", material: "steel", radius, halfLength: 0.1,
        transform: placed({
          position: { x: length(shift?.x), y: length(shift?.y), z: ahead === undefined ? length(shift?.z) : ahead(hand.side) },
          rotation: AutoMovieGeometryQuaternion.multiply(rotatedBy("y", (by.rotation.turns?.[0]?.degrees ?? 0) as number), rotatedBy("z", 90)),
        }),
      });
      const gaps: [string, number][] = [
        ...segments.map((one): [string, number] => [one.name, apart(one, { link: carrier, cores: [bar] })]),
        [BESIDE, gap],
      ];
      return gaps.map(([name, distance]) => [`${hand.side}${name}`, distance] as const);
    }));
  };
  return { posture, knuckle, declaredAhead, outside };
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
      const distances = read.posture(fingersModule.FINGERS[shape]);
      for (const radius of radii) for (const [name, apart] of distances(radius))
        if (apart < -0.002 || (!name.endsWith(BESIDE) && apart > 0.015)) missed.push(`${radius} ${name} ${apart}`);
      assert.deepEqual(missed, []);
    });

    test("turns no joint beyond its range on the way from the open hand to a shape", (): void => {
      assert.ok(read !== undefined);
      // Both ends lie in the range, so every share between them does.
      for (const shape of ["flat", "gripped", "grippedThick", "grippedWide"] as const)
        assert.deepEqual(read.outside(fingersModule.FINGERS[shape]), [], shape);
    });

    // The average woman, of whom the measured offsets are stated.
    if (person === "f-average") {
      test("declares the axis 5 to 10 mm behind the middle knuckle", (): void => {
        assert.ok(read !== undefined);
        for (const side of ["left", "right"] as const) {
          const behind = read.knuckle(side) - read.declaredAhead(side);
          assert.ok(behind >= 0.005 && behind <= 0.01, `${side} ${behind}`);
        }
      });
    }

    // Which axis holds a bar best is left to what is measured. The record is checked against geometry alone:
    // a bar moved along the palm changes its distance to any segment by no more than it moves.
    test("measures each candidate axis for every radius", (): void => {
      assert.ok(read !== undefined);
      const { posture, knuckle, declaredAhead } = read;
      for (const radius of RADII) {
        const distances = posture(fingersModule.FINGERS[barShape(radius)]);
        const candidates: readonly (readonly [string, (side: "left" | "right") => number])[] = [
          ["centred", () => 0],
          ["behind5", (side) => knuckle(side) - 0.005],
          ["behind10", (side) => knuckle(side) - 0.01],
          ["declared", declaredAhead],
        ];
        const measured = candidates.map(([name, ahead]) => ({ name, ahead, gaps: distances(radius, ahead) }));
        for (const one of measured) for (const two of measured)
          for (const [segment, gap] of one.gaps) {
            if (segment.endsWith(BESIDE)) continue;
            const side = segment.startsWith("left") ? "left" : "right";
            const moved = Math.abs(one.ahead(side) - two.ahead(side));
            assert.ok(Math.abs(gap - two.gaps.get(segment)!) <= moved + 1e-6, `${radius} ${segment} ${one.name} ${two.name}`);
          }
        stageWork.current()?.mark("measured", { person, radius, axes: measured.map(({ name, gaps }) => ({ name, gaps: [...gaps] })) });
      }
    });

    // Whether one share a digit is enough. A first contact is certified where the gap never grows on the way to
    // it, and only there must one root find the same share as looking at every share does.
    test("finds a certified first contact where one root along the way to the shape says", (): void => {
      assert.ok(read !== undefined);
      const { posture } = read;
      const postures = new Map<string, ReturnType<typeof posture>>();
      const gapsAt = new Map<string, ReadonlyMap<string, number>>();
      const missed: string[] = [];
      for (const radius of RADII) {
        const shape = barShape(radius);
        const at = (share: number): ReadonlyMap<string, number> => {
          const key = `${shape} ${share}`;
          let distances = postures.get(key);
          if (distances === undefined) postures.set(key, distances = posture(closurePath.at(share, shape)));
          let gaps = gapsAt.get(`${key} ${radius}`);
          if (gaps === undefined) gapsAt.set(`${key} ${radius}`, gaps = distances(radius));
          return gaps;
        };
        for (const side of ["left", "right"] as const) for (const digit of ["Thumb", ...FINGERS] as const) {
          const parts = digit === "Thumb" ? ["Proximal", "Distal"] : ["Intermediate", "Distal"];
          const gap = (share: number): number => Math.min(...parts.map((part) => at(share).get(`${side}${digit}${part}`)!));
          const { scanned, root, end } = closurePath.firstContact(gap);
          // The root lies between the last share of the scan that is clear and the first that touches.
          if (root !== null && (root > scanned! || root < scanned! - closurePath.SHARES[1]!))
            missed.push(`${radius} ${side}${digit} root ${root}, first ${scanned}`);
          stageWork.current()?.mark("measured", { person, radius, side, digit, scanned, root, end });
        }
      }
      assert.deepEqual(missed, []);
    });
  });

  // What a solve is left to do, counted on the declaration. The thumb has a spread in the gripped shape.
  test.each(["left", "right"] as const)("states 16 angles and no contact target for a shape on the %s hand, and 10 targets for a closing", (side): void => {
    const hand = {
      body: "a", side, on: "bar", digits: ["Thumb", "Index", "Middle", "Ring", "Little"], open: "flat", opening: "digits", opposes: false,
      later: { Thumb: 0, Index: 0, Middle: 0, Ring: 0, Little: 0 }, depth: 0, spread: 0.001, parts: null,
    } as const;
    const stated = grip.closes({ ...hand, closed: "gripped" });
    assert.deepEqual([stated.opens.length, stated.stands?.length, stated.members.length], [15, 16, 0]);
    const closing = grip.closes(hand);
    // Two targets a digit. The thumb turns 3 joint coordinates for them and each finger 4.
    assert.deepEqual([closing.opens.length, closing.members.length, closing.members.flatMap(({ by }) => by).length], [15, 10, 19]);
  });

  test("replaces only the height of the axis for another radius", (): void => {
    const of = (radius: number) => grip.bar({ body: "a", side: "right", on: { type: "world" }, radius });
    const [thin, thick] = [of(0.005), of(0.03)];
    const shiftOf = (one: typeof thin) => ((one.b as IAutoMovieFrameOffset).from as IAutoMovieFrameOffset).shift!;
    assert.deepEqual([shiftOf(thin).y, shiftOf(thick).y], [0.005, 0.03]);
    assert.deepEqual(shiftOf(thick).z, shiftOf(thin).z);
    assert.deepEqual([thick.a, thick.hold], [thin.a, thin.hold]);
  });
});
