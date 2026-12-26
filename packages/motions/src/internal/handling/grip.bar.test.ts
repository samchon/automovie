import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform, AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import type { IAutoMovieFrameOffset, IAutoMovieNumberLength } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { placePerson } from "../test/staging/placePerson";
import { rotatedBy } from "../test/staging/rotatedBy";
import { useStageCompiler } from "../test/staging/useStageCompiler";
import { grip } from "./grip";

useStageCompiler();

const FINGERS = ["Index", "Middle", "Ring", "Little"] as const;

/** Metres between a bar and the two last segments of each finger, for a hand that holds it in a stated shape. */
function distancesOf(person: "f-average" | "m-average", radius: number, shape: grip.Shape): ReadonlyMap<string, number> {
  const hand: grip.IHand = { body: "a", side: "right" };
  const { value: rig } = AutoMovieKinematicsRigAdmission.admit({
    rig: placePerson.withRig({ id: "a", person, at: { x: 0, y: 0, z: 0 } }).rig,
  });
  assert.ok(rig !== null);
  const linkOf = (id: string): number => rig.links.findIndex((one) => one.id === id);
  const bends = new Map(grip.shape(hand, shape).map(({ coordinate: { of, axis }, value }) => [`${of} ${axis}`, value as number]));
  const sweep = (values: Float64Array): Float64Array => {
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig, want: {},
      pose: { body: 0, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, values, velocity: null, rates: null },
    });
    assert.ok(swept.success);
    return swept.value.frames;
  };
  const rest = sweep(Float64Array.from(rig.coordinates, (one) => one.rest));
  const frames = sweep(Float64Array.from(rig.coordinates, ({ of, axis, rest: open }) => bends.get(`${of} ${axis}`) ?? open));
  const metres = ({ from, to, share }: IAutoMovieNumberLength): number => {
    const [a, b] = [from, to].map((one) => 7 * linkOf((one as { readonly frame?: string }).frame!));
    return (share as number) * Math.sqrt([0, 1, 2].reduce((sum, axis) => sum + (rest[a! + axis]! - rest[b! + axis]!) ** 2, 0));
  };

  // The declaration tells where the axis of the bar lies in the frame of the palm.
  const { shift, by, from: palm } = (grip.bar({ ...hand, on: { type: "world" }, radius }).b as IAutoMovieFrameOffset).from as IAutoMovieFrameOffset;
  const length = (one: NonNullable<typeof shift>["x"]): number =>
    one === undefined ? 0 : typeof one === "number" ? one : metres(one as IAutoMovieNumberLength);
  const site = rig.rig.sites!.find(({ id }) => id === (palm as { readonly frame?: string }).frame)!;
  assert.ok(site.on.type === "link");
  const placed = AutoMovieGeometryRigidTransform.prepareCompose(site.on.frame);
  const bar = Separation.prepareSeparationCore({
    kind: "cylinder", id: "bar", material: "steel", radius, halfLength: 0.1,
    transform: placed({
      position: { x: length(shift?.x), y: length(shift?.y), z: length(shift?.z) },
      rotation: AutoMovieGeometryQuaternion.multiply(rotatedBy("y", (by.rotation.turns?.[0]?.degrees ?? 0) as number), rotatedBy("z", 90)),
    }),
  });
  const carrier: number = linkOf(site.on.id);
  return new Map((["Thumb", ...FINGERS] as const).flatMap((digit) => [digit === "Thumb" ? "Proximal" : "Intermediate", "Distal"].map((segment): [string, number] => {
    const link = linkOf(`right${digit}${segment}`);
    const cores = rig.rig.links.find(({ id }) => id === rig.links[link]!.id)!.solids.map((solid) => {
      assert.ok(solid.kind !== "mesh" && solid.kind !== "terrain");
      return Separation.prepareSeparationCore(solid);
    });
    const work = Separation.createSeparationWorkspace([...cores, bar]);
    const out = Separation.createSeparation();
    return [`${digit}${segment}`, Math.min(...cores.map((core) => {
      assert.ok(Separation.separateCores(core, frames, 7 * link, bar, frames, 7 * carrier, Infinity, work, out));
      return out.distance;
    }))];
  })));
}

describe("A bar in a hand", (): void => {
  // By the measured joints of men who gripped a cylinder, its axis lies 3 to 10 mm behind the knuckles.
  test.each(["f-average", "m-average"] as const)("lies at the roots of the fingers, where one shape closes them all on it (%s)", (person): void => {
    const distances = distancesOf(person, 0.0075, "gripped");
    const told: string = JSON.stringify([...distances]);
    for (const finger of FINGERS) for (const segment of ["Intermediate", "Distal"]) {
      const apart: number = distances.get(`${finger}${segment}`)!;
      assert.ok(apart > -0.002 && apart < 0.015, `${finger}${segment} ${told}`);
    }
  });
});
