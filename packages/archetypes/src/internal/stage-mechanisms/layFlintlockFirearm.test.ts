import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { layFlintlockFirearm } from "./layFlintlockFirearm";

type Id = "cockHinge" | "thumb" | "steel" | "priming";
type Lock = AutoMovieArchetype<Id, never>;

function lay(hole: IAutoMovieVector3): Lock {
  const builder: AutoMovieArchetypeBuilder<Id, never> = new AutoMovieArchetypeBuilder<Id, never>({
    name: "lock",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<never>("lock", {}, undefined),
  });
  layFlintlockFirearm(builder, hole, { cock: "cockHinge", spur: "thumb", frizzen: "steel", pan: "priming" });
  return builder.build(1);
}

function out(lock: Lock, id: Id): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(lock.affordance(id).frame.rotation, { x: 0, y: 1, z: 0 });
}

function part(lock: Lock, id: string): IAutoMovieModelPart {
  const found: IAutoMovieModelPart | undefined = lock.parts.find((candidate: IAutoMovieModelPart): boolean => candidate.id === id);
  assert.ok(found !== undefined, id);
  return found;
}

// The touch hole at (0.01, 0.1, 0.5): the lock 30 mm to its left, the pan 12 mm up and 15 mm ahead, the frizzen 30 mm ahead, the cock's pivot 40 mm behind.
const LOCK: Lock = lay({ x: 0.01, y: 0.1, z: 0.5 });

test("places the pan, the frizzen and the cock's pivot about the touch hole under the gun's own ids", (): void => {
  assert.ok(vclose(LOCK.affordance("priming").frame.translation, { x: -0.02, y: 0.112, z: 0.515 }, 1e-15));
  assert.ok(vclose(LOCK.affordance("steel").frame.translation, { x: -0.02, y: 0.112, z: 0.53 }, 1e-15));
  assert.ok(vclose(LOCK.affordance("cockHinge").frame.translation, { x: -0.02, y: 0.1, z: 0.46 }, 1e-15));
  assert.ok(vclose(out(LOCK, "priming"), { x: 0, y: 1, z: 0 }, 1e-12));
});

test("opens the frizzen 60 degrees about +X and cocks the hammer 50 degrees about -X", (): void => {
  assert.equal(LOCK.affordance("steel").travel, 60);
  assert.deepEqual(LOCK.affordance("steel").parts, ["frizzen"]);
  assert.ok(vclose(out(LOCK, "steel"), { x: 1, y: 0, z: 0 }, 1e-12));
  assert.equal(LOCK.affordance("cockHinge").travel, 50);
  assert.deepEqual(LOCK.affordance("cockHinge").parts, ["cock", "spur"]);
  assert.ok(vclose(out(LOCK, "cockHinge"), { x: -1, y: 0, z: 0 }, 1e-12));
});

test("rests the cock's jaw on the frizzen's top and takes the spur back along the cock", (): void => {
  const frizzen: IAutoMovieModelPart = part(LOCK, "frizzen");
  assert.ok(frizzen.transform !== null && frizzen.geometry.type === "primitive" && frizzen.geometry.shape.type === "box");
  const top: number = frizzen.transform.translation.y + frizzen.geometry.shape.height / 2;
  const thumb = LOCK.affordance("thumb");
  assert.ok(Math.abs(thumb.frame.translation.y - top) <= 1e-15);
  assert.ok(vclose(thumb.frame.translation, { x: -0.02, y: 0.152, z: 0.53 }, 1e-15));
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({ x: 0, y: 0.052, z: 0.07 });
  assert.ok(vclose(out(LOCK, "thumb"), along, 1e-12));
  assert.equal(thumb.rides, "cockHinge");
  assert.equal(thumb.aperture, 0.008);
});

test("moves every part and contact with the touch hole", (): void => {
  const shift: IAutoMovieVector3 = { x: -0.3, y: 0.25, z: 1.1 };
  const moved: Lock = lay(AutoMovieEngineVector3.add({ x: 0.01, y: 0.1, z: 0.5 }, shift));
  for (const id of ["cockHinge", "thumb", "steel", "priming"] satisfies string[])
    assert.ok(vclose(moved.affordance(id).frame.translation, AutoMovieEngineVector3.add(LOCK.affordance(id).frame.translation, shift), 1e-12), id);
  for (const id of ["lock-plate", "pan", "frizzen", "cock", "spur"]) {
    const a: IAutoMovieModelPart = part(LOCK, id);
    const b: IAutoMovieModelPart = part(moved, id);
    assert.ok(a.transform !== null && b.transform !== null);
    assert.ok(vclose(b.transform.translation, AutoMovieEngineVector3.add(a.transform.translation, shift), 1e-12), id);
    // A rod's length is the distance between its moved ends, the same to rounding.
    assert.ok(b.geometry.type === "primitive" && a.geometry.type === "primitive", id);
    for (const [key, value] of Object.entries(a.geometry.shape))
      if (typeof value === "number")
        assert.ok(Math.abs(Reflect.get(b.geometry.shape, key) - value) <= 1e-15, `${id} ${key}`);
      else assert.equal(Reflect.get(b.geometry.shape, key), value, `${id} ${key}`);
  }
});
